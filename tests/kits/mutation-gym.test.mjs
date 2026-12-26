// Kiểm tra kit MUTANTS: node tests/kits/mutation-gym.test.mjs
// Bộ test tốt thì qua và được mã; thiếu ca nào thì đúng bản cấy lỗi đó lọt; test đỏ sẵn, soi chi tiết hay phụ thuộc múi giờ đều bị chỉ ra.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/kits/mutation-gym.mjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mutants-test-'));
const file = path.join(root, 'mutation-gym/test/don-hang.test.mjs');
let hong = 0;
const run = (...a) => { const r = spawnSync(process.execPath, [KIT, ...a], { cwd: root, encoding: 'utf8' }); return { ma: r.status, ra: r.stdout + r.stderr }; };
const can = (dk, ten, ra) => { console.log(`${dk ? '✓' : '✗'} ${ten}`); if (!dk) { hong++; if (ra) console.log(ra); } };
const lot = (ra) => [...ra.matchAll(/^✗ Lọt: (.*)$/gm)].map((m) => m[1]);

const DAU = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tinhDonHang, truKho } from '../src/don-hang.mjs';
const now = new Date('2026-03-01T10:00:00+07:00');
const dat = (them) => tinhDonHang({ items: [{ sku: 'A', gia: 100_000, soLuong: 1 }], kho: { A: 10, B: 10 }, vung: 'noi-thanh', now, ...them });
const gia = (g, n = 1) => [{ sku: 'A', gia: g, soLuong: n }];
const pt = (t) => ({ loai: 'phan-tram', giaTri: 10, toiThieu: 0, hetHan: new Date('2026-12-31T00:00:00Z'), ...t });
const tien = (t) => pt({ loai: 'so-tien', giaTri: 50_000, ...t });
`;
// Mỗi ca bắt đúng một bản hỏng: [một đoạn trong triệu chứng khi lọt, thân test]
const CA = [
  ['đơn đúng 500.000', `assert.equal(dat({ items: gia(500_000) }).phiShip, 0); assert.equal(dat({ items: gia(499_999) }).phiShip, 20_000);`],
  ['tụt xuống dưới ngưỡng', `assert.equal(dat({ items: gia(520_000), coupon: tien() }).phiShip, 20_000);`],
  ['gửi đi tỉnh', `assert.equal(dat({ vung: 'tinh' }).phiShip, 60_000);`],
  ['tính thuế trên giá chưa giảm', `assert.equal(dat({ items: gia(200_000), coupon: tien() }).thue, 12_000);`],
  ['thuế lệch 1 đồng', `assert.equal(dat({ items: gia(99_999) }).thue, 8_000);`],
  ['tối đa 50.000', `assert.equal(dat({ items: gia(2_000_000), coupon: pt({ toiDa: 50_000 }) }).giamGia, 50_000);`],
  ['tổng tiền âm', `assert.equal(dat({ items: gia(30_000), coupon: tien() }).giamGia, 30_000);`],
  ['đúng mức tối thiểu', `assert.equal(dat({ coupon: pt({ toiThieu: 100_000 }) }).giamGia, 10_000);`],
  ['thời điểm cuối cùng của mã', `assert.equal(dat({ coupon: pt({ hetHan: now }) }).giamGia, 10_000); assert.throws(() => dat({ coupon: pt({ hetHan: new Date(now - 1) }) }), { ma: 'COUPON_HET_HAN' });`],
  ['thành hai dòng', `assert.throws(() => dat({ items: [...gia(1000, 6), ...gia(1000, 6)] }), { ma: 'HET_HANG' });`],
  ['còn đúng 1 cái', `assert.equal(dat({ kho: { A: 1 } }).tamTinh, 100_000);`],
  ['số lượng 0', `assert.throws(() => dat({ items: gia(1000, 0) }), { ma: 'SO_LUONG_SAI' });`],
  ['Giỏ trống', `assert.throws(() => dat({ items: [] }), { ma: 'GIO_RONG' });`],
  ['tồn kho gốc đã bị trừ', `const kho = { A: 5, B: 2 }; truKho(gia(1, 1), kho); assert.deepEqual(kho, { A: 5, B: 2 });`],
  ['kho chỉ giảm 1', `assert.deepEqual(truKho(gia(1, 3), { A: 5, B: 2 }), { A: 2, B: 2 });`]
];
const viet = (ca, them = '') => fs.writeFileSync(file, DAU + ca.map(([t, b]) => `test(${JSON.stringify(t)}, () => { ${b} });\n`).join('') + them);

try {
  can(run().ma === 0 && /setup/.test(run().ra), 'Không tham số thì in hướng dẫn');
  can(run('check').ma === 1, 'check khi chưa setup thì báo, không vỡ');
  can(run('setup').ma === 0 && fs.existsSync(file), 'setup tạo thư mục bài');
  can(run('setup').ma === 1, 'setup lần hai không ghi đè bài đang làm');

  let r = run('check');
  can(r.ma === 1 && lot(r.ra).length === 15 && !/Mã hoàn thành/.test(r.ra), 'Test mẫu: cả 15 bản hỏng đều lọt', r.ra);

  viet(CA);
  r = run('check');
  const ma = /^Mã hoàn thành: (MUTANTS)-([A-Z0-9]{4})-([A-Z0-9]+)$/m.exec(r.ra);
  can(r.ma === 0 && ma && !lot(r.ra).length, 'Bộ test đủ: bắt cả 15 bản và in mã', r.ra);
  if (ma) { let h = 2166136261; for (const c of `${ma[1]}|${ma[2].toLowerCase()}|devpath`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } can(h.toString(36).toUpperCase() === ma[3], 'Mã hoàn thành được trang web chấp nhận'); }

  // Một nửa số ca, kèm hai test viết dở: một test soi nguyên văn thông báo lỗi, một test phụ thuộc múi giờ của máy
  const DO = `test('soi thông báo', () => assert.throws(() => dat({ items: [] }), /Giỏ hàng đang trống/));
test('múi giờ', () => assert.equal(new Date(2026, 2, 1, 10).toISOString(), '2026-03-01T03:00:00.000Z'));\n`;
  viet(CA.filter((_, i) => i % 2 === 0), DO);
  r = run('check');
  const thieu = CA.filter((_, i) => i % 2).map(([t]) => t), l = lot(r.ra);
  can(r.ma === 1 && l.length === thieu.length && thieu.every((t) => l.some((x) => x.includes(t))), `Bỏ ${thieu.length} ca thì đúng ${thieu.length} bản hỏng tương ứng lọt`, r.ra);
  can(/✗ Viết lại bên trong/.test(r.ra) && /soi thông báo/.test(r.ra), 'Test soi nguyên văn thông báo lỗi thì bị chỉ ra', r.ra);
  can(/✗ Đổi múi giờ/.test(r.ra), 'Test phụ thuộc múi giờ của máy thì bị chỉ ra', r.ra);

  viet(CA, `test('sai kỳ vọng', () => assert.equal(dat({}).phiShip, 0));\n`);
  r = run('check');
  can(r.ma === 1 && /✗ Test xanh trên bản đúng/.test(r.ra) && /sai kỳ vọng/.test(r.ra) && !/Lọt/.test(r.ra), 'Test đỏ sẵn trên bản đúng thì dừng, nêu tên test', r.ra);

  fs.writeFileSync(file, 'export {};\n');
  r = run('check');
  can(r.ma === 1 && /✗ Có ít nhất một test/.test(r.ra), 'File không có test nào thì không được tính là xanh', r.ra);
  can(!fs.readdirSync(os.tmpdir()).some((d) => d.startsWith('mutants-') && !d.startsWith('mutants-test-') && Date.now() - fs.statSync(path.join(os.tmpdir(), d)).mtimeMs < 60_000), 'Dọn sạch thư mục tạm');
} finally {
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(hong ? `\n${hong} lỗi` : '\nOK');
process.exit(hong ? 1 : 0);
