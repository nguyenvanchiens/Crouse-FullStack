// Kiểm tra kit git-gym: làm đúng thì qua, từng kiểu làm sai thì trượt đúng tiêu chí. Chạy: node tests/kits/git-gym.test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'kits', 'git-gym.mjs');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'git gym ')); // có dấu cách trong đường dẫn để bắt lỗi quên trích dẫn
const ROOT = path.join(TMP, 'git-gym'), SAVE = path.join(TMP, 'ban-goc');
const ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_EDITOR: 'true', LC_ALL: 'C' };
const DIRS = ['1-xung-dot', '2-cuu-commit', '3-tim-loi', '4-lo-secret', '5-rebase-sach'];
let failed = 0;
const ok = (c, m, extra = '') => { console.log(`${c ? '✓' : '✗'} ${m}${c ? '' : '\n' + extra}`); if (!c) failed++; };
const kit = (args, cwd = TMP) => { const r = spawnSync(process.execPath, [KIT, ...args], { cwd, encoding: 'utf8', timeout: 60000 }); return { code: r.status, out: r.stdout + r.stderr }; };

let cwd = ROOT;
const at = (n) => { cwd = path.join(ROOT, DIRS[n - 1]); };
const g = (args, o = {}) => { const r = spawnSync('git', args, { cwd, env: { ...ENV, ...o.env }, encoding: 'utf8', timeout: 60000 }); if (!o.may && r.status !== 0) throw new Error(`git ${args.join(' ')} -> ${r.status}\n${r.stdout}${r.stderr}`); return (r.stdout || '').trim(); };
const read = (f) => fs.readFileSync(path.join(cwd, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(cwd, f), s);
const find = (msg, ref = '--all') => g(['log', ref, '--format=%h', '--fixed-strings', '--grep=' + msg]).split('\n').pop();
// Trình soạn thảo giả cho rebase -i: áp các luật [mẫu, thay bằng] lên danh sách việc
const ED = path.join(TMP, 'ed.mjs');
fs.writeFileSync(ED, `import fs from 'node:fs'; const f = process.argv.at(-1); let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of JSON.parse(process.env.LUAT)) s = s.replace(new RegExp(a, 'm'), b); fs.writeFileSync(f, s);`);
const seq = (rules) => ({ env: { LUAT: JSON.stringify(rules), GIT_SEQUENCE_EDITOR: `node "${ED.replace(/\\/g, '/')}"` } });

const restore = (n) => { for (const d of [DIRS[n - 1], `kho-tu-xa/${DIRS[n - 1]}.git`]) { const a = path.join(SAVE, d), b = path.join(ROOT, d); if (!fs.existsSync(a)) continue; fs.rmSync(b, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); fs.cpSync(a, b, { recursive: true }); } at(n); };
// Làm lại việc n theo một kịch bản rồi chấm. want = null: phải đạt; want = chuỗi: tiêu chí đó phải trượt
function scene(n, name, want, act) {
  try {
    restore(n); act();
    const r = kit(['check', String(n)]);
    if (want === null) return ok(r.code === 0 && !r.out.includes('✗'), `việc ${n}, làm đúng (${name})`, r.out);
    const bad = r.out.split('\n').filter((l) => l.includes('✗'));
    ok(r.code === 1 && bad.some((l) => l.includes(want)), `việc ${n}, làm sai (${name}) trượt “${want}”`, r.out);
  } catch (e) { ok(false, `việc ${n} (${name})`, e.stack); }
}

const MERGED = `export const payment = {\n  url: 'https://pay.example.com',\n  timeoutMs: 8000,\n  retries: 3,\n  methods: ['card', 'momo', 'zalopay', 'vnpay'],\n};\n`;
const merge = (cfg, fixName = true) => { g(['merge', 'feature/retry'], { may: true }); if (cfg) write('cau-hinh.mjs', cfg); if (fixName) write('hoa-don.mjs', read('hoa-don.mjs').replaceAll('fee', 'tinhPhi')); g(['add', '.']); g(['commit', '-q', '--no-edit']); };
let culprit = ''; // tìm một lần bằng bisect thật, các kịch bản sau dùng lại vì cùng một kho gốc
const bisect = () => { g(['bisect', 'start', 'HEAD', 'v1.0.0']); g(['bisect', 'run', 'node', '../kiem-tra-gio-hang.mjs']); culprit = g(['rev-parse', 'refs/bisect/bad']); };
const clean = (push = true) => {
  g(['rebase', '-i', 'HEAD~4'], seq([['^pick (.*đọc cấu hình.*)$', 'edit $1']]));
  g(['rm', '-q', '--cached', '.env']); write('.gitignore', '.env\n'); g(['add', '.gitignore']); g(['commit', '-q', '--amend', '--no-edit']); g(['rebase', '--continue']);
  if (push) g(['push', '-q', 'origin', 'main']);
};
const DROP = [['^pick (.*wip: .*)$', 'drop $1']];
const ORDER = `export function locDon(ds, dk = {}) {\n  return ds.filter((d) => !d.daXoa && (!dk.trangThai || d.trangThai === dk.trangThai) && (!dk.tuNgay || d.ngay >= dk.tuNgay));\n}\n`;
const rebase = (rules, body = ORDER, args = ['--autosquash']) => { g(['rebase', '-i', ...args, 'main'], { ...seq(rules), may: true }); for (let i = 0; i < 4 && fs.existsSync(path.join(cwd, '.git/rebase-merge')); i++) { write('don-hang.mjs', body); g(['add', '.']); g(['rebase', '--continue'], { may: true }); } };
const push5 = () => g(['push', '-q', '--force-with-lease', '--force-if-includes', 'origin', 'feature/loc-don']);

try {
  let r = kit([]); ok(r.code === 0 && r.out.includes('setup'), 'không tham số thì in hướng dẫn', r.out);
  r = kit(['check']); ok(r.code === 2 && r.out.includes('setup'), 'check khi chưa setup thì báo cần setup', r.out);
  r = kit(['setup']); ok(r.code === 0 && DIRS.every((d) => fs.existsSync(path.join(ROOT, d, '.git'))), 'setup dựng đủ 5 kho', r.out);
  r = kit(['setup']); ok(r.code === 2 && r.out.includes('Đã có'), 'setup lần hai không ghi đè', r.out);
  r = kit(['check']); ok(r.code === 1 && r.out.includes('Đạt 0/5') && !/GITGYM-/.test(r.out), 'chưa làm gì thì 0/5 và không có mã', r.out);
  fs.cpSync(ROOT, SAVE, { recursive: true });

  scene(1, 'lấy nguyên một bên', 'Giữ timeout mới', () => { g(['merge', '-X', 'theirs', 'feature/retry']); });
  scene(1, 'commit còn dấu xung đột', 'Không còn dấu', () => merge(null));
  scene(1, 'quên một phương thức', 'Có đủ 4 phương thức', () => merge(MERGED.replace(", 'zalopay'", '')));
  scene(1, 'không chạy thử nên hỏng hoaDon', 'Hàm hoaDon', () => merge(MERGED, false));
  scene(1, 'chép tay, không merge', 'main chứa đủ commit', () => { write('cau-hinh.mjs', MERGED); g(['commit', '-qam', 'gộp']); });
  scene(1, 'bỏ dở giữa chừng', 'dở dang', () => g(['merge', 'feature/retry'], { may: true }));

  scene(2, 'cứu nhầm commit wip', 'cuu-ho chứa đủ', () => g(['branch', 'cuu-ho', g(['log', '-g', '--format=%h', '--grep=wip']).split('\n')[0]]));
  scene(2, 'reset main về commit cũ', 'main vẫn giữ', () => { const h = g(['log', '-g', '--format=%h', '--grep=tổng doanh thu']).split('\n')[0]; g(['reset', '-q', '--hard', h]); g(['branch', 'cuu-ho']); });
  scene(2, 'gõ lại code', 'cuu-ho chứa đủ', () => { g(['switch', '-qc', 'cuu-ho']); write('bao-cao.mjs', '// gõ lại\n'); g(['add', '.']); g(['commit', '-qm', 'feat(bao-cao): thêm tổng doanh thu']); });

  scene(3, 'quên bisect reset', 'Đã thoát bisect', bisect);
  scene(3, 'gắn tag sai chỗ', 'Tag thu-pham', () => { const h = culprit; g(['tag', 'thu-pham', h + '~1']); g(['revert', '--no-edit', h]); });
  scene(3, 'quay cả nhánh về bản cũ', 'Không mất commit', () => { const h = culprit; g(['tag', 'thu-pham', h]); g(['reset', '-q', '--hard', h + '~1']); });
  scene(3, 'tìm ra nhưng chưa sửa', 'main tính đúng', () => g(['tag', 'thu-pham', culprit]));

  scene(4, 'xoá .env bằng commit mới', 'Không commit nào còn chứa khoá', () => { g(['rm', '-q', '--cached', '.env']); write('.gitignore', '.env\n'); g(['add', '.gitignore']); g(['commit', '-qm', 'chore: bỏ .env']); });
  scene(4, 'bỏ cả commit', 'Giữ đủ 4 commit', () => g(['rebase', '-i', 'origin/main'], seq([['^pick (.*đọc cấu hình.*)$', 'drop $1']])));
  scene(4, 'push trước rồi force push', 'chưa bao giờ push khoá', () => { g(['push', '-q', 'origin', 'main']); clean(false); g(['push', '-qf', 'origin', 'main']); });
  scene(4, 'xoá luôn file .env', 'vẫn còn trên máy', () => { clean(); fs.rmSync(path.join(cwd, '.env')); });

  scene(5, 'merge main vào nhánh', 'nằm thẳng trên đầu main', () => { g(['merge', 'main'], { may: true }); write('don-hang.mjs', ORDER); g(['add', '.']); g(['commit', '-q', '--no-edit']); });
  scene(5, 'không dọn commit rác', 'Chỉ còn đúng 2 commit', () => { rebase([], ORDER, ['--no-autosquash']); push5(); });
  scene(5, 'mất điều kiện của main', 'Bộ lọc giữ cả hai ý', () => { rebase(DROP, ORDER.replace('!d.daXoa && ', '')); push5(); });
  scene(5, 'bỏ luôn commit fixup', 'Phân trang đã sửa lỗi', () => { rebase([...DROP, ['^fixup (.*)$', 'drop $1']]); push5(); });
  scene(5, 'quên đẩy lại', 'Remote đã có bản mới', () => rebase(DROP));

  // Làm đúng cả năm việc, để nguyên kết quả rồi chấm toàn bộ
  scene(1, 'gộp giữ ý hai bên', null, () => merge(MERGED));
  scene(2, 'cứu bằng reflog', null, () => g(['branch', 'cuu-ho', g(['log', '-g', '--format=%h', '--grep=tổng doanh thu']).split('\n')[0]]));
  scene(3, 'bisect run rồi revert', null, () => { g(['tag', 'thu-pham', culprit]); g(['revert', '--no-edit', 'thu-pham']); });
  scene(4, 'rebase -i, gỡ .env khỏi commit', null, () => clean());
  scene(5, 'rebase, autosquash, drop', null, () => { rebase(DROP); push5(); });
  r = kit(['check'], path.join(ROOT, DIRS[2]));
  const code = /GITGYM-([A-Z0-9]{4})-([A-Z0-9]+)/.exec(r.out);
  let h = 2166136261; for (const c of `GITGYM|${(code?.[1] || '').toLowerCase()}|devpath`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  ok(r.code === 0 && code && code[2] === h.toString(36).toUpperCase(), 'đạt cả 5 thì in mã hoàn thành hợp lệ, gọi được từ thư mục con', r.out);
  r = kit(['reset', '3']); const r2 = kit(['check', '3']); ok(r.code === 0 && r2.code === 1, 'reset dựng lại một việc', r.out + r2.out);
  r = kit(['check', '9']); ok(r.code === 2, 'số việc sai thì báo rõ', r.out);
} finally { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log(failed ? `\n${failed} lỗi` : '\nOK');
process.exit(failed ? 1 : 0);
