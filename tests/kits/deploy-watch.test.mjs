// node tests/kits/deploy-watch.test.mjs : thử kit với server giả và repo giả, bài đúng phải qua, từng kiểu sai phải trượt đúng tiêu chí
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/kits/deploy-watch.mjs');
const OLD = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678', NEW = 'b7c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f80', OTHER = 'c0ffee1234567890abcdef1234567890abcdef12';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dw-'));
let failed = 0;
const ok = (n, c, more = '') => { if (!c) failed++; console.log(`${c ? '✓' : '✗'} ${n}${c ? '' : '\n' + more}`); };

function run(args, { onOut, input } = {}) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [KIT, ...args]);
    let out = '';
    const take = (d) => { out += d; onOut?.(out, p); };
    p.stdout.on('data', take); p.stderr.on('data', take);
    if (input == null) p.stdin.end();
    p.on('close', (code) => resolve({ code, out }));
  });
}
const validCode = (out) => { const m = /DEPLOYWATCH-([A-Z0-9]{4})-([A-Z0-9]+)/.exec(out); if (!m) return false; let h = 2166136261; for (const c of `DEPLOYWATCH|${m[1].toLowerCase()}|devpath`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36).toUpperCase() === m[2]; };

// Server giả: state() trả { v, biz } cho từng request; đổi khi kit in dòng DEPLOY / ROLLBACK
async function scenario({ state, args = [], start = {}, manual }) {
  const s = { v: OLD, biz: 200, n: 0, drop: false, ...start };
  const srv = http.createServer((q, r) => {
    s.n++;
    if (s.drop) return q.socket.destroy();
    if (s.down) { r.writeHead(502); return r.end('bad gateway'); }
    const v = s.mix ? (s.n % 4 < 2 ? NEW : OLD) : s.v;
    if (q.url === '/version') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ version: v })); }
    r.writeHead(s.need && q.headers.authorization !== s.need ? 401 : s.biz); r.end('[]');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  let up = false, back = false;
  const res = await run(['check', '--url', `http://127.0.0.1:${srv.address().port}`, '--path', '/v1/projects?limit=1', '--interval', '50', ...(manual ? [] : ['--now']), ...args], {
    input: manual ? '' : undefined,
    onOut(out, p) {
      if (!up && /DEPLOY BẢN MỚI|bắt đầu deploy/.test(out)) { up = true; if (manual) p.stdin.write('\n'); state.deploy?.(s); }
      if (!back && /ROLLBACK VỀ|bắt đầu rollback về/.test(out)) { back = true; if (manual) p.stdin.write('\n'); state.rollback?.(s); }
    }
  });
  srv.closeAllConnections(); srv.close();
  return res;
}
const after = (ms, f) => setTimeout(f, ms);
const good = { deploy: (s) => after(300, () => { s.v = NEW; }), rollback: (s) => after(300, () => { s.v = OLD; }) };
const fails = (r, re) => r.code === 1 && re.test(r.out) && !/Mã hoàn thành: DEPLOY/.test(r.out);

/* ---------- repo giả ---------- */
const SHA = '3d3c42e5aac5ba805825da76410c181273ba90b1';
const CI = `name: CI
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  image:
    runs-on: ubuntu-latest
    permissions: { contents: read, packages: write }
    outputs:
      tag: \${{ steps.v.outputs.tag }}
    steps:
      - uses: actions/checkout@${SHA} # v7.0.1
      - id: v
        run: echo "tag=\${GITHUB_SHA::7}" >> "$GITHUB_OUTPUT"
      - run: docker build -t ghcr.io/me/task-api:\${GITHUB_SHA::7} . && docker push ghcr.io/me/task-api:\${GITHUB_SHA::7}
  deploy-staging:
    needs: image
    uses: ./.github/workflows/deploy.yml
    with: { environment: staging, image_tag: "\${{ needs.image.outputs.tag }}" }
  deploy-production:
    needs: [image, deploy-staging]
    uses: ./.github/workflows/deploy.yml
    with:
      environment: production
      image_tag: \${{ needs.image.outputs.tag }}
`;
const DEPLOY = `name: Deploy
on:
  workflow_call:
    inputs:
      environment: { type: string, required: true }
      image_tag: { type: string, required: true }
permissions:
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest   # không phải tag :latest của image
    environment: \${{ inputs.environment }}
    steps:
      - uses: actions/checkout@${SHA}
      - run: ./scripts/deploy.sh "ghcr.io/me/task-api:\${{ inputs.image_tag }}"
`;
let k = 0;
function repo(over = {}, extra = []) {
  const d = path.join(tmp, 'repo' + k++);
  const files = { '.github/workflows/ci.yml': CI, '.github/workflows/deploy.yml': DEPLOY, Dockerfile: 'FROM node:24-alpine AS build\nRUN npm ci\nFROM build\nCMD ["node","dist/main.js"]\n', '.env.example': 'DATABASE_URL=postgres://app:app@localhost:5432/app\n', 'README.md': 'Đừng dùng node:latest\n', ...over };
  const put = (o) => { for (const [f, c] of Object.entries(o)) { const p = path.join(d, f); if (c == null) { fs.rmSync(p); continue; } fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); } };
  const git = (...a) => { const r = spawnSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.autocrlf=false', ...a]); if (r.status) throw new Error(String(r.stderr)); };
  fs.mkdirSync(d); put(files); git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'a');
  for (const e of extra) { put(e); git('add', '-A'); git('commit', '-qm', 'b'); }
  return d;
}
const audit = (d) => run(['audit-repo', d]);

try {
  /* ---------- audit-repo ---------- */
  const okRepo = repo();
  let r = await audit(okRepo);
  ok('repo đúng: qua hết audit', r.code === 0 && !/✗/.test(r.out), r.out);
  const only = async (name, d, re) => { const x = await audit(d); ok(name, x.code === 1 && re.test(x.out) && (x.out.match(/^✗/gm) || []).length === 1, x.out); };
  await only('action theo tag bị bắt', repo({ '.github/workflows/ci.yml': CI.replace('@' + SHA, '@v7') }), /✗ Mọi action ghim[\s\S]*ci\.yml:\d+ {2}actions\/checkout@v7/);
  await only('thiếu permissions bị bắt', repo({ '.github/workflows/deploy.yml': DEPLOY.replace('permissions:\n  contents: read\n', '') }), /✗ Mọi workflow khai báo permissions/);
  await only('write-all bị bắt', repo({ '.github/workflows/deploy.yml': DEPLOY.replace('permissions:\n  contents: read\n', 'permissions: write-all\n') }), /✗ Mọi workflow khai báo permissions[\s\S]*write-all/);
  const key = 'AKIA' + 'Z7QPLM3XWT5RBN2K';
  r = await audit(repo({ 'src/s3.ts': `const k = '${key}';\n` }, [{ 'src/s3.ts': 'const k = process.env.K;\n' }]));
  ok('secret đã xoá ở commit sau vẫn bị bắt, không in nguyên giá trị', r.code === 1 && /✗ Không có secret[\s\S]*AWS access key/.test(r.out) && !r.out.includes(key), r.out);
  await only('file .env từng commit bị bắt', repo({ '.env': 'JWT_SECRET=abc\n' }, [{ '.env': null }]), /✗ Không có secret[\s\S]*\.env được commit/);
  await only('tag latest và FROM không tag bị bắt', repo({ Dockerfile: 'FROM node\nCMD ["node"]\n', 'compose.yaml': 'services:\n  api:\n    image: ghcr.io/me/task-api:latest\n' }), /✗ Không dùng tag latest[\s\S]*FROM node[\s\S]*compose\.yaml:3|✗ Không dùng tag latest[\s\S]*compose\.yaml:3[\s\S]*FROM node/);
  await only('build lại lúc deploy bị bắt', repo({ '.github/workflows/deploy.yml': DEPLOY.replace('./scripts/deploy.sh', 'docker build -t x . && ./scripts/deploy.sh') }), /✗ Deploy dùng lại image[\s\S]*build lại image/);
  await only('production không có environment bị bắt', repo({ '.github/workflows/deploy.yml': DEPLOY.replace('    environment: ${{ inputs.environment }}\n', '') }), /✗ Production đi qua environment/);
  r = await audit(path.join(okRepo, 'scripts-khong-co'));
  ok('thư mục không có: báo lỗi, mã 2', r.code === 2, r.out);

  /* ---------- check, chạy song song vì phần lớn thời gian là chờ ---------- */
  const T = [
    ['deploy và rollback êm, có repo: qua và có mã hợp lệ', { state: good, args: ['--repo', okRepo, '--new', NEW.slice(0, 7)] }, (x) => x.code === 0 && validCode(x.out)],
    ['bấm Enter thay cho --now cũng chạy', { state: good, manual: true }, (x) => x.code === 0 && /chạy lại với --repo/.test(x.out) && !validCode(x.out)],
    ['502 lúc đổi bản: trượt đúng tiêu chí', { state: { ...good, deploy: (s) => { after(300, () => { s.down = true; }); after(800, () => { s.down = false; s.v = NEW; }); } } }, (x) => fails(x, /✗ Lúc deploy: 0 request lỗi[\s\S]*HTTP 502/) && /✓ Lúc rollback/.test(x.out)],
    ['kết nối bị cắt lúc rollback: trượt đúng tiêu chí', { state: { ...good, rollback: (s) => { after(300, () => { s.drop = true; }); after(700, () => { s.drop = false; s.v = OLD; }); } } }, (x) => fails(x, /✗ Lúc rollback: 0 request lỗi/) && /✓ Lúc deploy/.test(x.out)],
    ['chỉ endpoint nghiệp vụ hỏng ở bản mới', { state: { deploy: (s) => after(300, () => { s.v = NEW; s.biz = 500; }), rollback: (s) => after(300, () => { s.v = OLD; s.biz = 200; }) } }, (x) => fails(x, /✗ Lúc deploy[\s\S]*endpoint nghiệp vụ: HTTP 500/)],
    ['rollback về nhầm bản', { state: { ...good, rollback: (s) => after(300, () => { s.v = OTHER; }) } }, (x) => fails(x, /✗ Bản sau rollback đúng sha cũ/)],
    ['rollback quá chậm', { state: { ...good, rollback: (s) => after(3500, () => { s.v = OLD; }) }, args: ['--rollback-limit', '2'] }, (x) => fails(x, /✗ Rollback xong/)],
    ['không rollback', { state: { deploy: good.deploy }, args: ['--rollback-limit', '2'] }, (x) => fails(x, /✗ Rollback xong dưới/)],
    ['kẹt lẫn hai phiên bản', { state: { deploy: (s) => { s.mix = true; } }, args: ['--deploy-limit', '3'] }, (x) => fails(x, /✗ Bản mới phục vụ 100%[\s\S]*vẫn thấy lẫn/)],
    ['pipeline xanh nhưng bản cũ vẫn chạy', { state: {}, args: ['--deploy-limit', '2'] }, (x) => fails(x, /✗ Bản mới phục vụ 100%[\s\S]*vẫn trả a1b2c3d4e5f6/)],
    ['lên nhầm sha so với --new', { state: good, args: ['--new', OTHER] }, (x) => fails(x, /✗ Bản lên đúng là c0ffee/)],
    ['bản mới quên GIT_SHA', { state: { ...good, deploy: (s) => after(300, () => { s.v = 'dev'; }) } }, (x) => fails(x, /✗ Phiên bản mới là git sha/)],
    ['/version không phải sha: dừng trước khi đo', { state: {}, start: { v: 'dev' } }, (x) => fails(x, /✗ GET \/version[\s\S]*không phải git sha[\s\S]*Chưa đo được/)],
    ['endpoint nghiệp vụ cần đăng nhập: chỉ cách thêm header', { state: {}, start: { need: 'Bearer t' } }, (x) => fails(x, /✗ Endpoint nghiệp vụ[\s\S]*401[\s\S]*--header/)],
    ['có header thì qua', { state: good, start: { need: 'Bearer t' }, args: ['--header', 'Authorization: Bearer t'] }, (x) => x.code === 0],
    ['bị rate limit thì nói rõ là 429', { state: { ...good, deploy: (s) => { after(300, () => { s.v = NEW; s.biz = 429; }); after(900, () => { s.biz = 200; }); } } }, (x) => fails(x, /rate limit của chính bạn/)]
  ];
  for (let i = 0; i < T.length; i += 8) await Promise.all(T.slice(i, i + 8).map(async ([n, sc, f]) => { const x = await scenario(sc); ok(n, f(x), x.out); }));
  r = await run(['check', '--url', 'http://127.0.0.1:1', '--path', '/x', '--rollback-limit', '300']);
  ok('không cho nới giới hạn rollback quá 120 giây', r.code === 2 && /1 đến 120/.test(r.out), r.out);
  r = await run([]);
  ok('không tham số thì in hướng dẫn', r.code === 0 && /audit-repo/.test(r.out), r.out);
} finally { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); }
console.log(failed ? `\n${failed} kiểm tra hỏng` : '\nOK');
process.exit(failed ? 1 : 0);
