/* Chấm bài bash trong môi trường shell mô phỏng (just-bash), hệ thống file nằm trong bộ nhớ.
 *
 * ex: { files: { '/duong/dan': 'nội dung' }, modes: { '/duong/dan': 0o644 }, cwd, env, cmds, twice, solution, checks }
 *   cmds: lệnh hệ thống giả, khớp theo tiền tố dài nhất: { 'journalctl -u api': 'log...', 'systemctl status api': '...' }
 *   twice: chạy bài làm hai lần liên tiếp rồi mới kiểm tra (bài về tính idempotent)
 * Các loại check (n: tên tiêu chí, why: giải thích khi sai):
 *   { out: 'chuỗi' | /re/ }        stdout của bài làm
 *   { exit: 0 }                    mã thoát của bài làm
 *   { run: 'lệnh', is: ... }       chạy thêm lệnh sau bài làm, so stdout (is bỏ trống: chỉ cần mã thoát 0)
 *   { must, mustNot }              luật trên văn bản script (đã bỏ chú thích)
 */
const tidy = (s) => String(s).replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
const same = (got, want) => (want instanceof RegExp ? want.test(got) : tidy(got) === tidy(want));
const cut = (s) => { const t = tidy(s); return t.length > 300 ? t.slice(0, 300) + '…' : t || '(trống)'; };
const arr = (x) => (Array.isArray(x) ? x : [x]);
const strip = (s) => s.split('\n').map((l) => l.replace(/(^|\s)#(?!!).*$/, '$1')).join('\n');

export async function makeShell(mods, ex) {
  const { Bash, defineCommand } = mods;
  const custom = [];
  const byName = {};
  for (const [k, v] of Object.entries(ex.cmds || {})) { const [name, ...rest] = k.split(' '); (byName[name] = byName[name] || []).push([rest.join(' '), v]); }
  for (const [name, list] of Object.entries(byName)) {
    list.sort((a, b) => b[0].length - a[0].length);
    custom.push(defineCommand(name, async (args) => {
      const line = args.join(' ');
      const m = list.find(([p]) => line === p || line.startsWith(p ? p + ' ' : ''));
      if (!m) return { stdout: '', stderr: `${name}: trong bài tập này chỉ mô phỏng: ${list.map(([p]) => (name + ' ' + p).trim()).join(' ; ')}\n`, exitCode: 1 };
      const r = typeof m[1] === 'string' ? { stdout: m[1] } : m[1];
      return { stdout: r.stdout || '', stderr: r.stderr || '', exitCode: r.exitCode || 0 };
    }));
  }
  const sh = new Bash({ files: ex.files || {}, cwd: ex.cwd || '/home/user', env: { HOME: '/home/user', USER: 'user', ...(ex.env || {}) }, customCommands: custom, executionLimits: { maxLoopIterations: 20000, maxCommandCount: 20000 } });
  await sh.exec(`mkdir -p ${ex.cwd || '/home/user'}`);
  for (const [f, m] of Object.entries(ex.modes || {})) await sh.exec(`chmod ${m.toString(8)} ${f}`);
  return sh;
}

export async function gradeBash(mods, ex, src) {
  const text = String(src).replace(/\r\n?/g, '\n');
  if (!strip(text).trim()) return { ok: false, results: [{ n: 'Có câu lệnh', ok: false, why: 'Bạn chưa viết lệnh nào.' }] };
  const sh = await makeShell(mods, ex);
  let r;
  try {
    r = await sh.exec(text);
    if (ex.twice) r = await sh.exec(text);
  } catch (e) {
    return { ok: false, stdout: '', stderr: String(e.message || e), results: [{ n: 'Script chạy được', ok: false, why: `Shell báo: ${String(e.message || e).split('\n')[0]}` }] };
  }
  const code = strip(text);
  const results = [];
  for (const c of ex.checks) {
    let ok = true, detail = '';
    if (c.must && !arr(c.must).every((re) => re.test(code))) ok = false;
    if (c.mustNot && arr(c.mustNot).some((re) => re.test(code))) ok = false;
    if (ok && c.exit != null && r.exitCode !== c.exit) { ok = false; detail = `Mã thoát là ${r.exitCode}, cần ${c.exit}.${r.stderr ? ' Lỗi: ' + cut(r.stderr) : ''}`; }
    if (ok && c.out != null && !same(r.stdout, c.out)) { ok = false; detail = `Script in ra: ${cut(r.stdout)}${r.stderr ? ' Lỗi: ' + cut(r.stderr) : ''}`; }
    if (ok && c.run) {
      const v = await sh.exec(c.run);
      if (c.is == null ? v.exitCode !== 0 : !same(v.stdout, c.is)) { ok = false; detail = c.is == null ? '' : `Kiểm tra bằng “${c.run}” ra: ${cut(v.stdout || v.stderr)}`; }
    }
    results.push({ n: c.n, ok, why: ok ? undefined : [detail, c.why].filter(Boolean).join(' ') });
  }
  return { ok: results.every((x) => x.ok), results, stdout: r.stdout, stderr: r.stderr, exitCode: r.exitCode };
}
