#!/usr/bin/env node
// Phòng tập Git của khóa học (GITGYM). Cần Node 24 trở lên và Git 2.30 trở lên, không cần cài gói nào.
// Cách dùng:  node git-gym.mjs setup      tạo thư mục git-gym/ gồm 5 kho Git đang gặp sự cố
//             node git-gym.mjs check      chấm cả 5 việc      (check 3: chỉ chấm việc 3)
//             node git-gym.mjs reset 3    dựng lại việc 3 từ đầu
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const KIT = 'GITGYM';
const DIR = 'git-gym', STATE = '.gym.json';
function doneCode(kit) { const r = Math.random().toString(36).slice(2, 6).padEnd(4, '0'); let h = 2166136261; for (const c of `${kit}|${r}|devpath`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return `${kit}-${r}-${h.toString(36)}`.toUpperCase(); }

/* ---------- Gọi git, không chịu ảnh hưởng của cấu hình riêng trên máy ---------- */
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
Object.assign(ENV, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0', GIT_EDITOR: 'true', LC_ALL: 'C' });
const run = (cwd, args, input) => {
  const r = spawnSync('git', args, { cwd, env: ENV, input, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  return { ok: r.status === 0, out: (r.stdout || '').trimEnd(), err: (r.stderr || (r.error && r.error.message) || '').trimEnd() };
};
const git = (cwd, args, input) => { const r = run(cwd, args, input); if (!r.ok) throw new Error(`git ${args.join(' ')}: ${r.err || r.out}`); return r.out; };
const rev = (cwd, name) => { const r = run(cwd, ['rev-parse', '--verify', '--quiet', name + '^{commit}']); return r.ok ? r.out : ''; };
const isAncestor = (cwd, a, b) => !!a && !!b && run(cwd, ['merge-base', '--is-ancestor', a, b]).ok;
// Đọc nhiều file ở một commit bằng một lần gọi git. File không có thì trả về chuỗi rỗng
function read(cwd, ref, names) {
  const r = spawnSync('git', ['cat-file', '--batch'], { cwd, env: ENV, input: names.map((n) => `${ref}:${n}\n`).join(''), maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  let b = r.stdout || Buffer.alloc(0);
  return names.map((n) => {
    const nl = b.indexOf(10), head = b.subarray(0, nl).toString(), m = / blob (\d+)$/.exec(head);
    if (!m) { b = b.subarray(nl + 1); return ''; }
    const end = nl + 1 + Number(m[1]), text = b.subarray(nl + 1, end).toString('utf8');
    b = b.subarray(end + 1);
    return text;
  });
}
const lines = (s) => (s ? s.split('\n').filter(Boolean) : []);

/* ---------- Dựng kho bằng fast-import: cả chuỗi commit chỉ tốn một lần gọi git ---------- */
const T0 = Math.floor(Date.now() / 1000) - 36 * 3600;
const WHO = { an: 'An Trần <an@example.com>', binh: 'Bình Lê <binh@example.com>', ban: 'Bạn <ban@example.com>' };
// commits: [{ ref, id, from, msg, who, files }], files là toàn bộ nội dung của kho ở commit đó. Trả về { id: hash }
function build(dir, commits, refs) {
  fs.mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q', '-b', 'main']);
  const data = (s) => `data ${Buffer.byteLength(s)}\n${s}\n`;
  let out = '';
  commits.forEach((c, i) => {
    const who = `${WHO[c.who || 'an']} ${T0 + i * 1500} +0700`;
    out += `commit refs/tmp/work\nmark :${i + 1}\nauthor ${who}\ncommitter ${who}\n${data(c.msg + '\n')}`;
    const from = c.from ? commits.findIndex((x) => x.id === c.from) + 1 : 0;
    out += from ? `from :${from}\n` : i ? 'from 0000000000000000000000000000000000000000\n' : '';
    out += 'deleteall\n' + Object.entries(c.files).map(([f, s]) => `M 100644 inline ${f}\n${data(s)}`).join('');
  });
  const marks = path.join(dir, '.git', 'gym-marks');
  git(dir, ['fast-import', '--quiet', '--force', `--export-marks=${marks}`], out);
  const ids = {};
  for (const l of lines(fs.readFileSync(marks, 'utf8'))) { const [m, h] = l.split(' '); ids[commits[+m.slice(1) - 1].id] = h; }
  fs.rmSync(marks);
  git(dir, ['update-ref', '-d', 'refs/tmp/work']);
  for (const [r, id] of Object.entries(refs)) git(dir, ['update-ref', r, ids[id]]);
  const cfg = [['core.autocrlf', 'false'], ['core.safecrlf', 'false'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false'], ['gc.auto', '0'], ['user.name', 'Bạn'], ['user.email', 'ban@example.com'], ['advice.detachedHead', 'false']];
  fs.appendFileSync(path.join(dir, '.git', 'config'), cfg.map(([k, v]) => { const [s, n] = k.split('.'); return `[${s}]\n\t${n} = ${v}\n`; }).join(''));
  return ids;
}
const checkout = (dir, branch) => { git(dir, ['symbolic-ref', 'HEAD', 'refs/heads/' + branch]); git(dir, ['reset', '-q', '--hard']); };
function remote(root, name, dir) {
  const bare = path.join(root, 'kho-tu-xa', name + '.git');
  fs.mkdirSync(path.dirname(bare), { recursive: true });
  git(root, ['init', '-q', '--bare', '-b', 'main', bare]);
  git(dir, ['remote', 'add', 'origin', bare.replace(/\\/g, '/')]);
  return bare;
}

/* ---------- Chạy thử code của kho trong tiến trình riêng, có giới hạn thời gian ---------- */
// files: { tên: nội dung }. body được chạy với hàm load(tên) trả về module và phải in JSON.
function probe(files, body) {
  const src = `const F = ${JSON.stringify(files)};
const urls = {};
const url = (f) => urls[f] ??= 'data:text/javascript;charset=utf-8,' + encodeURIComponent(F[f].replace(/from\\s*(['"])\\.\\/([\\w.-]+)\\1/g, (_, q, n) => F[n] == null ? 'from "khong-co-' + n + '"' : 'from ' + JSON.stringify(url(n))));
const load = (f) => import(url(f));
try { const r = await (async () => { ${body} })(); process.stdout.write('\\n@@' + JSON.stringify(r)); } catch (e) { process.stdout.write('\\n@@' + JSON.stringify({ loi: String(e.message).split('\\n')[0] })); }`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-'], { input: src, encoding: 'utf8', timeout: 8000, windowsHide: true });
  const m = /@@(.*)$/s.exec(r.stdout || '');
  return m ? JSON.parse(m[1]) : { loi: r.error ? 'chạy quá 8 giây' : 'code không chạy được' };
}
const MARK = /^(<{7}|={7}|>{7}|\|{7})( |$)/m;
// Hai điều kiện chung: không còn thao tác dở dang, không còn thay đổi chưa commit
function settled(dir) {
  const g = path.join(dir, '.git'), has = (f) => fs.existsSync(path.join(g, f));
  const busy = has('MERGE_HEAD') ? 'merge' : has('rebase-merge') || has('rebase-apply') ? 'rebase' : has('CHERRY_PICK_HEAD') ? 'cherry-pick' : has('REVERT_HEAD') ? 'revert' : has('BISECT_LOG') ? 'bisect' : '';
  if (busy) return `Kho đang dở lệnh ${busy}. ${busy === 'bisect' ? 'Chạy `git bisect reset` để quay về main.' : `Làm nốt rồi chạy \`git ${busy} --continue\`, hoặc \`git ${busy} --abort\` để làm lại.`}`;
  const st = git(dir, ['status', '--porcelain', '--untracked-files=no']);
  return st ? `Còn thay đổi chưa commit: ${lines(st).map((l) => l.slice(3)).join(', ')}. Xem bằng \`git status\`.` : '';
}
const T = (n, ok, why) => ({ n, ok: !!ok, why });

/* ================= Việc 1: xung đột merge ================= */
const pay = (o) => `// Cấu hình cổng thanh toán\nexport const payment = {\n  url: 'https://pay.example.com',\n  timeoutMs: ${o.t},\n${o.r ? `  retries: ${o.r},\n` : ''}  methods: [${o.m.map((x) => `'${x}'`).join(', ')}],\n};\n`;
const fee = (n) => `// Phí thanh toán: 2% số tiền, tối thiểu 1.000 đồng\nexport function ${n}(amount) {\n  return Math.max(1000, Math.round(amount * 0.02));\n}\n`;
const bill = `import { fee } from './phi.mjs';\n\n// Tổng tiền khách phải trả, đã gồm phí\nexport function hoaDon(amount) {\n  return amount + fee(amount);\n}\n`;
const task1 = {
  dir: '1-xung-dot', t: 'Gộp nhánh có xung đột',
  setup(dir) {
    const readme = '# Thanh toán\n';
    const base = { 'README.md': readme, 'cau-hinh.mjs': pay({ t: 5000, m: ['card', 'momo'] }), 'phi.mjs': fee('fee') };
    const m1 = { ...base, 'cau-hinh.mjs': pay({ t: 8000, m: ['card', 'momo', 'zalopay'] }) };
    const m2 = { ...m1, 'phi.mjs': fee('tinhPhi') };
    const f1 = { ...base, 'cau-hinh.mjs': pay({ t: 5000, r: 3, m: ['card', 'momo', 'vnpay'] }) };
    const f2 = { ...f1, 'hoa-don.mjs': bill };
    const id = build(dir, [
      { id: 'a', msg: 'feat: khởi tạo cấu hình thanh toán', files: base },
      { id: 'm1', from: 'a', who: 'binh', msg: 'fix: tăng timeout lên 8 giây, thêm ZaloPay\n\nCổng thanh toán trả lời chậm vào giờ cao điểm.', files: m1 },
      { id: 'm2', from: 'm1', who: 'binh', msg: 'refactor: đổi tên hàm fee thành tinhPhi', files: m2 },
      { id: 'f1', from: 'a', msg: 'feat: thử lại 3 lần khi lỗi mạng, thêm VNPay', files: f1 },
      { id: 'f2', from: 'f1', msg: 'feat: tính tổng hoá đơn gồm phí', files: f2 }
    ], { 'refs/heads/main': 'm2', 'refs/heads/feature/retry': 'f2' });
    checkout(dir, 'main');
    return { main: id.m2, feature: id.f2 };
  },
  check(dir, s) {
    const busy = settled(dir), head = rev(dir, 'main');
    const names = ['cau-hinh.mjs', 'phi.mjs', 'hoa-don.mjs'], text = read(dir, 'main', names), files = Object.fromEntries(names.map((n, i) => [n, text[i]]));
    const merged = isAncestor(dir, s.main, head) && isAncestor(dir, s.feature, head);
    const { p, b } = merged ? probe(files, `const get = async (f) => { try { return await f(); } catch (e) { return { loi: String(e.message).split('\\n')[0] }; } }; return { p: await get(async () => (await load('cau-hinh.mjs')).payment), b: await get(async () => { const { hoaDon } = await load('hoa-don.mjs'); return [hoaDon(1000000), hoaDon(10000)]; }) };`) : { p: { loi: '' }, b: { loi: '' } };
    const w = (x) => (merged ? x : 'Chưa gộp nên chưa chấm được.');
    const want = ['card', 'momo', 'vnpay', 'zalopay'];
    return [
      T('Không còn thao tác dở dang trong kho', !busy, busy),
      T('main chứa đủ commit của cả hai nhánh', merged, 'Chưa thấy đủ commit của `main` cũ và `feature/retry` trong `main`. Đứng ở `main` rồi chạy `git merge feature/retry`. Chép tay nội dung sang rồi commit thì lịch sử không ghi nhận là đã gộp.'),
      T('Không còn dấu <<<<<<< ======= >>>>>>> trong file', merged && !Object.values(files).some((x) => MARK.test(x)), w('Còn dấu xung đột trong bản đã commit. Kiểm tra bằng `git diff --check` trước khi `git add`.')),
      T('Giữ timeout mới (8000) và số lần thử lại (3)', p.timeoutMs === 8000 && p.retries === 3, w(p.loi ? `Không đọc được cau-hinh.mjs: ${p.loi}.` : `Đang là timeoutMs ${p.timeoutMs}, retries ${p.retries}. Mỗi bên sửa một điều có lý do riêng; chọn nguyên một bên là xoá mất việc của bên kia. Đọc message bằng \`git log --oneline --all\`.`)),
      T('Có đủ 4 phương thức thanh toán, không trùng', Array.isArray(p.methods) && [...p.methods].sort().join() === want.join(), w(p.loi ? 'Chưa đọc được danh sách.' : `Đang có: ${(p.methods || []).join(', ')}. Hai nhánh cùng thêm một phương thức vào cùng dòng, cần giữ cả hai.`)),
      T('Hàm hoaDon chạy đúng sau khi gộp', Array.isArray(b) && b[0] === 1020000 && b[1] === 11000, w(b.loi ? `Gọi hoaDon bị lỗi: ${b.loi}. Git gộp phần này không báo xung đột, nhưng một bên đã đổi tên hàm mà bên kia đang dùng. Vì vậy phải chạy thử code sau mỗi lần merge.` : 'hoaDon trả sai kết quả: 1.000.000 đồng phải thành 1.020.000, 10.000 đồng phải thành 11.000.'))
    ];
  }
};

/* ================= Việc 2: cứu commit bị mất ================= */
const csv = (n) => ['// Xuất báo cáo doanh thu ra CSV\nexport const header = \'ngay,doanh_thu\';\n', 'export const row = (d) => `${d.ngay},${d.tien}`;\n', 'export const toCsv = (ds, thang) => [header, ...ds.filter((d) => d.ngay.startsWith(thang)).map(row)].join(\'\\n\');\n', 'export const total = (ds) => ds.reduce((s, d) => s + d.tien, 0);\n'].slice(0, n).join('');
const task2 = {
  dir: '2-cuu-commit', t: 'Cứu commit sau reset --hard',
  setup(dir) {
    const b = { 'README.md': '# Báo cáo doanh thu\n' }, b2 = { ...b, 'du-lieu.json': '[{ "ngay": "2026-11-02", "tien": 1200000 }]\n' };
    const F = (n) => ({ ...b2, 'bao-cao.mjs': csv(n) });
    const id = build(dir, [
      { id: 'a', who: 'ban', msg: 'docs: tạo dự án báo cáo', files: b },
      { id: 'b', who: 'ban', from: 'a', msg: 'chore: thêm dữ liệu mẫu', files: b2 },
      { id: 'l1', who: 'ban', from: 'b', msg: 'feat(bao-cao): in từng dòng CSV', files: F(2) },
      { id: 'l2', who: 'ban', from: 'l1', msg: 'feat(bao-cao): lọc theo tháng', files: F(3) },
      { id: 'l3', who: 'ban', from: 'l2', msg: 'feat(bao-cao): thêm tổng doanh thu', files: F(4) },
      { id: 'x', who: 'ban', from: 'b', msg: 'wip: thử thư viện vẽ biểu đồ', files: { ...b2, 'bieu-do.mjs': '// thử, chưa chạy\n' } },
      { id: 'n', who: 'ban', from: 'b', msg: 'docs: ghi cách chạy', files: { ...b2, 'README.md': '# Báo cáo doanh thu\n\nChạy: node bao-cao.mjs\n' } }
    ], {});
    const mv = (msg, k) => git(dir, ['update-ref', '-m', msg, 'HEAD', id[k]]);
    mv('commit (initial): docs: tạo dự án báo cáo', 'a'); mv('commit: chore: thêm dữ liệu mẫu', 'b');
    mv('commit: feat(bao-cao): in từng dòng CSV', 'l1'); mv('commit: feat(bao-cao): lọc theo tháng', 'l2'); mv('commit: feat(bao-cao): thêm tổng doanh thu', 'l3');
    mv('reset: moving to HEAD~3', 'b'); mv('commit: wip: thử thư viện vẽ biểu đồ', 'x'); mv('reset: moving to HEAD~1', 'b'); mv('commit: docs: ghi cách chạy', 'n');
    git(dir, ['reset', '-q', '--hard']);
    return { main: id.n, lost: id.l3, partial: [id.l1, id.l2], junk: id.x };
  },
  check(dir, s) {
    const c = rev(dir, 'refs/heads/cuu-ho'), main = rev(dir, 'main'), busy = settled(dir);
    const got = isAncestor(dir, s.lost, c);
    let why = 'Chưa có nhánh `cuu-ho`. Tìm mã commit trong `git reflog` rồi `git branch cuu-ho <mã>`.';
    if (c === s.junk || isAncestor(dir, s.junk, c)) why = 'Nhánh `cuu-ho` đang trỏ vào commit "wip: thử thư viện vẽ biểu đồ", không phải phần báo cáo. Đọc message ở từng dòng reflog.';
    else if (s.partial.includes(c)) why = 'Mới cứu được một phần: nhánh thiếu commit "feat(bao-cao): thêm tổng doanh thu". Commit mới nhất trong ba commit kéo theo hai commit trước nó.';
    else if (c && !got) why = 'Nhánh `cuu-ho` có tồn tại nhưng không chứa các commit gốc đã mất. Gõ lại code không phải là cứu: mã commit, tác giả và thời gian đều khác. Tìm lại bằng `git reflog`.';
    return [
      T('Nhánh cuu-ho chứa đủ 3 commit báo cáo ban đầu', got, why),
      T('main vẫn giữ commit "docs: ghi cách chạy"', isAncestor(dir, s.main, main), '`main` đã mất commit làm sau khi reset. Có lẽ bạn chạy `git reset --hard` ngay trên `main` để quay về commit cũ. Commit đó cũng nằm trong reflog, hãy đưa `main` trở lại.'),
      T('Không còn thao tác dở dang trong kho', !busy, busy)
    ];
  }
};

/* ================= Việc 3: bisect ================= */
const ZONES = ['ha-noi', 'hai-phong', 'quang-ninh', 'bac-ninh', 'nam-dinh', 'thanh-hoa', 'nghe-an', 'ha-tinh', 'hue', 'da-nang', 'quang-nam', 'quang-ngai', 'binh-dinh', 'phu-yen', 'khanh-hoa', 'lam-dong', 'dak-lak', 'gia-lai', 'dong-nai', 'binh-duong', 'ho-chi-minh', 'long-an', 'tien-giang', 'ben-tre', 'vinh-long', 'can-tho', 'an-giang', 'kien-giang', 'soc-trang', 'ca-mau'];
// v: 0 = bản đầu, 1 = gộp khai báo biến, 2 = viết lại công thức, 3 = sửa chú thích. bad: điều kiện sai
const cart = (n, v, bad, broken) => `// Giỏ hàng: mua từ 10 sản phẩm trở lên được giảm 5%${v >= 3 ? ' tổng tiền' : ''}
export function tongTien(items) {
${v >= 1 ? '  let tien = 0, soLuong = 0;' : '  let tien = 0;\n  let soLuong = 0;'}
  for (const x of items) {
    tien += x.gia * x.soLuong;
    soLuong += x.soLuong;
  }
  const giam = soLuong ${bad ? '>' : '>='} 10 ? 0.05 : 0;
  return Math.round(${v >= 2 ? 'tien - tien * giam' : 'tien * (1 - giam)'});
}

// Phí giao hàng theo tỉnh, đơn vị đồng
export const phiGiao = {
${ZONES.slice(0, n).map((z, i) => `  '${z}': ${20000 + (i % 5) * 3000},`).join('\n')}
${broken ? '' : '};\n'}`;
const CART_TEST = `// Kiểm tra giỏ hàng. Đứng TRONG kho 3-tim-loi rồi chạy: node ../kiem-tra-gio-hang.mjs
// Mã thoát: 0 = đúng, 1 = sai, 125 = commit này không chạy được nên không kết luận gì (git bisect sẽ bỏ qua).
import { readFileSync } from 'node:fs';
let m;
try {
  m = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(readFileSync('gio-hang.mjs', 'utf8')));
} catch (e) {
  console.log('BỎ QUA: gio-hang.mjs không nạp được (' + e.message + ')');
  process.exit(125);
}
const got = m.tongTien([{ gia: 100000, soLuong: 10 }]);
if (got !== 950000) { console.log('SAI: mua 10 sản phẩm giá 100.000 phải trả 950.000, đang tính ' + got); process.exit(1); }
console.log('ĐÚNG');
`;
const seal = (salt, h) => createHash('sha256').update(salt + h).digest('hex');
const task3 = {
  dir: '3-tim-loi', t: 'Tìm commit gây lỗi bằng bisect',
  setup(dir, root) {
    const N = 30, bug = randomInt(11, 24), list = [];
    // Vài commit khác cũng sửa hàm tính tiền nhưng vô hại, để không đoán được chỉ bằng cách đọc message
    const quiet = { 4: 'refactor: gọn khai báo biến trong hàm tính tổng', 9: 'refactor: viết lại công thức giảm giá', [bug]: 'refactor: gọn lại điều kiện giảm giá', 25: 'docs: nói rõ quy tắc giảm giá trong chú thích' };
    let zones = 0, v = 0;
    for (let i = 1; i <= N; i++) {
      if (!quiet[i]) zones++; else if (i !== bug) v++;
      list.push({ id: 'c' + i, from: i > 1 ? 'c' + (i - 1) : '', who: i % 3 ? 'an' : 'binh', msg: quiet[i] || `feat(giao-hang): thêm phí giao ${ZONES[zones - 1]}`, files: { 'README.md': '# Giỏ hàng\n', 'gio-hang.mjs': cart(zones, v, i >= bug, i === 7 || i === 27) } });
    }
    const id = build(dir, list, { 'refs/heads/main': 'c' + N, 'refs/tags/v1.0.0': 'c1' });
    checkout(dir, 'main');
    fs.writeFileSync(path.join(root, 'kiem-tra-gio-hang.mjs'), CART_TEST);
    const salt = randomBytes(8).toString('hex');
    return { main: id['c' + N], zones, salt, bug: seal(salt, id['c' + bug]) };
  },
  check(dir, s) {
    const busy = settled(dir), main = rev(dir, 'main'), tag = rev(dir, 'refs/tags/thu-pham');
    const r = probe({ 'g.mjs': read(dir, 'main', ['gio-hang.mjs'])[0] }, `const { tongTien: f, phiGiao } = await load('g.mjs'); return [f([{ gia: 100000, soLuong: 10 }]), f([{ gia: 100000, soLuong: 9 }]), f([{ gia: 50000, soLuong: 4 }, { gia: 50000, soLuong: 8 }]), Object.keys(phiGiao).length];`);
    const kept = isAncestor(dir, s.main, main);
    return [
      T('Tag thu-pham trỏ đúng commit gây lỗi đầu tiên', tag && seal(s.salt, tag) === s.bug, tag ? 'Tag đang trỏ vào commit khác. Nếu nó đứng sau commit gây lỗi thì lỗi đã có từ trước; nếu đứng trước thì lúc đó vẫn đúng. Commit cần tìm: bản thân nó SAI và commit ngay trước nó ĐÚNG. Gắn lại bằng `git tag -f thu-pham <mã>`.' : 'Chưa có tag `thu-pham`. Dùng `git bisect run node ../kiem-tra-gio-hang.mjs`, đọc dòng "is the first bad commit", rồi `git tag thu-pham <mã>`.'),
      T('main tính đúng giảm giá', Array.isArray(r) && r[0] === 950000 && r[1] === 900000 && r[2] === 570000, r.loi ? `gio-hang.mjs trên main bị lỗi: ${r.loi}.` : 'Mua đúng 10 sản phẩm vẫn chưa được giảm 5%. Tìm ra rồi thì sửa bằng `git revert thu-pham`.'),
      T('Không mất commit nào của main', kept && Array.isArray(r) && r[3] === s.zones, kept ? 'Danh sách tỉnh bị thiếu so với ban đầu. Chỉ đảo ngược đúng commit gây lỗi, không quay cả kho về bản cũ.' : 'Lịch sử `main` đã bị viết lại hoặc bị lùi. Các commit sau commit lỗi là việc của người khác, hãy giữ nguyên và dùng `git revert`.'),
      T('Đã thoát bisect, không còn thao tác dở dang', !busy, busy)
    ];
  }
};

/* ================= Việc 4: secret lỡ commit, chưa push ================= */
const task4 = {
  dir: '4-lo-secret', t: 'Gỡ secret khỏi lịch sử trước khi push',
  setup(dir, root) {
    const key = 'khoa-gia-' + randomBytes(12).toString('hex');
    const a = { 'README.md': '# API gửi email\n' }, b = { ...a, 'gui.mjs': 'export const gui = (den) => `Gửi tới ${den}`;\n' };
    const c = { ...b, 'mau.mjs': 'export const chao = (ten) => `Chào ${ten}`;\n' };
    const env = `MAIL_HOST=smtp.example.com\nMAIL_KEY=${key}\n`;
    const d = { ...c, 'cau-hinh.mjs': 'export const mailKey = process.env.MAIL_KEY;\nexport const mailHost = process.env.MAIL_HOST;\n', '.env': env };
    const e = { ...d, 'mau.mjs': c['mau.mjs'] + 'export const tamBiet = (ten) => `Hẹn gặp lại ${ten}`;\n' };
    const f = { ...e, 'README.md': '# API gửi email\n\nCần biến MAIL_KEY và MAIL_HOST.\n' };
    const id = build(dir, [
      { id: 'a', who: 'ban', msg: 'docs: tạo dự án', files: a }, { id: 'b', from: 'a', who: 'ban', msg: 'feat: gửi email', files: b },
      { id: 'c', from: 'b', who: 'ban', msg: 'feat: thêm mẫu chào', files: c }, { id: 'd', from: 'c', who: 'ban', msg: 'feat: đọc cấu hình từ biến môi trường', files: d },
      { id: 'e', from: 'd', who: 'ban', msg: 'feat: thêm mẫu tạm biệt', files: e }, { id: 'f', from: 'e', who: 'ban', msg: 'docs: ghi biến môi trường cần có', files: f }
    ], { 'refs/heads/main': 'b' });
    remote(root, '4-lo-secret', dir);
    git(dir, ['push', '-q', '-u', 'origin', 'main']);
    git(dir, ['update-ref', 'refs/heads/main', id.f]); checkout(dir, 'main');
    return { base: id.b, key, blob: git(dir, ['rev-parse', `${id.d}:.env`]) };
  },
  check(dir, s, root) {
    const bare = path.join(root, 'kho-tu-xa', '4-lo-secret.git'), busy = settled(dir), main = rev(dir, 'main');
    const leak = lines(run(dir, ['log', '--all', '--format=%h %s', '-S' + s.key]).out);
    const tracked = lines(run(dir, ['ls-tree', '-r', '--name-only', 'main']).out);
    const pushedBad = run(bare, ['cat-file', '-e', s.blob]).ok || !!run(bare, ['log', '--all', '--format=%h', '-S' + s.key]).out;
    const subj = lines(run(dir, ['log', '--format=%s', `${s.base}..main`]).out);
    const need = ['feat: thêm mẫu chào', 'feat: đọc cấu hình từ biến môi trường', 'feat: thêm mẫu tạm biệt', 'docs: ghi biến môi trường cần có'];
    const miss = need.filter((x) => !subj.includes(x));
    const [cfg, mau, readme] = read(dir, 'main', ['cau-hinh.mjs', 'mau.mjs', 'README.md']);
    const code = cfg.includes('mailKey') && mau.includes('tamBiet') && readme.includes('MAIL_KEY');
    const envPath = path.join(dir, '.env'), onDisk = fs.existsSync(envPath) && fs.readFileSync(envPath, 'utf8').includes('MAIL_KEY=');
    const ignored = run(dir, ['check-ignore', '-q', '--no-index', '.env']).ok && tracked.includes('.gitignore');
    return [
      T('Không commit nào còn chứa khoá', !leak.length && !tracked.includes('.env'), leak.length ? `Khoá vẫn nằm trong: ${leak.slice(0, 3).join(' ; ')}. Xoá file bằng một commit mới không xoá được commit cũ, ai clone về vẫn đọc được. Phải sửa chính commit đã thêm file: \`git rebase -i origin/main\`, đổi pick thành edit ở commit đó. Nhánh hoặc stash phụ cũng bị tính.` : '`.env` vẫn đang được Git theo dõi.'),
      T('Giữ đủ 4 commit và phần code còn lại', !miss.length && code && isAncestor(dir, s.base, main), miss.length ? `Thiếu commit: ${miss.join(' ; ')}. Chỉ gỡ file .env khỏi commit, phần còn lại của commit và message phải giữ nguyên.` : !code ? 'Nội dung cau-hinh.mjs, mau.mjs hoặc README.md đã mất một phần. Commit bị lỗi có thêm cả cau-hinh.mjs, bỏ nguyên commit là mất file này.' : '`main` không còn nối tiếp từ phần đã có trên remote.'),
      T('.env nằm trong .gitignore và .gitignore đã commit', ignored, 'Không chặn từ bây giờ thì lần `git add .` kế tiếp khoá lại vào kho. Thêm dòng `.env` vào `.gitignore` rồi commit.'),
      T('File .env vẫn còn trên máy để chạy ứng dụng', onDisk, 'Không thấy file .env trong thư mục làm việc. `git rm --cached .env` chỉ gỡ khỏi Git, còn `git rm .env` xoá luôn file. Lấy lại nội dung cũ bằng `git show <mã commit cũ trong reflog>:.env > .env`.'),
      T('Đã push main lên origin, và chưa bao giờ push khoá lên đó', !pushedBad && main && rev(bare, 'main') === main && main !== s.base, pushedBad ? 'Remote đã từng nhận khoá, kể cả khi bạn force push đè lên sau đó. Ngoài đời lúc này phải coi khoá đã lộ và thu hồi ngay. Chạy `node git-gym.mjs reset 4` để làm lại.' : 'Remote chưa có `main` mới. Dọn xong lịch sử rồi thì `git push`.'),
      T('Không còn thao tác dở dang trong kho', !busy, busy)
    ];
  }
};

/* ================= Việc 5: rebase sạch lên main ================= */
const order = (o) => `// Lọc đơn hàng cho trang quản trị\nexport function locDon(ds, dk = {}) {\n  return ds.filter((d) => ${[...(o.xoa ? ['!d.daXoa'] : []), '(!dk.trangThai || d.trangThai === dk.trangThai)', ...(o.ngay ? ['(!dk.tuNgay || d.ngay >= dk.tuNgay)'] : [])].join(' && ')});\n}\n`;
const page = (o) => `// Phân trang, trang đầu tiên là 1\nexport function phanTrang(ds, trang, moiTrang = 20) {\n${o.log ? "  console.log('DEBUG', trang);\n" : ''}  const dau = ${o.fix ? '(trang - 1)' : 'trang'} * moiTrang;\n  return ds.slice(dau, dau + moiTrang);\n}\n`;
const GOOD5 = ['feat(don-hang): phân trang danh sách đơn', 'feat(don-hang): lọc đơn theo ngày'];
const task5 = {
  dir: '5-rebase-sach', t: 'Rebase nhánh lên main và dọn lịch sử',
  setup(dir, root) {
    const a = { 'README.md': '# Quản trị đơn hàng\n', 'don-hang.mjs': order({}) };
    const m1 = { ...a, 'don-hang.mjs': order({ xoa: 1 }) }, m2 = { ...m1, 'README.md': '# Quản trị đơn hàng\n\nĐơn đã xoá không hiện trong danh sách.\n' };
    const f1 = { ...a, 'phan-trang.mjs': page({}) }, f2 = { ...f1, 'don-hang.mjs': order({ ngay: 1 }) };
    const f3 = { ...f2, 'phan-trang.mjs': page({ fix: 1 }) }, f4 = { ...f3, 'phan-trang.mjs': page({ fix: 1, log: 1 }) };
    const id = build(dir, [
      { id: 'a', msg: 'feat: lọc đơn theo trạng thái', files: a },
      { id: 'f1', from: 'a', who: 'ban', msg: GOOD5[0], files: f1 }, { id: 'f2', from: 'f1', who: 'ban', msg: GOOD5[1], files: f2 },
      { id: 'f3', from: 'f2', who: 'ban', msg: 'fixup! ' + GOOD5[0], files: f3 }, { id: 'f4', from: 'f3', who: 'ban', msg: 'wip: in log để dò lỗi', files: f4 },
      { id: 'm1', from: 'a', who: 'binh', msg: 'fix: ẩn đơn đã xoá khỏi danh sách', files: m1 }, { id: 'm2', from: 'm1', who: 'binh', msg: 'docs: ghi quy tắc ẩn đơn', files: m2 }
    ], { 'refs/heads/main': 'm2', 'refs/heads/feature/loc-don': 'f4' });
    remote(root, '5-rebase-sach', dir);
    git(dir, ['push', '-q', '-u', 'origin', 'main', 'feature/loc-don']);
    checkout(dir, 'feature/loc-don');
    return { main: id.m2, old: id.f4 };
  },
  check(dir, s, root) {
    const bare = path.join(root, 'kho-tu-xa', '5-rebase-sach.git'), busy = settled(dir), b = 'refs/heads/feature/loc-don', tip = rev(dir, b);
    const onMain = isAncestor(dir, s.main, tip), subj = lines(run(dir, ['log', '--reverse', '--format=%s', `${s.main}..${b}`]).out);
    const merges = lines(run(dir, ['rev-list', '--merges', `${s.main}..${b}`]).out).length;
    const [don, trang] = read(dir, b, ['don-hang.mjs', 'phan-trang.mjs']), files = { 'd.mjs': don, 'p.mjs': trang };
    const r = probe(files, `const { locDon } = await load('d.mjs'); const ds = [{ id: 1, trangThai: 'moi', ngay: '2026-11-01' }, { id: 2, trangThai: 'moi', ngay: '2026-12-05' }, { id: 3, trangThai: 'moi', ngay: '2026-12-06', daXoa: true }, { id: 4, trangThai: 'xong', ngay: '2026-12-07' }]; const k = (x) => locDon(ds, x).map((d) => d.id).join(); let trang = ''; try { trang = (await load('p.mjs')).phanTrang([1, 2, 3, 4, 5], 1, 2).join(); } catch {} return [k({}), k({ tuNgay: '2026-12-01' }), k({ trangThai: 'moi', tuNgay: '2026-12-01' }), trang];`);
    const p = Array.isArray(r) ? r[3] : '';
    const both = Array.isArray(r) && r[0] === '1,2,4' && r[1] === '2,4' && r[2] === '2';
    return [
      T('Nhánh nằm thẳng trên đầu main, không có merge commit', onMain && !merges, onMain ? 'Trong nhánh có merge commit: bạn đã merge `main` vào thay vì rebase. Quay về bằng reflog rồi dùng `git rebase -i --autosquash main`.' : 'Nhánh vẫn tách ra từ bản `main` cũ. Đứng ở `feature/loc-don` rồi chạy `git rebase -i --autosquash main`.'),
      T('Chỉ còn đúng 2 commit có ý nghĩa', onMain && subj.join('|') === GOOD5.join('|'), `Nhánh đang có ${subj.length} commit chưa nằm trong main: ${subj.join(' ; ') || '(không có)'}. Cần còn lại "${GOOD5.join('" và "')}": commit fixup! gộp vào commit của nó, commit wip bị bỏ (drop).`),
      T('Bộ lọc giữ cả hai ý: ẩn đơn đã xoá và lọc theo ngày', both, r.loi ? `don-hang.mjs bị lỗi: ${r.loi}. Có thể còn sót dấu xung đột.` : 'Kết quả lọc sai. Khi rebase, phần HEAD là của `main` (ẩn đơn đã xoá), phần dưới là commit của bạn (lọc theo ngày). Cần giữ cả hai điều kiện.'),
      T('Phân trang đã sửa lỗi và không còn dòng DEBUG', p === '1,2' && !/DEBUG/.test(trang), r.loi ? 'Chưa chấm được vì don-hang.mjs đang lỗi.' : p !== '1,2' ? 'Trang 1 phải là các phần tử đầu tiên. Có vẻ commit fixup! đã bị bỏ mất thay vì được gộp vào.' : 'Vẫn còn console.log của commit wip. Commit đó phải bị bỏ khi rebase.'),
      T('main không bị thay đổi', rev(dir, 'main') === s.main && rev(bare, 'main') === s.main, 'Nhánh `main` ở máy bạn hoặc trên remote đã khác ban đầu. Việc này chỉ được viết lại nhánh của riêng bạn.'),
      T('Remote đã có bản mới của nhánh', tip !== s.old && rev(bare, b) === tip, 'Remote vẫn giữ lịch sử cũ của nhánh. Đẩy lại bằng `git push --force-with-lease --force-if-includes`.'),
      T('Không còn thao tác dở dang trong kho', !busy, busy)
    ];
  }
};
const TASKS = [task1, task2, task3, task4, task5];

const GUIDE = `# Phòng tập Git

Mỗi thư mục là một kho Git thật đang gặp sự cố. Vào từng thư mục, xử lý, rồi quay ra chạy \`node git-gym.mjs check\`.
Làm hỏng thì dựng lại riêng việc đó: \`node git-gym.mjs reset 3\`. Trước khi gõ lệnh nào, hãy xem: \`git status\` và \`git log --oneline --graph --all\`.

## 1-xung-dot
Gộp nhánh \`feature/retry\` vào \`main\`. Hai nhánh cùng sửa \`cau-hinh.mjs\`. Bản gộp phải giữ ý của cả hai bên: timeout 8000, thử lại 3 lần, và đủ mọi phương thức thanh toán mà hai bên thêm vào. Sau khi gộp, hàm \`hoaDon\` trong \`hoa-don.mjs\` phải chạy được: hoaDon(1000000) trả về 1020000.

## 2-cuu-commit
Hôm qua bạn viết xong phần báo cáo CSV bằng 3 commit, commit cuối là "feat(bao-cao): thêm tổng doanh thu". Sau đó bạn lỡ chạy \`git reset --hard HEAD~3\`, rồi làm tiếp việc khác trên \`main\`. Đưa đủ 3 commit gốc trở lại trên một nhánh tên \`cuu-ho\`, và giữ nguyên những gì đang có trên \`main\`.

## 3-tim-loi
Khách mua đúng 10 sản phẩm không còn được giảm 5%. Bản \`v1.0.0\` vẫn đúng, \`main\` thì sai, ở giữa có 29 commit, trong đó có commit không chạy nổi. Dùng \`git bisect\` với file kiểm tra có sẵn ở thư mục ngoài (\`node ../kiem-tra-gio-hang.mjs\`) để tìm commit đầu tiên gây lỗi. Gắn tag \`thu-pham\` vào commit đó, rồi sửa \`main\` bằng cách đảo ngược đúng commit ấy.

## 4-lo-secret
Bạn có 4 commit chưa push. Một trong số đó lỡ chứa file \`.env\` có khoá thật. Gỡ \`.env\` khỏi lịch sử, giữ nguyên 4 commit cùng phần code còn lại, giữ file \`.env\` trên máy, chặn nó bằng \`.gitignore\` đã commit, rồi mới push \`main\` lên origin. Đừng push trước khi dọn.

## 5-rebase-sach
Nhánh \`feature/loc-don\` của riêng bạn đã lỗi thời so với \`main\` và có commit rác. Rebase lên \`main\`, giải xung đột sao cho giữ ý của cả hai bên, gộp commit \`fixup!\` vào commit của nó, bỏ hẳn commit \`wip\`. Kết quả còn đúng 2 commit \`feat\` nằm thẳng trên \`main\`. Đẩy lại nhánh lên origin.
`;

/* ---------- Lệnh ---------- */
const say = (s = '') => console.log(s);
const stop = (s) => { console.error(s); process.exit(2); };
function needGit() {
  const r = spawnSync('git', ['--version'], { encoding: 'utf8', windowsHide: true });
  const m = /(\d+)\.(\d+)/.exec(r.stdout || '');
  if (r.error || !m) stop('Chưa tìm thấy lệnh git. Cài Git (Ubuntu: sudo apt install -y git, Windows: https://git-scm.com), mở terminal mới rồi chạy lại.');
  if (+m[1] < 2 || (+m[1] === 2 && +m[2] < 30)) stop(`Git trên máy là bản ${m[0]}, cần từ 2.30 trở lên. Cập nhật Git rồi chạy lại.`);
}
function findRoot() {
  for (let d = process.cwd(); ; d = path.dirname(d)) {
    for (const c of [d, path.join(d, DIR)]) if (fs.existsSync(path.join(c, STATE))) return c;
    if (path.dirname(d) === d) return null;
  }
}
const readState = (root) => { try { return JSON.parse(fs.readFileSync(path.join(root, STATE), 'utf8')); } catch { return stop(`Không đọc được ${path.join(root, STATE)}. Xoá thư mục ${root} rồi chạy setup lại.`); } };
const saveState = (root, s) => fs.writeFileSync(path.join(root, STATE), JSON.stringify(s, null, 1));
const wipe = (p) => fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
function make(root, i, state) { const t = TASKS[i]; state.tasks[i] = t.setup(path.join(root, t.dir), root); saveState(root, state); }

function setup() {
  const old = findRoot();
  if (old) stop(`Đã có phòng tập ở ${old}. Muốn làm lại một việc: node git-gym.mjs reset <số>. Muốn làm lại tất cả: tự xoá thư mục đó rồi chạy setup.`);
  const root = path.resolve(DIR);
  if (fs.existsSync(root)) stop(`Thư mục ${root} đã tồn tại và không phải do script này tạo. Đứng ở thư mục khác rồi chạy lại.`);
  fs.mkdirSync(root);
  const state = { kit: KIT, tasks: [] };
  saveState(root, state);
  fs.writeFileSync(path.join(root, 'DE-BAI.md'), GUIDE);
  TASKS.forEach((t, i) => { make(root, i, state); say(`  đã dựng ${t.dir}: ${t.t}`); });
  say(`\nXong. Mở ${path.join(root, 'DE-BAI.md')} để đọc đề, làm từng việc, rồi chạy: node git-gym.mjs check`);
}
function pick(arg) { const n = Number(arg); if (!Number.isInteger(n) || n < 1 || n > TASKS.length) stop(`Số việc phải từ 1 đến ${TASKS.length}.`); return n - 1; }
function reset(arg) {
  const root = findRoot(); if (!root) stop('Chưa có phòng tập. Chạy: node git-gym.mjs setup');
  const i = pick(arg), t = TASKS[i], state = readState(root);
  if (process.cwd().startsWith(path.join(root, t.dir))) stop(`Bạn đang đứng trong ${t.dir}. Chạy \`cd ..\` rồi thử lại.`);
  wipe(path.join(root, t.dir)); wipe(path.join(root, 'kho-tu-xa', t.dir + '.git'));
  make(root, i, state); say(`Đã dựng lại ${t.dir}.`);
}
function check(arg) {
  const root = findRoot(); if (!root) stop('Chưa có phòng tập ở đây. Chạy: node git-gym.mjs setup');
  const state = readState(root), list = arg == null ? TASKS.map((_, i) => i) : [pick(arg)];
  let good = 0;
  for (const i of list) {
    const t = TASKS[i], dir = path.join(root, t.dir);
    let rs;
    if (!state.tasks[i] || !fs.existsSync(path.join(dir, '.git'))) rs = [T('Kho còn nguyên', false, `Không thấy kho ${t.dir}. Chạy node git-gym.mjs reset ${i + 1}.`)];
    else try { rs = t.check(dir, state.tasks[i], root); } catch (e) { rs = [T('Đọc được kho', false, e.message)]; }
    const ok = rs.every((r) => r.ok); if (ok) good++;
    say(`\nViệc ${i + 1}. ${t.t} (${t.dir})`);
    for (const r of rs) { say(`  ${r.ok ? '✓' : '✗'} ${r.n}`); if (!r.ok) say(`      ${r.why}`); }
  }
  if (arg != null) { say(good ? '\nViệc này đã đạt. Chấm cả 5 việc bằng: node git-gym.mjs check' : ''); process.exitCode = good ? 0 : 1; return; }
  if (good === TASKS.length) say(`\nĐạt cả ${good} việc. Mã hoàn thành: ${doneCode(KIT)}`);
  else { say(`\nĐạt ${good}/${TASKS.length} việc. Sửa các dòng ✗ rồi chạy lại.`); process.exitCode = 1; }
}
const [cmd, arg] = process.argv.slice(2);
if (cmd === 'setup') { needGit(); setup(); }
else if (cmd === 'check') { needGit(); check(arg); }
else if (cmd === 'reset') { needGit(); reset(arg); }
else {
  say(`Phòng tập Git: 5 kho Git đang gặp sự cố, bạn xử lý, script chấm.

  node git-gym.mjs setup        tạo thư mục ${DIR}/ tại chỗ bạn đang đứng
  node git-gym.mjs check        chấm cả 5 việc, đạt hết thì in mã hoàn thành
  node git-gym.mjs check 3      chỉ chấm việc 3
  node git-gym.mjs reset 3      dựng lại việc 3 từ đầu (mất phần bạn đã làm ở việc đó)`);
  if (cmd) process.exitCode = 2;
}
