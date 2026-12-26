// Tạo assets/js/data/index.js: mục lục nhẹ (mục tiêu, loại bài tập, danh sách lab và tình huống)
// để trang chủ và lộ trình không phải tải nội dung của cả 14 chương. Chạy: npm run index
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = path.join(ROOT, 'assets/js/data');
globalThis.window = globalThis;
const load = (f) => vm.runInThisContext(fs.readFileSync(path.join(D, f), 'utf8'), { filename: f });
load('phases.js');
const list = (d) => (fs.existsSync(path.join(D, d)) ? fs.readdirSync(path.join(D, d)).filter((f) => f.endsWith('.js')).sort() : []);
const files = {};
for (const f of list('practice')) { load('practice/' + f); const b = f.slice(0, -3); (files[b.slice(0, 3)] = files[b.slice(0, 3)] || []).push(b); }
for (const f of list('lessons')) load('lessons/' + f);
for (const f of list('labs')) load('labs/' + f);
const X = globalThis.PRACTICE || {}, C = globalThis.LESSON_CONTENT || {}, LAB = globalThis.LAB_CONTENT || {};
const out = { files, lessons: {}, chapters: {}, arena: [], labs: [] };
for (const p of globalThis.PHASES) {
  p.modules.forEach((m, mi) => m.topics.forEach((t, ti) => { const id = `${p.id}.m${mi}.t${ti}`, x = X[id]; out.lessons[id] = { ...(x ? { do: x.do.replace(/\.\s*$/, ''), e: [...new Set(x.ex.map((e) => e.type))] } : {}), q: C[id]?.quiz?.length || 0 }; }));
  const c = X[p.id];
  if (c) {
    out.chapters[p.id] = { must: c.project?.must.length || 0, exam: c.exam?.length || 0 };
    for (const a of c.arena || []) out.arena.push({ p: p.id, id: a.id, t: a.t, sum: a.sum, min: a.min, level: a.level, type: a.type });
  }
  Object.values(LAB).filter((l) => l.phase === p.id).sort((a, b) => a.id.localeCompare(b.id)).forEach((l) => out.labs.push({ id: l.id, phase: l.phase, title: l.title, level: l.level, minutes: l.minutes, goal: l.goal, n: l.verify.length }));
}
const js = '/* Sinh tự động bởi scripts/make-index.mjs. Đừng sửa tay. */\nwindow.PINDEX = ' + JSON.stringify(out) + ';\n';
const dst = path.join(D, 'index.js');
if (process.argv.includes('--check')) {
  const same = fs.existsSync(dst) && fs.readFileSync(dst, 'utf8') === js;
  console.log(same ? 'index.js khớp dữ liệu' : 'index.js đã cũ, chạy: npm run index');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(dst, js);
console.log(`index.js: ${Object.keys(out.lessons).length} bài, ${out.arena.length} tình huống, ${out.labs.length} lab, ${(js.length / 1024).toFixed(0)} KB`);
