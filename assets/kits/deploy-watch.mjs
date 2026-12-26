#!/usr/bin/env node
// deploy-watch: đo một lần deploy và rollback thật của bạn, kiểm tĩnh repo pipeline.
// Cần Node 24 trở lên, không cài gì thêm. Script chỉ gửi GET tới địa chỉ bạn đưa và chỉ đọc repo, không ghi file nào.
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';

const KIT = 'DEPLOYWATCH';
const HELP = `deploy-watch: chứng minh pipeline của bạn đổi phiên bản không rớt request và rollback dưới 2 phút.

  node deploy-watch.mjs check --url <gốc> --path <endpoint nghiệp vụ> --repo <thư mục repo>
  node deploy-watch.mjs audit-repo <thư mục repo>

Lệnh check
  1. Đọc GET <gốc>/version để nhớ phiên bản đang chạy.
  2. Chờ bạn bấm Enter đúng lúc bắt đầu deploy, rồi gọi liên tục /version và endpoint nghiệp vụ.
  3. Khi bản mới phục vụ 100% request, yêu cầu bạn rollback và đo tiếp tới khi bản cũ phục vụ 100%.

Tuỳ chọn của check
  --url http://localhost:8080     địa chỉ người dùng gọi vào (proxy hoặc load balancer, không phải một container)
  --path /v1/projects?limit=1     endpoint nghiệp vụ có đọc database, phải trả 2xx
  --header "Authorization: Bearer ..."   thêm header, dùng được nhiều lần
  --new <sha>                     sha bạn định deploy; có thì script kiểm đúng bản đó lên
  --repo <thư mục>                kiểm repo luôn; bắt buộc nếu muốn nhận mã hoàn thành
  --interval 200                  mili giây giữa hai lượt gọi (50 đến 1000)
  --deploy-limit 900              số giây tối đa cho lần deploy (chỉ hạ xuống được, tối đa 900)
  --rollback-limit 120            số giây tối đa cho rollback (chỉ hạ xuống được, tối đa 120)
  --now                           không chờ Enter, bắt đầu đo ngay khi in dòng hướng dẫn

Ví dụ
  node deploy-watch.mjs check --url http://localhost:8080 --path "/v1/projects?limit=1" --repo .`;

function doneCode(kit) { const r = Math.random().toString(36).slice(2, 6).padEnd(4, '0'); let h = 2166136261; for (const c of `${kit}|${r}|devpath`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return `${kit}-${r}-${h.toString(36)}`.toUpperCase(); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' giây';
const die = (m) => { console.error(m); process.exit(2); };
let bad = 0;
function report(name, ok, why, list = []) {
  if (!ok) bad++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) { console.log(`    ${why}`); for (const l of list.slice(0, 8)) console.log(`    - ${l}`); if (list.length > 8) console.log(`    ... và ${list.length - 8} chỗ khác`); }
}

/* ------------------------------ check ------------------------------ */

// Mỗi lượt mở một kết nối mới (agent: false): kết nối giữ sẵn sẽ dính vào bản cũ và che mất lỗi "connection refused".
function get(url, headers) {
  return new Promise((resolve) => {
    const t = Date.now();
    let done = false;
    const end = (r) => { if (!done) { done = true; clearTimeout(timer); resolve({ t, ms: Date.now() - t, ...r }); } };
    const lib = url.protocol === 'https:' ? https : http;
    const req = lib.request(url, { agent: false, headers: { 'cache-control': 'no-cache', 'user-agent': 'deploy-watch', ...headers } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { if (body.length < 65536) body += c; });
      res.on('end', () => end({ code: res.statusCode, body }));
      res.on('error', (e) => end({ err: e.code || e.message }));
      res.on('aborted', () => end({ err: 'kết nối bị cắt giữa chừng' }));
    });
    const timer = setTimeout(() => { end({ err: 'quá 5 giây không trả lời' }); req.destroy(); }, 5000);
    req.on('error', (e) => end({ err: e.code || e.message }));
    req.end();
  });
}
function readVersion(r) {
  if (r.code !== 200) return null;
  try { const v = JSON.parse(r.body)?.version; return typeof v === 'string' ? v.trim().toLowerCase() : null; } catch { return null; }
}
const isSha = (v) => /^[0-9a-f]{7,40}$/.test(v || '');
const same = (a, b) => !!a && !!b && (a.startsWith(b) || b.startsWith(a));
const short = (v) => (v ? v.slice(0, 12) : '(không đọc được)');

const NEED = 25; // số lần liên tiếp cùng một phiên bản mới coi là 100%
class Watcher {
  constructor(o) { this.o = o; this.samples = []; this.inflight = 0; }
  start() { this.tick(); this.timer = setInterval(() => this.tick(), this.o.interval); }
  stop() { clearInterval(this.timer); }
  tick() {
    if (this.inflight > 200) return;
    for (const kind of ['version', 'biz']) {
      this.inflight++;
      get(kind === 'version' ? this.o.versionUrl : this.o.bizUrl, this.o.headers).then((r) => {
        this.inflight--;
        const ok = r.code >= 200 && r.code < 300;
        this.samples.push({ t: r.t, kind, ok, code: r.code, err: r.err, v: kind === 'version' ? readVersion(r) : undefined });
      });
    }
  }
  versions(from) { return this.samples.filter((s) => s.kind === 'version' && s.t >= from).sort((a, b) => a.t - b.t); }
  // Chuỗi request cuối cùng đều trả về cùng một phiên bản
  streak(from) {
    const all = this.versions(from);
    const last = all.at(-1);
    if (!last?.v) return null;
    let i = all.length - 1;
    while (i > 0 && all[i - 1].v === last.v) i--;
    return { v: last.v, n: all.length - i, since: all[i].t, span: last.t - all[i].t };
  }
  // Chờ tới khi một phiên bản khác `not` phục vụ mọi request
  async settle(not, from, limitMs) {
    let shown = '';
    while (Date.now() - from < limitMs + 3000) {
      await sleep(100);
      const s = this.streak(from);
      const seen = [...new Set(this.versions(from).map((x) => short(x.v)))].join(', ');
      if (seen !== shown) { shown = seen; console.log(`  ${secs(Date.now() - from)}: đang thấy ${seen}`); }
      if (s && !same(s.v, not) && s.n >= NEED && s.span >= 1200) {
        await sleep(3000); // đợi thêm để bắt lỗi lúc container cũ bị tắt
        const e = this.streak(from);
        if (e && e.v === s.v) return { v: e.v, ms: e.since - from };
      }
    }
    return null;
  }
  errors(from, to) { return this.samples.filter((s) => s.t >= from && s.t <= to && !s.ok); }
  total(from, to) { return this.samples.filter((s) => s.t >= from && s.t <= to).length; }
}

function describe(errs, from) {
  const m = new Map();
  for (const e of errs) { const k = `${e.kind === 'biz' ? 'endpoint nghiệp vụ' : '/version'}: ${e.code ? 'HTTP ' + e.code : e.err}`; const x = m.get(k) || { n: 0, a: e.t, b: e.t }; x.n++; x.a = Math.min(x.a, e.t); x.b = Math.max(x.b, e.t); m.set(k, x); }
  return [...m].map(([k, x]) => `${k}, ${x.n} lần, từ giây ${((x.a - from) / 1000).toFixed(1)} đến ${((x.b - from) / 1000).toFixed(1)}`);
}
function errorReport(name, w, from, to) {
  const e = w.errors(from, to), n = w.total(from, to);
  const limited = e.length > 0 && e.every((x) => x.code === 429);
  const why = limited
    ? 'Tất cả lỗi là 429: rate limit của chính bạn chặn script. Nới giới hạn cho IP máy này hoặc tăng --interval rồi đo lại.'
    : e.some((x) => x.err === 'ECONNREFUSED' || x.code === 502 || x.code === 503)
      ? 'Có lúc proxy không tìm thấy bản nào sẵn sàng. Bật bản mới và chờ /health/ready trả 200 rồi mới chuyển traffic; chỉ tắt bản cũ sau đó. Xem lại bài Blue-Green và bài rolling update.'
      : e.some((x) => /RESET|cắt|EPIPE/.test(x.err || ''))
        ? 'Kết nối bị cắt giữa chừng: bản cũ thoát khi còn request. Xem lại phần tắt êm (SIGTERM, server.close) và thời gian chờ trước khi tắt container.'
        : 'Có request hỏng trong lúc đổi phiên bản. Đọc log ứng dụng đúng khoảng giây bên dưới.';
  report(`${name}: 0 request lỗi (đo ${n} request)`, e.length === 0, `${e.length}/${n} request hỏng. ${why}`, describe(e, from));
}

let rl = null;
function enter(msg, now) {
  console.log(msg);
  if (now) return Promise.resolve();
  if (!rl) rl = readline.createInterface({ input: process.stdin });
  return new Promise((resolve) => { rl.once('line', resolve); rl.once('close', resolve); });
}

async function check(a) {
  if (!a.url || !a.path) die('Thiếu --url hoặc --path.\n\n' + HELP);
  let base; try { base = new URL(a.url); } catch { die(`--url không hợp lệ: ${a.url}`); }
  if (!/^https?:$/.test(base.protocol)) die('--url phải bắt đầu bằng http:// hoặc https://');
  const join = (p) => new URL(base.href.replace(/\/$/, '') + (p.startsWith('/') ? p : '/' + p));
  const num = (k, d, lo, hi) => { if (a[k] == null) return d; const v = Number(a[k]); if (!(v >= lo && v <= hi)) die(`--${k} phải là số từ ${lo} đến ${hi}`); return v; };
  const headers = {};
  for (const h of a.header || []) { const i = h.indexOf(':'); if (i < 1) die('--header phải có dạng "Tên: giá trị"'); headers[h.slice(0, i).trim()] = h.slice(i + 1).trim(); }
  const o = { versionUrl: join('/version'), bizUrl: join(a.path), headers, interval: num('interval', 200, 50, 1000) };
  const deployLimit = num('deploy-limit', 900, 1, 900) * 1000, rollbackLimit = num('rollback-limit', 120, 1, 120) * 1000;
  const want = a.new && String(a.new).trim().toLowerCase();
  if (want && !isSha(want)) die('--new phải là git sha, 7 đến 40 ký tự 0-9a-f');

  if (a.repo) { console.log('PHẦN 1. Kiểm repo'); await audit(a.repo); console.log(''); }

  console.log('PHẦN 2. Trước khi deploy');
  const first = [];
  for (let i = 0; i < 5; i++) { first.push(await Promise.all([get(o.versionUrl, headers), get(o.bizUrl, headers)])); await sleep(50); }
  const vs = [...new Set(first.map(([v]) => readVersion(v)))], old = vs[0];
  const vr = first.find(([v]) => !readVersion(v))?.[0];
  report('GET /version trả { "version": "<git sha>" }', vs.length === 1 && isSha(old),
    vr ? `Nhận được ${vr.code ? 'HTTP ' + vr.code + ', nội dung ' + JSON.stringify((vr.body || '').slice(0, 80)) : vr.err}. Cần route GET /version trả JSON có trường version.`
      : vs.length > 1 ? `Đang có ${vs.length} phiên bản cùng phục vụ (${vs.map(short).join(', ')}). Hoàn tất lần deploy trước rồi chạy lại.`
        : `Giá trị "${old}" không phải git sha. Truyền sha vào image bằng ARG GIT_SHA và build-args, xem bài Smoke test & health check.`);
  const br = first.map(([, b]) => b).find((b) => !(b.code >= 200 && b.code < 300));
  report(`Endpoint nghiệp vụ ${a.path} trả 2xx`, !br, br ? `Nhận được ${br.code ? 'HTTP ' + br.code : br.err}.${br.code === 401 || br.code === 403 ? ' Thêm --header "Authorization: Bearer <token>" của tài khoản kiểm thử.' : ' Endpoint phải khoẻ trước khi deploy thì con số đo được mới có nghĩa.'}` : '');
  report('Endpoint nghiệp vụ khác endpoint sức khoẻ', !/^\/?(version|health|healthz|ready|live|ping)(\/|\?|$)/i.test(a.path), 'Health check xanh không có nghĩa là người dùng làm được việc. Chọn một endpoint có đọc database.');
  if (vs.length !== 1 || !isSha(old) || br) { console.log('\nChưa đo được. Sửa các mục ✗ ở trên rồi chạy lại.'); return false; }
  console.log(`  Đang chạy bản ${short(old)}.`);

  const w = new Watcher(o);
  w.start();
  try {
    console.log('\nPHẦN 3. Deploy bản mới');
    await enter(a.now ? '>>> DEPLOY BẢN MỚI NGAY BÂY GIỜ (đồng hồ đang chạy)' : '>>> Chuẩn bị sẵn lệnh deploy hoặc nút merge. Bấm Enter ĐÚNG LÚC bạn bắt đầu deploy.', a.now);
    const d0 = Date.now();
    if (!a.now) console.log('  Đồng hồ đang chạy.');
    const early = w.versions(0).find((s) => s.v && !same(s.v, old) && s.t < d0);
    if (early) { report('Bắt đầu đo trước khi phiên bản đổi', false, `Bản ${short(early.v)} đã xuất hiện trước khi bạn bấm Enter nên thời gian không còn đúng. Chạy lại và bấm Enter trước.`); return false; }
    const up = await w.settle(old, d0, deployLimit);
    const d1 = Date.now();
    if (!up) {
      const seen = new Set(w.versions(d0).slice(-50).map((s) => short(s.v)));
      report(`Bản mới phục vụ 100% trong ${deployLimit / 1000} giây`, false, seen.size > 1
        ? `Hết giờ mà vẫn thấy lẫn ${[...seen].join(', ')}. Còn bản cũ đang nhận traffic: kiểm tra bản cũ đã bị rút khỏi upstream chưa.`
        : `Hết giờ mà /version vẫn trả ${[...seen][0]}. Pipeline có thể đã xanh nhưng container không đổi: xem docker ps hoặc kubectl get pods để biết image nào đang chạy.`);
      errorReport('Lúc deploy', w, d0, d1);
      return false;
    }
    report(`Bản mới phục vụ 100% sau ${secs(up.ms)} (giới hạn ${deployLimit / 1000} giây)`, up.ms <= deployLimit, 'Quá giới hạn. Xem bước nào của pipeline lâu nhất: thường là cài dependency không có cache hoặc build image từ đầu.');
    report('Phiên bản mới là git sha', isSha(up.v), `/version trả "${up.v}". Image mới build thiếu build-args GIT_SHA.`);
    if (want) report(`Bản lên đúng là ${short(want)}`, same(up.v, want), `Đang chạy ${short(up.v)}. Pipeline deploy nhầm image hoặc dùng tag bị ghi đè.`);
    errorReport('Lúc deploy', w, d0, d1);

    console.log('\nPHẦN 4. Rollback');
    await enter(a.now ? `>>> ROLLBACK VỀ ${short(old)} NGAY BÂY GIỜ (đồng hồ đang chạy)` : `>>> Coi như bản ${short(up.v)} có lỗi. Bấm Enter ĐÚNG LÚC bạn bắt đầu rollback về ${short(old)}.`, a.now);
    const r0 = Date.now();
    const back = await w.settle(up.v, r0, rollbackLimit);
    const r1 = Date.now();
    if (!back) {
      report(`Rollback xong dưới ${rollbackLimit / 1000} giây`, false, 'Hết giờ mà bản cũ chưa phục vụ 100%. Rollback phải là deploy lại image cũ đã có sẵn, không build lại, không chạy lại cả bộ test. Xem lại bài Rollback.');
      errorReport('Lúc rollback', w, r0, r1);
      return false;
    }
    report(`Rollback xong sau ${secs(back.ms)} (giới hạn ${rollbackLimit / 1000} giây)`, back.ms < rollbackLimit, 'Chậm hơn giới hạn. Kéo sẵn image cũ, giữ bản cũ còn sống sau khi chuyển, và để rollback thành một lệnh duy nhất.');
    report(`Bản sau rollback đúng sha cũ ${short(old)}`, same(back.v, old), `Đang chạy ${short(back.v)}. Script rollback lùi nhầm bản: ghi lại image đang chạy TRƯỚC khi deploy và quay về đúng giá trị đó, đừng đoán "bản liền trước".`);
    errorReport('Lúc rollback', w, r0, r1);
    return true;
  } finally { w.stop(); rl?.close(); }
}

/* ------------------------------ audit-repo ------------------------------ */

const SECRET = [
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{50,}/],
  ['GitLab token', /\bglpat-[\w-]{20,}/],
  ['Khoá riêng PEM', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['Stripe live key', /\b[sr]k_live_[0-9A-Za-z]{20,}/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['Chuỗi kết nối có mật khẩu', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^:\s/@"']+:(?![$<*{])[^@\s"']{4,}@(?!localhost|127\.0\.0\.1)[\w-]+(?:\.[\w-]+)+/]
];
const findSecret = (line) => { for (const [n, re] of SECRET) { const m = re.exec(line); if (m && !/example/i.test(m[0])) return [n, m[0].slice(0, 6) + '…']; } return null; };
const ENV_FILE = /(^|\/)\.env(\.(?!example$|sample$|template$|dist$)[\w-]+)?$/;

const uncomment = (l) => { let q = ''; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") { if (i === 0 || /[\s=([{,:]/.test(l[i - 1])) q = c; } else if (c === '#' && (i === 0 || /\s/.test(l[i - 1]))) return l.slice(0, i); } return l; };
const clean = (src) => src.replace(/\r\n?/g, '\n').split('\n').map(uncomment);

// Đọc đủ dùng cấu trúc workflow theo thụt lề: khoá cấp 0 và các job
function parseFlow(file, src) {
  const lines = clean(src), top = {}, jobs = [];
  let key = null;
  lines.forEach((l) => { const m = /^["']?([\w-]+)["']?:(.*)$/.exec(l); if (m) { key = m[1]; top[key] = [m[2]]; } else if (key) top[key].push(l); });
  const body = (top.jobs || []).slice(1);
  const ind = (l) => l.length - l.trimStart().length;
  const lv = Math.min(...body.filter((l) => l.trim()).map(ind));
  let j = null;
  for (const l of body) {
    if (!l.trim()) continue;
    const m = ind(l) === lv && /^\s*["']?([\w-]+)["']?:(.*)$/.exec(l);
    if (m) jobs.push((j = { file, id: m[1], lines: [] })); else if (j) j.lines.push(l);
  }
  for (const x of jobs) {
    x.text = x.lines.join('\n');
    const lvl = Math.min(...x.lines.map(ind));
    x.keys = {};
    let k = null;
    for (const l of x.lines) { const m = ind(l) === lvl && /^\s*["']?([\w-]+)["']?:(.*)$/.exec(l); if (m) { k = m[1]; x.keys[k] = m[2].trim(); } else if (k) x.keys[k] += '\n' + l; }
  }
  return { file, lines, top, jobs, text: lines.join('\n') };
}

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.terraform', 'vendor']);
function walk(dir, rel = '', out = []) {
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const p = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!SKIP.has(e.name) && p.split('/').length < 9) walk(dir, p, out); } else if (e.isFile()) out.push(p);
  }
  return out;
}

function scanHistory(dir) {
  return new Promise((resolve) => {
    const hits = [];
    const git = spawn('git', ['-c', 'core.quotepath=off', '-C', dir, 'log', '--all', '-n', '300', '-p', '-U0', '--no-color', '--no-ext-diff', '--no-textconv', '--format=commit:%h'], { stdio: ['ignore', 'pipe', 'ignore'] });
    let commit = '', file = '', n = 0;
    const seen = new Set();
    const r = readline.createInterface({ input: git.stdout });
    r.on('line', (l) => {
      if (l.startsWith('commit:')) { commit = l.slice(7); n++; return; }
      if (l.startsWith('+++ ') || l.startsWith('--- ')) { const p = l.slice(4).replace(/^[ab]\//, ''); if (p !== '/dev/null') file = p; if (l.startsWith('+++ ') && ENV_FILE.test(p) && !seen.has('env' + p)) { seen.add('env' + p); hits.push(`${p} được commit ở ${commit}`); } return; }
      if (l[0] !== '+' && l[0] !== '-') return;
      const s = findSecret(l.slice(0, 5000));
      if (s && !seen.has(file + s.join())) { seen.add(file + s.join()); hits.push(`${s[0]} (${s[1]}) trong ${file}, commit ${commit}`); }
    });
    git.on('error', () => resolve(null));
    git.on('close', (c) => setImmediate(() => resolve(c === 0 ? { hits, n } : null)));
  });
}

async function audit(dir) {
  dir = path.resolve(dir);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) die(`Không thấy thư mục ${dir}`);
  const files = walk(dir), read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const wf = files.filter((f) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f)).map((f) => parseFlow(f, read(f)));
  const actions = files.filter((f) => /(^|\/)action\.ya?ml$/.test(f)).map((f) => ({ file: f, lines: clean(read(f)) }));
  report(`Có workflow GitHub Actions (${wf.length} file)`, wf.length > 0, 'Không thấy file nào trong .github/workflows. Truyền đúng thư mục gốc của repo.');
  if (!wf.length) return;

  const loose = [];
  for (const f of [...wf, ...actions]) f.lines.forEach((l, i) => {
    const m = /^\s*(?:-\s*)?["']?uses["']?:\s*["']?([^\s"']+)/.exec(l);
    if (!m || m[1].startsWith('./')) return;
    if (m[1].startsWith('docker://') ? !/@sha256:[0-9a-f]{64}$/.test(m[1]) : !/@[0-9a-f]{40}$/.test(m[1])) loose.push(`${f.file}:${i + 1}  ${m[1]}`);
  });
  report('Mọi action ghim theo commit SHA 40 ký tự', !loose.length, 'Tag và nhánh có thể bị ghi đè, SHA thì không. Thay bằng SHA và ghi phiên bản trong chú thích. Xem bài Bảo mật chính pipeline.', loose);

  const perm = [];
  for (const f of wf) {
    if (/permissions:\s*["']?write-all/.test(f.text)) perm.push(`${f.file}: có write-all`);
    if (!f.top.permissions) { const miss = f.jobs.filter((j) => !('permissions' in j.keys)); if (miss.length) perm.push(`${f.file}: chưa khai báo permissions (job ${miss.map((j) => j.id).join(', ')})`); }
  }
  report('Mọi workflow khai báo permissions tối thiểu', !perm.length, 'Đặt permissions: contents: read ở đầu file rồi mở thêm quyền ở đúng job cần. Không khai báo thì token nhận quyền mặc định của repo, có thể là ghi.', perm);

  const h = await scanHistory(dir);
  report(`Không có secret trong 300 commit gần nhất${h ? ` (đã đọc ${h.n} commit)` : ''}`, !!h && h.n > 0 && !h.hits.length, !h || !h.n ? 'Không đọc được lịch sử git. Cần cài git và chạy trên bản clone đầy đủ của repo.' : 'Thu hồi (rotate) secret trước, dọn lịch sử sau. Xoá dòng ở commit mới không làm secret biến mất khỏi lịch sử.', h?.hits);

  const latest = [];
  for (const f of files) {
    const b = path.posix.basename(f), docker = /^(.*\.)?Dockerfile(\..*)?$/i.test(b), yml = /\.ya?ml$/.test(b);
    if (!docker && !yml && !/\.(sh|tf)$/.test(b) && b !== 'Jenkinsfile') continue;
    if (fs.statSync(path.join(dir, f)).size > 1e6) continue;
    const lines = clean(read(f)), stages = new Set(['scratch']), flow = f.startsWith('.github/workflows/'), compose = /compose/i.test(b) && !lines.some((l) => /^\s+build:/.test(l));
    lines.forEach((l, i) => {
      if (/[\w}/-]:latest\b/.test(l) || /\bvalue=latest\b/.test(l)) latest.push(`${f}:${i + 1}  ${l.trim().slice(0, 90)}`);
      const from = docker && /^\s*FROM\s+(?:--\S+\s+)*(\S+)(?:\s+AS\s+(\S+))?/i.exec(l);
      if (from) { if (!stages.has(from[1].toLowerCase()) && !/[:@$]/.test(from[1])) latest.push(`${f}:${i + 1}  ${l.trim()} (không ghi tag nghĩa là latest)`); if (from[2]) stages.add(from[2].toLowerCase()); }
      const im = (flow || compose) && /^\s*(?:-\s*)?image:\s*["']?([\w./-]+)["']?\s*$/.exec(l);
      if (im) latest.push(`${f}:${i + 1}  image: ${im[1]} (không ghi tag nghĩa là latest)`);
    });
  }
  report('Không dùng tag latest', !latest.length, 'Tag latest đổi nội dung mà không ai commit gì, nên không biết đang chạy bản nào và rollback về đâu.', latest);

  // Lần theo job gọi workflow dùng chung trong cùng repo
  const byPath = new Map(wf.map((f) => ['./' + f.file, f]));
  const called = (j) => byPath.get((j.keys.uses || '').split('\n')[0].trim().replace(/^["']|["']$/g, ''));
  const jobs = wf.flatMap((f) => f.jobs);
  const isDeploy = (j) => 'environment' in j.keys || /deploy|rollout|production|\bprod\b|staging/i.test(`${j.id} ${(j.keys.name || '').split('\n')[0]}`);
  const callee = new Set(jobs.map(called).filter(Boolean));
  const deploys = jobs.filter((j) => isDeploy(j) && !callee.has(wf.find((f) => f.file === j.file)) && !/preview/i.test(j.id));
  const wrong = [];
  const all = wf.map((f) => f.text).join('\n');
  if (!deploys.length) wrong.push('Không tìm thấy job deploy nào (tên có deploy/staging/production hoặc có environment)');
  if (!/type=sha|github\.sha|GITHUB_SHA|outputs\.digest|git rev-parse/.test(all)) wrong.push('Không thấy chỗ nào gắn tag image theo commit SHA hoặc lấy digest');
  for (const j of deploys) {
    const t = j.text + '\n' + (called(j)?.text || '');
    if (/docker\s+(?:buildx\s+)?build\b|docker\/build-push-action|compose[^\n]*\s--build\b/.test(t) && !/docker\s+buildx\s+imagetools/.test(t)) wrong.push(`${j.file} job ${j.id}: build lại image trong lúc deploy`);
    if (!/sha256:|github\.sha|GITHUB_SHA|needs\.[\w-]+\.outputs\.|inputs\.[\w-]*(?:tag|sha|image|digest|version)/i.test(t)) wrong.push(`${j.file} job ${j.id}: không thấy nhận tag SHA hoặc digest từ job build`);
  }
  report('Deploy dùng lại image theo SHA hoặc digest, không build lại', !wrong.length, 'Build một lần, truyền tag SHA hoặc digest qua outputs cho mọi môi trường. Xem bài Build once, deploy many.', wrong);

  const env = jobs.map((j) => j.keys.environment).filter(Boolean);
  const direct = env.some((e) => /\bprod(uction)?\b/i.test(e.replace(/url:.*/g, '')));
  const viaInput = env.some((e) => /inputs\./.test(e)) && (jobs.some((j) => called(j) && /:\s*["']?prod(uction)?\b/i.test(j.keys.with || '')) || /options:[^\n]*\bprod|^\s*-\s*["']?prod(uction)?["']?\s*$/m.test(all));
  report('Production đi qua environment để có cổng duyệt', direct || viaInput, 'Job deploy production phải khai báo environment: production. Không có environment thì không có người duyệt và mọi job đều đọc được secret production.');
  if (direct || viaInput) console.log("    Script không thấy được phần cài đặt trên GitHub. Tự kiểm Required reviewers bằng: gh api repos/<chủ>/<repo>/environments/production --jq '.protection_rules[].type'");
}

/* ------------------------------ chạy ------------------------------ */
function parse(argv) {
  const a = { _: [] }, flags = ['now'], values = ['url', 'path', 'header', 'new', 'repo', 'interval', 'deploy-limit', 'rollback-limit'];
  for (let i = 0; i < argv.length; i++) {
    const m = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(argv[i]);
    if (!m) { a._.push(argv[i]); continue; }
    if (flags.includes(m[1])) { a[m[1]] = true; continue; }
    if (!values.includes(m[1])) die(`Không có tuỳ chọn --${m[1]}.\n\n${HELP}`);
    const v = m[2] ?? argv[++i];
    if (v == null) die(`--${m[1]} cần một giá trị.`);
    if (m[1] === 'header') (a.header ||= []).push(v); else a[m[1]] = v;
  }
  return a;
}

if (Number(process.versions.node.split('.')[0]) < 24) die(`Cần Node 24 trở lên, đang dùng ${process.version}.`);
const [cmd, ...rest] = process.argv.slice(2);
const args = parse(rest);
if (cmd === 'check') {
  const full = await check(args);
  console.log('');
  if (bad || !full) { console.log(`Chưa đạt: ${bad} tiêu chí ✗.`); process.exit(1); }
  if (!args.repo) { console.log('Phần đo deploy đã đạt. Để nhận mã hoàn thành, chạy lại với --repo <thư mục repo> để kiểm cả pipeline.'); process.exit(0); }
  console.log('Đạt tất cả tiêu chí. Mã hoàn thành: ' + doneCode(KIT));
  process.exit(0);
} else if (cmd === 'audit-repo') {
  if (!args._[0]) die('Thiếu thư mục: node deploy-watch.mjs audit-repo <thư mục repo>');
  await audit(args._[0]);
  console.log(bad ? `\nChưa đạt: ${bad} tiêu chí ✗.` : '\nRepo đạt. Bước tiếp theo: chạy lệnh check để đo một lần deploy và rollback thật.');
  process.exit(bad ? 1 : 0);
} else {
  console.log(HELP);
  process.exit(cmd && cmd !== 'help' && cmd !== '--help' ? 2 : 0);
}
