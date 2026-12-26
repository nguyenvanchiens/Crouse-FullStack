#!/usr/bin/env node
// Phòng tập cấy lỗi (MUTANTS): bộ test của bạn có bắt được lỗi thật không? Cần Node 24 trở lên, không cần cài gói nào.
// Cách dùng:  node mutation-gym.mjs setup    tạo thư mục mutation-gym/ gồm đặc tả, code tính tiền đơn hàng và một file test mẫu
//             node mutation-gym.mjs check    chạy test của bạn trên bản đúng, rồi trên 15 bản bị cấy lỗi
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const KIT = 'MUTANTS', DIR = 'mutation-gym', SRC = 'src/don-hang.mjs';
function doneCode(kit) { const r = Math.random().toString(36).slice(2, 6).padEnd(4, '0'); let h = 2166136261; for (const c of `${kit}|${r}|devpath`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return `${kit}-${r}-${h.toString(36)}`.toUpperCase(); }

/* ---------- Tài liệu và code phát cho người học ---------- */
const README = `# Tính tiền đơn hàng

Module \`src/don-hang.mjs\` đang chạy đúng. Việc của bạn: viết test trong thư mục \`test/\` sao cho
nếu ai đó sửa hỏng module này thì ít nhất một test chuyển đỏ. Không cần và không nên sửa \`src/\`.

Chạy test:            node --test          (đứng trong thư mục này)
Chấm bằng bản cấy lỗi: node ../mutation-gym.mjs check

## Đặc tả

Mọi số tiền là số nguyên, đơn vị đồng. Khi có lỗi nghiệp vụ, hàm ném \`LoiDonHang\` với mã lỗi ở thuộc tính \`ma\`.

### tinhDonHang({ items, kho, vung, coupon, now })
- \`items\`: mảng \`{ sku, gia, soLuong }\`. \`kho\`: object \`{ sku: số còn lại }\`; sku không có trong \`kho\` coi như còn 0.
- \`vung\`: \`noi-thanh\`, \`ngoai-thanh\` hoặc \`tinh\`. \`coupon\` có thể bỏ trống. \`now\` là \`Date\`, thời điểm đặt hàng.
- Trả về \`{ tamTinh, giamGia, thue, phiShip, tong }\`.

Các quy tắc, theo thứ tự áp dụng:
1. Giỏ rỗng: lỗi \`GIO_RONG\`. Số lượng của mỗi dòng phải là số nguyên từ 1 trở lên, sai thì lỗi \`SO_LUONG_SAI\`.
2. Kho phải đủ hàng, mua đúng bằng số còn lại vẫn được. Một sku xuất hiện ở nhiều dòng thì tính tổng số lượng
   của các dòng đó. Không đủ thì lỗi \`HET_HANG\`.
3. \`tamTinh\` là tổng \`gia × soLuong\`.
4. Coupon \`{ loai, giaTri, toiThieu, toiDa, hetHan }\`:
   - \`hetHan\` (Date) là thời điểm cuối cùng còn dùng được. Sau thời điểm đó: lỗi \`COUPON_HET_HAN\`.
   - Đơn có \`tamTinh\` nhỏ hơn \`toiThieu\`: lỗi \`COUPON_CHUA_DU\`. Đúng bằng thì được dùng.
   - \`loai: 'phan-tram'\`: giảm \`giaTri\` phần trăm của \`tamTinh\`, làm tròn xuống tới đồng, không quá \`toiDa\` (nếu có \`toiDa\`).
   - \`loai: 'so-tien'\`: giảm \`giaTri\` đồng, nhưng không bao giờ nhiều hơn \`tamTinh\`.
5. Thuế là 8% của số tiền sau khi giảm, làm tròn tới đồng gần nhất. Phí ship không chịu thuế.
6. Phí ship: miễn phí khi số tiền sau khi giảm, chưa cộng thuế, từ 500.000 trở lên. Còn lại: nội thành 20.000, ngoại thành 35.000, tỉnh 60.000.
7. \`tong\` = tiền sau giảm + thuế + phí ship.

### truKho(items, kho)
Trả về object kho mới đã trừ số lượng của mọi dòng. Không sửa object \`kho\` truyền vào.
`;

const CODE = `// Tính tiền đơn hàng. Quy tắc đầy đủ nằm trong README.md
export const THUE_PHAN_TRAM = 8;
export const NGUONG_MIEN_SHIP = 500_000;
export const PHI_SHIP = { 'noi-thanh': 20_000, 'ngoai-thanh': 35_000, tinh: 60_000 };

export class LoiDonHang extends Error {
  constructor(ma, thongBao) {
    super(thongBao);
    this.name = 'LoiDonHang';
    this.ma = ma;
  }
}

function kiemTraGio(items) {
  if (items.length === 0) {
    throw new LoiDonHang('GIO_RONG', 'Giỏ hàng đang trống');
  }
  for (const it of items) {
    if (!Number.isInteger(it.soLuong) || it.soLuong < 1) {
      throw new LoiDonHang('SO_LUONG_SAI', \`Số lượng của \${it.sku} không hợp lệ\`);
    }
  }
}

function tongTheoSku(items) {
  const can = new Map();
  for (const it of items) {
    can.set(it.sku, (can.get(it.sku) ?? 0) + it.soLuong);
  }
  return can;
}

function kiemTraKho(items, kho) {
  for (const [sku, can] of tongTheoSku(items)) {
    const con = kho[sku] ?? 0;
    if (can > con) {
      throw new LoiDonHang('HET_HANG', \`\${sku} cần \${can}, kho còn \${con}\`);
    }
  }
}

function tinhGiamGia(tamTinh, coupon, now) {
  if (!coupon) return 0;
  if (now.getTime() > coupon.hetHan.getTime()) {
    throw new LoiDonHang('COUPON_HET_HAN', 'Mã giảm giá đã hết hạn');
  }
  if (tamTinh < coupon.toiThieu) {
    throw new LoiDonHang('COUPON_CHUA_DU', 'Đơn chưa đủ giá trị để dùng mã');
  }
  if (coupon.loai === 'phan-tram') {
    const giam = Math.floor((tamTinh * coupon.giaTri) / 100);
    return Math.min(giam, coupon.toiDa ?? Infinity);
  }
  return Math.min(coupon.giaTri, tamTinh);
}

function tinhPhiShip(sauGiam, vung) {
  if (sauGiam >= NGUONG_MIEN_SHIP) return 0;
  return PHI_SHIP[vung];
}

export function tinhDonHang({ items, kho, vung, coupon, now }) {
  kiemTraGio(items);
  kiemTraKho(items, kho);

  const tamTinh = items.reduce((tong, it) => tong + it.gia * it.soLuong, 0);
  const giamGia = tinhGiamGia(tamTinh, coupon, now);
  const sauGiam = tamTinh - giamGia;

  const thue = Math.round((sauGiam * THUE_PHAN_TRAM) / 100);
  const phiShip = tinhPhiShip(sauGiam, vung);

  return { tamTinh, giamGia, thue, phiShip, tong: sauGiam + thue + phiShip };
}

export function truKho(items, kho) {
  const moi = { ...kho };
  for (const it of items) {
    moi[it.sku] -= it.soLuong;
  }
  return moi;
}
`;

const TEST = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tinhDonHang } from '../src/don-hang.mjs';

// Test mẫu: chạy được, tăng coverage, nhưng gần như không bắt được lỗi nào. Thay bằng test của bạn.
test('tính tiền đơn hàng', () => {
  const kq = tinhDonHang({
    items: [{ sku: 'AO-01', gia: 100_000, soLuong: 1 }],
    kho: { 'AO-01': 10 },
    vung: 'noi-thanh',
    now: new Date('2026-03-01T03:00:00Z'),
  });
  assert.ok(kq.tong > 0);
});
`;

/* ---------- Bản đúng viết theo cách khác: test hành vi vẫn phải xanh, test soi chi tiết cài đặt thì đỏ ---------- */
const VIET_LAI = `export const THUE_PHAN_TRAM = 8;
export const NGUONG_MIEN_SHIP = 500_000;
export const PHI_SHIP = { 'noi-thanh': 20_000, 'ngoai-thanh': 35_000, tinh: 60_000 };
export class LoiDonHang extends Error {
  constructor(ma, tb) { super(tb); this.name = 'LoiDonHang'; this.ma = ma; }
}
const nem = (ma) => { throw new LoiDonHang(ma, 'Không đặt được đơn: ' + ma); };
export function tinhDonHang(don) {
  const { items, kho, coupon } = don;
  if (!items.length) nem('GIO_RONG');
  if (items.some((i) => !(Number.isInteger(i.soLuong) && i.soLuong > 0))) nem('SO_LUONG_SAI');
  if (items.some((i) => items.filter((j) => j.sku === i.sku).reduce((s, j) => s + j.soLuong, 0) > (kho[i.sku] || 0))) nem('HET_HANG');
  let tamTinh = 0;
  for (const i of items) tamTinh += i.gia * i.soLuong;
  let giamGia = 0;
  if (coupon) {
    if (+coupon.hetHan < +don.now) nem('COUPON_HET_HAN');
    if (!(tamTinh >= coupon.toiThieu)) nem('COUPON_CHUA_DU');
    giamGia = coupon.loai === 'phan-tram' ? Math.trunc(tamTinh * coupon.giaTri / 100) : coupon.giaTri;
    const tran = coupon.loai === 'phan-tram' ? coupon.toiDa ?? tamTinh : tamTinh;
    if (giamGia > tran) giamGia = tran;
  }
  const con = tamTinh - giamGia;
  const phiShip = con < NGUONG_MIEN_SHIP ? PHI_SHIP[don.vung] : 0;
  const thue = Math.floor((con * 8 + 50) / 100);
  return { tong: con + phiShip + thue, phiShip, thue, giamGia, tamTinh };
}
export function truKho(items, kho) {
  return Object.fromEntries(Object.entries(kho).map(([sku, con]) => [sku, con - items.filter((i) => i.sku === sku).reduce((s, i) => s + i.soLuong, 0)]));
}
`;

/* ---------- Các bản cấy lỗi: [đoạn gốc, đoạn thay], triệu chứng khi lọt, quy tắc cần đọc lại ---------- */
const MUTANTS = [
  { sua: ['if (sauGiam >= NGUONG_MIEN_SHIP)', 'if (sauGiam > NGUONG_MIEN_SHIP)'], lot: 'Khách có đơn đúng 500.000 đồng khiếu nại vì vẫn bị thu phí ship', xem: 'quy tắc 6, giá trị nằm ngay trên ngưỡng' },
  { sua: ['= tinhPhiShip(sauGiam, vung)', '= tinhPhiShip(tamTinh, vung)'], lot: 'Đơn dùng mã giảm giá tụt xuống dưới ngưỡng mà vẫn được miễn ship, công ty chịu phí', xem: 'quy tắc 6, ngưỡng tính trên số tiền nào' },
  { sua: ['tinh: 60_000', 'tinh: 35_000'], lot: 'Đơn gửi đi tỉnh chỉ thu phí như ngoại thành', xem: 'quy tắc 6, đủ các vùng chưa' },
  { sua: ['Math.round((sauGiam * THUE', 'Math.round((tamTinh * THUE'], lot: 'Khách dùng mã giảm giá vẫn bị tính thuế trên giá chưa giảm', xem: 'quy tắc 5, thuế tính trên số tiền nào' },
  { sua: ['Math.round((sauGiam', 'Math.floor((sauGiam'], lot: 'Kế toán báo thuế lệch 1 đồng ở một số đơn so với hoá đơn', xem: 'quy tắc 5, cách làm tròn' },
  { sua: ['return Math.min(giam, coupon.toiDa ?? Infinity);', 'return giam;'], lot: 'Mã "giảm 10%, tối đa 50.000" trừ tới vài trăm nghìn ở đơn lớn', xem: 'quy tắc 4, mức giảm tối đa' },
  { sua: ['return Math.min(coupon.giaTri, tamTinh);', 'return coupon.giaTri;'], lot: 'Đơn nhỏ dùng mã trừ tiền mặt ra tổng tiền âm', xem: 'quy tắc 4, mã giảm số tiền lớn hơn đơn' },
  { sua: ['if (tamTinh < coupon.toiThieu)', 'if (tamTinh <= coupon.toiThieu)'], lot: 'Đơn vừa đúng mức tối thiểu của mã giảm giá bị từ chối', xem: 'quy tắc 4, giá trị nằm ngay trên mức tối thiểu' },
  { sua: ['now.getTime() > coupon.hetHan.getTime()', 'now.getTime() >= coupon.hetHan.getTime()'], lot: 'Khách đặt đúng thời điểm cuối cùng của mã thì bị báo hết hạn', xem: 'quy tắc 4, thời điểm cuối cùng còn dùng được' },
  { sua: ['for (const [sku, can] of tongTheoSku(items))', 'for (const { sku, soLuong: can } of items)'], lot: 'Khách thêm cùng một món thành hai dòng và mua được nhiều hơn số còn trong kho', xem: 'quy tắc 2, một sku nằm ở nhiều dòng' },
  { sua: ['if (can > con)', 'if (can >= con)'], lot: 'Món còn đúng 1 cái trong kho nhưng không ai mua được', xem: 'quy tắc 2, mua hết số còn lại' },
  { sua: ['it.soLuong < 1', 'it.soLuong < 0'], lot: 'Có đơn hàng với số lượng 0 lọt vào hệ thống', xem: 'quy tắc 1, số lượng nhỏ nhất hợp lệ' },
  { sua: ["throw new LoiDonHang('GIO_RONG', 'Giỏ hàng đang trống');", "return;"], lot: 'Giỏ trống vẫn tạo được đơn và chỉ thu phí ship', xem: 'quy tắc 1, giỏ không có dòng nào' },
  { sua: ['const moi = { ...kho };', 'const moi = kho;'], lot: 'Đơn bị huỷ giữa chừng nhưng số tồn kho gốc đã bị trừ mất', xem: 'truKho, object truyền vào phải giữ nguyên' },
  { sua: ['moi[it.sku] -= it.soLuong;', 'moi[it.sku] -= 1;'], lot: 'Bán 3 cái nhưng kho chỉ giảm 1, sau vài ngày số tồn sai hẳn', xem: 'truKho, số lượng của từng dòng' }
];
const cay = (m) => { let s = CODE; for (let i = 0; i < m.sua.length; i += 2) { if (s.split(m.sua[i]).length !== 2) throw new Error('Kit hỏng: không cấy được ' + m.sua[i]); s = s.replace(m.sua[i], () => m.sua[i + 1]); } return s; };

/* ---------- Chạy test trong một bản sao tạm ---------- */
const con = new Set();
let tam = '';
const don = () => { for (const p of con) { try { p.kill('SIGKILL'); } catch { /* đã thoát */ } } if (tam) { try { fs.rmSync(tam, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* Windows có thể còn giữ file, hệ điều hành sẽ dọn thư mục tạm */ } } };
process.on('SIGINT', () => { don(); process.exit(130); });

const env = (them) => { const e = { ...process.env, ...them, FORCE_COLOR: '0' }; delete e.NODE_TEST_CONTEXT; delete e.NODE_OPTIONS; return e; };
let stt = 0;
function chay(lam, code, them = {}, ms = 12_000) {
  const dir = path.join(tam, 'ban-' + ++stt);
  fs.cpSync(lam, dir, { recursive: true, filter: (f) => !/[\\/](node_modules|\.git)([\\/]|$)/.test(f.slice(lam.length)) });
  fs.mkdirSync(path.dirname(path.join(dir, SRC)), { recursive: true });
  fs.writeFileSync(path.join(dir, SRC), code);
  return new Promise((xong) => {
    const p = spawn(process.execPath, ['--test', '--test-isolation=none', '--test-reporter=tap'], { cwd: dir, env: env(them), windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    con.add(p);
    let out = '', treo = false;
    const t = setTimeout(() => { treo = true; p.kill('SIGKILL'); }, ms);
    for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { if (out.length < 400_000) out += d; });
    p.on('close', (ma) => {
      clearTimeout(t); con.delete(p);
      // Node coi một file không có test nào là một test xanh mang tên file, nên chỉ đếm test thật, không tính test bị skip
      const that = [...out.matchAll(/^\s*ok \d+ - (.*)$/gm)].filter((x) => !/\.[cm]?[jt]s$|# (SKIP|TODO)/i.test(x[1])).length;
      xong({ xanh: ma === 0 && !treo, treo, qua: that, do: [...out.matchAll(/^\s*not ok \d+ - (.*)$/gm)].map((x) => x[1]), loi: /^\s*error: (?:\|-\s*\n\s*)?(.*)$/m.exec(out)?.[1]?.replace(/^['"]|['"]$/g, ''), out });
    });
  });
}
async function songSong(viec, n) { const kq = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < viec.length) { const k = i++; kq[k] = await viec[k](); } })); return kq; }

/* ---------- Lệnh ---------- */
function setup() {
  const goc = path.resolve(DIR);
  if (fs.existsSync(goc)) { console.log(`Thư mục ${goc} đã có. Kit không ghi đè bài đang làm; đổi tên hoặc xoá thư mục đó rồi chạy lại nếu muốn làm từ đầu.`); return 1; }
  const ghi = { 'README.md': README, [SRC]: CODE, 'test/don-hang.test.mjs': TEST, 'package.json': JSON.stringify({ name: 'mutation-gym', private: true, type: 'module', scripts: { test: 'node --test' } }, null, 2) + '\n' };
  for (const [f, s] of Object.entries(ghi)) { const p = path.join(goc, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); }
  console.log(`Đã tạo ${goc}

  1. Đọc README.md: đặc tả tính tiền, kho, mã giảm giá.
  2. Viết test trong test/don-hang.test.mjs. Chạy thử: cd ${DIR}  rồi  node --test
  3. Về lại thư mục này, chấm bằng: node mutation-gym.mjs check`);
  return 0;
}

async function check() {
  // Chạy được cả khi đứng ở thư mục cha lẫn khi đứng trong thư mục bài
  const lam = [path.resolve(DIR), path.resolve('.')].find((d) => fs.existsSync(path.join(d, 'test')) && fs.existsSync(path.join(d, SRC)));
  if (!lam) { console.log('Chưa thấy thư mục bài. Chạy trước: node mutation-gym.mjs setup'); return 1; }
  tam = fs.mkdtempSync(path.join(os.tmpdir(), 'mutants-'));
  if (fs.readFileSync(path.join(lam, SRC), 'utf8').replace(/\r\n/g, '\n') !== CODE) console.log('Lưu ý: src/don-hang.mjs đã bị sửa. Kit luôn chấm bằng bản gốc của nó, không dùng bản của bạn.\n');

  let truot = 0;
  const dong = (ok, ten, ...ghiChu) => { if (!ok) truot++; console.log(`${ok ? '✓' : '✗'} ${ten}`); if (!ok) for (const g of ghiChu) if (g) console.log(`    ${g}`); };
  console.log('Bản đúng: mọi test phải xanh\n');
  const [goc, muiGio, khac] = await songSong([() => chay(lam, CODE, { TZ: 'Asia/Ho_Chi_Minh' }), () => chay(lam, CODE, { TZ: 'America/Los_Angeles' }), () => chay(lam, VIET_LAI)], 3);
  const nhan = (r) => (r.treo ? 'Test không tự kết thúc sau 12 giây: còn Promise, timer hoặc kết nối đang mở.' : `Test đỏ: ${r.do.slice(0, 3).join(' ; ') || 'không chạy được file test'}${r.loi ? `. Thông báo đầu tiên: ${r.loi.slice(0, 160)}` : ''}`);
  dong(goc.xanh, 'Test xanh trên bản đúng', nhan(goc), 'Đối chiếu con số mong đợi trong test với README: bản gốc chạy đúng đặc tả, nên phần sai nằm ở test.');
  if (!goc.xanh) { console.log('\nChưa chạy các bản cấy lỗi: test đỏ sẵn trên bản đúng thì "bắt" được mọi thứ một cách vô nghĩa.'); return 1; }
  dong(goc.qua > 0, 'Có ít nhất một test thật sự chạy', 'Node không tìm thấy test nào. Đặt file trong test/ và đặt tên dạng don-hang.test.mjs.');
  if (!goc.qua) return 1;
  dong(muiGio.xanh, 'Đổi múi giờ của máy, test vẫn xanh', nhan(muiGio), 'Kết quả đang phụ thuộc múi giờ, nên máy bạn xanh mà CI (thường là UTC) đỏ. Viết thời điểm có múi giờ rõ ràng, ví dụ 2026-03-01T10:00:00+07:00.');
  dong(khac.xanh, 'Viết lại bên trong mà giữ đúng đặc tả, test vẫn xanh', nhan(khac), 'Test đang soi chi tiết cài đặt, ví dụ nguyên văn thông báo lỗi. Hãy kiểm tra thứ README hứa: con số và thuộc tính ma của lỗi.');

  console.log(`\nBản cấy lỗi: mỗi bản hỏng đúng một chỗ, phải có ít nhất một test đỏ (${MUTANTS.length} bản)\n`);
  const soLuong = Math.max(2, Math.min(4, Math.floor(os.availableParallelism() / 2)));
  const kq = await songSong(MUTANTS.map((m) => () => chay(lam, cay(m))), soLuong);
  const lot = MUTANTS.filter((_, i) => kq[i].xanh);
  console.log(`Bắt được ${MUTANTS.length - lot.length}/${MUTANTS.length} bản (${goc.qua} test xanh trên bản đúng)`);
  for (const m of lot) { truot++; console.log(`✗ Lọt: ${m.lot}\n    Mọi test vẫn xanh. Xem lại ${m.xem}.`); }

  if (truot) { console.log(`\nCòn ${truot} việc. Với mỗi bản lọt, tự hỏi: đầu vào nào làm bản đúng và bản hỏng cho kết quả khác nhau? Đó là test còn thiếu.`); return 1; }
  console.log(`✓ Không bản hỏng nào lọt\n\nMã hoàn thành: ${doneCode(KIT)}`);
  return 0;
}

const lenh = process.argv[2];
if (+process.versions.node.split('.')[0] < 24) { console.log(`Cần Node 24 trở lên, máy đang có ${process.version}.`); process.exit(1); }
if (lenh === 'setup') process.exitCode = setup();
else if (lenh === 'check') { try { process.exitCode = await check(); } finally { don(); } } else {
  console.log(`Phòng tập cấy lỗi: viết test cho module tính tiền đơn hàng, rồi xem test có bắt được 15 bản hỏng không.

  node mutation-gym.mjs setup   tạo thư mục ${DIR}/ (đặc tả, code đúng, file test mẫu)
  node mutation-gym.mjs check   chấm, khoảng 10 giây

Qua hết thì kit in mã hoàn thành để ghi vào trang tiến độ.`);
  process.exitCode = lenh ? 1 : 0;
}
