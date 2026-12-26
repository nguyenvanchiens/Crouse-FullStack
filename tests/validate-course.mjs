/* Đối chiếu cả khóa: năm việc của trang Đích đến có đủ bài dạy lẫn bài kiểm chứng, mọi liên kết trỏ tới thứ có thật.
 * Chạy: npm run validate:course */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = path.join(ROOT, 'assets/js/data');
globalThis.window = globalThis;
const load = (f) => vm.runInThisContext(fs.readFileSync(path.join(D, f), 'utf8'), { filename: f });
for (const f of ['phases.js', 'index.js', 'guide.js', 'projects.js', 'kits.js', 'master.js']) load(f);
const { PHASES, PINDEX, GUIDE, CAPSTONE, CAREER, KITS, MASTER } = globalThis;
const errors = [];
const need = (ok, msg) => { if (!ok) errors.push(msg); };

const lessons = new Set(Object.keys(PINDEX.lessons)), labs = new Set(PINDEX.labs.map((l) => l.id)), kits = new Set(KITS.map((k) => k.id));
const chapters = new Set(PHASES.map((p) => p.id)), arena = new Set(PINDEX.arena.map((a) => `${a.p}/${a.id}`));
const opt = new Set(PHASES.flatMap((p) => p.modules.flatMap((m, mi) => m.topics.flatMap((t, ti) => (t[2]?.opt ? [`${p.id}.m${mi}.t${ti}`] : [])))));
const has = { lab: (id) => labs.has(id), kit: (id) => kits.has(id), arena: (id) => arena.has(id), exam: (id) => PINDEX.chapters[id]?.exam > 0, project: (id) => PINDEX.chapters[id]?.must > 0, cap: () => true };

for (const m of MASTER) {
  for (const id of m.teach) { need(lessons.has(id), `${m.id}: không có bài ${id}`); need(!opt.has(id), `${m.id}: bài ${id} là bài đọc thêm`); need(PINDEX.lessons[id]?.e, `${m.id}: bài ${id} chưa có bài tập`); }
  for (const [k, id] of m.proof) need(has[k]?.(id), `${m.id}: không có ${k} ${id}`);
  need(m.teach.length >= 5 && m.proof.length >= 3, `${m.id}: quá ít bài dạy hoặc bài kiểm chứng`);
  need(m.proof.some(([k]) => ['kit', 'exam', 'arena'].includes(k)), `${m.id}: chưa có bài kiểm chứng nào do máy chấm`);
}
const staged = GUIDE.stages.flatMap((s) => s.ids);
need(staged.length === chapters.size && staged.every((x) => chapters.has(x)) && new Set(staged).size === staged.length, 'Các chặng phải chứa đủ mọi chương, mỗi chương một lần');
for (const s of GUIDE.shortcuts) for (const [id] of s.steps) need(chapters.has(id) || labs.has(id) || kits.has(id), `Lối tắt "${s.t}": không có ${id}`);
for (const k of KITS) {
  need(fs.existsSync(path.join(ROOT, 'assets/kits', k.file)), `Bộ kiểm tra ${k.id}: thiếu file ${k.file}`);
  need(fs.existsSync(path.join(ROOT, 'tests/kits', k.file.replace(/\.mjs$/, '.test.mjs'))), `Bộ kiểm tra ${k.id}: chưa có test`);
  need(chapters.has(k.after), `Bộ kiểm tra ${k.id}: chương ${k.after} không tồn tại`);
  for (const f of ['t', 'd', 'min', 'task', 'pass', 'run']) need(k[f]?.length || k[f] > 0, `Bộ kiểm tra ${k.id}: thiếu ${f}`);
}
for (const p of PHASES) {
  need(PINDEX.chapters[p.id]?.exam >= 12, `${p.id}: chưa có bài kiểm tra chương`);
  need(PINDEX.arena.filter((a) => a.p === p.id).length >= 2, `${p.id}: cần ít nhất 2 bài thực chiến`);
  for (const m of p.modules) if (m.after) need(chapters.has(m.after), `${p.id}: after ${m.after} không tồn tại`);
}
for (const [id, x] of Object.entries(PINDEX.lessons)) if (!opt.has(id)) need(x.e?.length && x.q, `${id}: thiếu bài tập hoặc câu hỏi`);
for (const g of CAREER.interview) for (const [q, pts, from] of g.q) need(pts?.length >= 3 && lessons.has(from), `Phỏng vấn "${q}": thiếu ý hoặc bài học`);
for (const ms of CAPSTONE.milestones) need(ms.proof, `Capstone ${ms.t}: thiếu cách chứng minh`);
for (const r of CAPSTONE.levels) need(r.levels.length === 3, `Capstone: hạng mục ${r.t} cần 3 mức`);

if (errors.length) { console.error(errors.slice(0, 60).join('\n') + (errors.length > 60 ? `\n... và ${errors.length - 60} lỗi khác` : '')); console.error(`\n${errors.length} lỗi`); process.exit(1); }
console.log(`Khóa học khớp: ${MASTER.length} việc, ${lessons.size} bài (${opt.size} đọc thêm), ${PINDEX.arena.length} bài thực chiến, ${labs.size} lab, ${kits.size} bộ kiểm tra`);
