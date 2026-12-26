// Kiểm tra bài tập: node tests/validate-practice.mjs [p03 ...] [--only=p03.m0.t1] [-v]
// Mỗi bài phải: lời giải mẫu qua hết, code khởi đầu KHÔNG qua, từng bài sai mẫu bị bắt đúng tiêu chí.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadData, Grade, gradeCode, gradeSql, gradeBash, compile, closeAll } from './lib/engine.mjs';

const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
const verbose = args.includes('-v');
const want = args.filter((a) => !a.startsWith('-'));

loadData('phases.js');
const PHASES = globalThis.PHASES;
const DIR = path.join(ROOT, 'assets/js/data/practice');
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => /^p\d\d[a-z]?\.js$/.test(f)) : [];
const pick = files.filter((f) => !want.length || want.some((w) => f.startsWith(w)));
globalThis.PRACTICE = {};
for (const f of pick) { try { loadData('practice/' + f); } catch (e) { console.log(`✗ ${f}: lỗi cú pháp: ${e.stack.split('\n').slice(0, 3).join(' ')}`); process.exit(1); } }

let errors = 0, count = 0;
const types = {};
const err = (id, m) => { errors++; console.log(`  ✗ ${id}: ${m}`); };
const str = (s) => typeof s === 'string' && s.trim().length > 0;
const strs = (a) => Array.isArray(a) && a.length > 0 && a.every(str);
const HINTS = (pid) => { const n = +pid.slice(1); return n <= 1 ? 3 : n <= 5 ? 2 : 1; };
const BAD = /sẽ bổ sung|đang cập nhật|đang biên soạn|lorem ipsum|coming soon|\bTBD\b/i;
const brief = (r) => r.results.filter((x) => !x.ok).map((x) => `“${x.n}”: ${x.why || ''}`).join(' ; ').slice(0, 700);
const failsAt = (r, name) => r.results.some((x) => !x.ok && x.n.toLowerCase().includes(String(name).toLowerCase()));

async function graded(id, ex, grade) {
  if (!str(ex.solution)) return err(id, 'thiếu solution');
  const s = await grade(ex.solution);
  if (!s.ok) err(id, 'lời giải mẫu không qua: ' + brief(s)); else if (verbose) console.log(`    lời giải qua ${s.results.length} tiêu chí`);
  const st = await grade(ex.starter || '');
  if (st.ok) err(id, 'code khởi đầu đã qua sẵn');
  if (!Array.isArray(ex.wrong) || !ex.wrong.length) err(id, 'cần ít nhất một bài sai mẫu (wrong: [{ code, fails }])');
  for (const [i, w] of (ex.wrong || []).entries()) {
    if (!str(w.code) || !str(w.fails)) { err(id, `wrong[${i}] thiếu code/fails`); continue; }
    const r = await grade(w.code);
    if (r.ok) err(id, `wrong[${i}] lại được chấm đạt`);
    else if (!failsAt(r, w.fails)) err(id, `wrong[${i}] phải trượt tiêu chí “${w.fails}” nhưng trượt: ${brief(r)}`);
  }
}
const criteria = (id, list, name) => { if (!Array.isArray(list) || !list.length) return err(id, `thiếu ${name}`); list.forEach((r, i) => { if (!str(r.n)) err(id, `${name}[${i}] thiếu n`); if (!str(r.why)) err(id, `${name}[${i}] thiếu why (giải thích vì sao sai)`); }); };

const RUN = {
  async code(id, ex) {
    if (!['ts', 'js'].includes(ex.lang)) err(id, 'lang phải là ts hoặc js');
    criteria(id, ex.tests, 'tests'); (ex.types || []).forEach((t, i) => { if (!str(t.n) || !str(t.code) || !str(t.why)) err(id, `types[${i}] cần n, code, why`); });
    await graded(id, ex, (c) => gradeCode(ex, c));
  },
  async sql(id, ex) { criteria(id, ex.checks, 'checks'); if ((ex.checks || []).some((c) => c.test)) err(id, 'check của bài sql không dùng được hàm test'); await graded(id, ex, (c) => gradeSql(ex, c)); },
  async bash(id, ex) { criteria(id, ex.checks, 'checks'); await graded(id, ex, (c) => gradeBash(ex, c)); },
  async write(id, ex) { if (!str(ex.lang)) err(id, 'thiếu lang'); criteria(id, ex.rules, 'rules'); await graded(id, ex, async (c) => Grade.write(ex, c)); },
  predict(id, ex) {
    if (!Array.isArray(ex.ask) || !ex.ask.length) return err(id, 'thiếu ask');
    ex.ask.forEach((q, i) => { if (!str(q.q) || q.a == null || !str(q.why)) err(id, `ask[${i}] cần q, a, why`); if (!str(q.hint) && !(q.wrong || []).length) err(id, `ask[${i}] cần hint hoặc wrong để giải thích khi sai`); });
    const r = Grade.predict(ex, ex.ask.map((q) => String(q.a)));
    if (!r.ok) err(id, 'đáp án mẫu không được chấp nhận: ' + brief(r));
    ex.ask.forEach((q, i) => (q.wrong || []).forEach(([t, w]) => { if (!str(w)) err(id, `ask[${i}].wrong thiếu giải thích`); const a = ex.ask.map((x) => String(x.a)); a[i] = String(t); const g = Grade.predict(ex, a); if (g.ok) err(id, `ask[${i}] chấp nhận cả đáp án sai “${t}”`); else if (g.results[i].why !== w) err(id, `ask[${i}] không nhận ra đáp án sai “${t}”`); }));
  },
  order(id, ex) {
    if (!strs(ex.items) || ex.items.length < 4) return err(id, 'items cần ≥ 4 bước');
    if (!Array.isArray(ex.why) || ex.why.length !== ex.items.length || !ex.why.every(str)) err(id, 'why phải có giải thích cho từng bước');
    (ex.extra || []).forEach((x, i) => { if (!str(x.t) || !str(x.why)) err(id, `extra[${i}] cần t, why`); });
    if (!Grade.order(ex, ex.items.map((_, i) => i)).ok) err(id, 'thứ tự mẫu không được chấp nhận');
    if (Grade.order(ex, ex.items.map((_, i) => ex.items.length - 1 - i)).ok) err(id, 'thứ tự đảo ngược vẫn được chấp nhận');
  },
  review(id, ex) {
    if (!ex.code || !str(ex.code.src) || !str(ex.code.lang)) return err(id, 'thiếu code');
    const lines = ex.code.src.split('\n');
    if (!Array.isArray(ex.bugs) || !ex.bugs.length) return err(id, 'thiếu bugs');
    ex.bugs.forEach((b, i) => { if (!Array.isArray(b.at) || !b.at.length || b.at.some((l) => !lines[l - 1]?.trim())) err(id, `bugs[${i}].at trỏ vào dòng trống hoặc không có (${b.at})`); for (const k of ['t', 'why', 'fix', 'hint']) if (!str(b[k])) err(id, `bugs[${i}] thiếu ${k}`); if (verbose) console.log(`    lỗi ${i + 1} (${b.at}): ${lines[b.at[0] - 1]?.trim()}`); });
    for (const l of Object.keys(ex.fine || {})) if (!lines[l - 1]?.trim() || ex.bugs.some((b) => b.at.includes(+l))) err(id, `fine[${l}] trỏ sai dòng`);
    if (!Grade.review(ex, ex.bugs.map((b) => b.at[0])).ok) err(id, 'đánh dấu đúng hết vẫn không đạt');
    if (Grade.review(ex, lines.map((_, i) => i + 1)).ok) err(id, 'đánh dấu tất cả các dòng vẫn đạt (đoạn code quá ngắn hoặc max quá lớn)');
  },
  diagnose(id, ex) {
    if (!Array.isArray(ex.steps) || ex.steps.length < 3) return err(id, 'steps cần ≥ 3 bước');
    (ex.evidence || []).forEach((v, i) => { if (!str(v.t) || !str(v.src)) err(id, `evidence[${i}] cần t, src`); });
    ex.steps.forEach((s, i) => {
      if (!str(s.q) || !Array.isArray(s.options) || s.options.length < 3) return err(id, `steps[${i}] cần q và ≥ 3 lựa chọn`);
      if (s.options.filter((o) => o.ok).length !== 1) err(id, `steps[${i}] phải có đúng 1 lựa chọn ok`);
      s.options.forEach((o, k) => { if (!str(o.t) || !str(o.fb)) err(id, `steps[${i}].options[${k}] cần t, fb`); });
      const good = s.options.find((o) => o.ok), other = Math.max(...s.options.filter((o) => !o.ok).map((o) => o.t.length));
      if (good && good.t.length > other * 1.35) err(id, `steps[${i}]: đáp án đúng dài hơn hẳn (${good.t.length} so với ${other}), lộ đáp án`);
    });
    if (!str(ex.root)) err(id, 'thiếu root (kết luận: nguyên nhân gốc, cách xử lý, cách phòng)');
  },
  classify(id, ex) {
    if (!strs(ex.buckets) || ex.buckets.length < 2) return err(id, 'buckets cần ≥ 2');
    if (!Array.isArray(ex.items) || ex.items.length < 5) return err(id, 'items cần ≥ 5');
    ex.items.forEach((x, i) => { if (!str(x.t) || !str(x.why) || !Number.isInteger(x.a) || !ex.buckets[x.a]) err(id, `items[${i}] cần t, why, a hợp lệ`); });
    if (new Set(ex.items.map((x) => x.a)).size < 2) err(id, 'mọi item cùng một nhóm');
  },
  explain(id, ex) {
    criteria(id, ex.need, 'need'); if (!strs(ex.self)) err(id, 'thiếu self (tiêu chí tự chấm)');
    if (!str(ex.sample)) return err(id, 'thiếu sample (bài mẫu)');
    const r = Grade.explain(ex, ex.sample); if (!r.ok) err(id, 'bài mẫu không qua: ' + brief(r));
    if (Grade.explain(ex, 'chưa biết viết gì '.repeat(60)).ok) err(id, 'bài viết vô nghĩa vẫn đạt');
  }
};

async function checkEx(id, ex, pid) {
  count++; types[ex.type] = (types[ex.type] || 0) + 1;
  if (!RUN[ex.type]) return err(id, 'type không hợp lệ: ' + ex.type);
  if (!str(ex.t)) err(id, 'thiếu t (tên bài tập)');
  if (!strs(ex.task)) err(id, 'task phải là mảng đoạn văn');
  if (ex.hints && ex.hints.length > HINTS(pid)) err(id, `tối đa ${HINTS(pid)} gợi ý ở chương ${pid} (gợi ý giảm dần theo chương)`);
  if (BAD.test(JSON.stringify(ex))) err(id, 'còn chữ kiểu "sẽ bổ sung"');
  if (verbose) console.log(`  ${id} [${ex.type}] ${ex.t}`);
  try { await RUN[ex.type](id, ex); } catch (e) { err(id, 'bộ kiểm tra gặp lỗi: ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' ')); }
}

for (const p of PHASES) {
  const mine = pick.filter((f) => f.startsWith(p.id));
  if (!mine.length) continue;
  console.log(`\n${p.id} ${p.title}`);
  const before = count, types2 = {};
  for (const [mi, m] of p.modules.entries()) for (const [ti, t] of m.topics.entries()) {
    const id = `${p.id}.m${mi}.t${ti}`;
    if (only && only !== id) continue;
    const x = PRACTICE[id];
    if (!x) { if (!only && !t[2]?.opt) err(id, `chưa có bài tập (${t[0]})`); continue; }
    if (!str(x.do) || x.do.length > 220) err(id, 'thiếu do, hoặc do dài quá 220 ký tự');
    if (!Array.isArray(x.ex) || !x.ex.length) { err(id, 'thiếu ex'); continue; }
    for (const ex of x.ex) types2[ex.type] = (types2[ex.type] || 0) + 1;
    for (const [i, ex] of x.ex.entries()) await checkEx(x.ex.length > 1 ? `${id}#${i}` : id, ex, p.id);
  }
  const c = PRACTICE[p.id];
  if (!only) { const n = Object.entries(types2), tot = n.reduce((a, [, v]) => a + v, 0), easy = (types2.classify || 0) + (types2.order || 0); if (tot > 10 && easy / tot > 0.3) err(p.id, `classify + order chiếm ${Math.round(easy / tot * 100)}% (tối đa 30%)`); }
  if (c && !only) {
    if (!Array.isArray(c.exam) || c.exam.length < 12) err(`${p.id}.exam`, `cần ít nhất 12 câu, đang có ${c.exam?.length || 0}`);
    if (!Array.isArray(c.arena) || c.arena.length < 2) err(`${p.id}.arena`, 'cần ít nhất 2 tình huống');
    for (const [i, q] of (c.exam || []).entries()) {
      const id = `${p.id}.exam[${i}]`;
      if (!str(q.q) || !strs(q.options) || q.options.length !== 4 || !Number.isInteger(q.answer) || !q.options[q.answer] || !str(q.explain)) { err(id, 'cần q, 4 options, answer, explain'); continue; }
      if (!PHASES.some((ph) => ph.modules.some((m, a) => m.topics.some((_, b) => `${ph.id}.m${a}.t${b}` === q.from)))) err(id, `from không trỏ tới bài nào: ${q.from}`);
      const ln = q.options.map((o) => o.length), other = Math.max(...ln.filter((_, k) => k !== q.answer));
      if (ln[q.answer] > other * 1.25) err(id, 'đáp án đúng dài hơn hẳn các lựa chọn khác');
    }
    if (c.exam) { const long = c.exam.filter((q) => q.options.every((o, k) => k === q.answer || o.length < q.options[q.answer].length)).length; if (long > c.exam.length * 0.45) err(`${p.id}.exam`, `${long}/${c.exam.length} câu có đáp án đúng dài nhất: đoán được theo độ dài`); }
    for (const [i, a] of (c.arena || []).entries()) { if (!str(a.id) || !str(a.sum) || !Number.isInteger(a.min) || ![1, 2, 3].includes(a.level)) err(`${p.id}.arena[${i}]`, 'cần id, sum, min, level 1-3'); await checkEx(`${p.id}.arena.${a.id}`, a, 'p99'); }
    p.modules.forEach((m, mi) => { const pr = (c.practice || {})['m' + mi]; if (!Array.isArray(pr) || !pr.length) return err(`${p.id}.practice.m${mi}`, 'thiếu bài thực hành có tiêu chí'); if (pr.length < (m.practice || []).length) err(`${p.id}.practice.m${mi}`, `có ${m.practice.length} bài cũ nhưng chỉ viết ${pr.length}`); pr.forEach((x, i) => { for (const k of ['t', 'pass', 'miss']) if (!str(x[k])) err(`${p.id}.practice.m${mi}[${i}]`, 'thiếu ' + k); if (!strs(x.how)) err(`${p.id}.practice.m${mi}[${i}]`, 'thiếu how (cách tự kiểm)'); (x.files || []).forEach((f, k) => { if (!str(f.file) || !str(f.lang) || !str(f.src)) err(`${p.id}.practice.m${mi}[${i}].files[${k}]`, 'cần file, lang, src'); }); }); });
    const pj = c.project;
    if (!pj) err(`${p.id}.project`, 'thiếu project'); else {
      if (!strs(pj.brief)) err(`${p.id}.project`, 'thiếu brief');
      if (!Array.isArray(pj.must) || pj.must.length < Math.max(5, p.project.reqs.length) || !pj.must.every((x) => str(x.t) && str(x.how))) err(`${p.id}.project`, 'must cần ≥ 5 tiêu chí, mỗi tiêu chí có t và how');
      if (!Array.isArray(pj.steps) || pj.steps.length < 3 || !pj.steps.every((x) => str(x.t) && str(x.d) && str(x.out))) err(`${p.id}.project`, 'steps cần ≥ 3 mốc có t, d, out');
      if (!Array.isArray(pj.rubric) || pj.rubric.length < 4 || !pj.rubric.every((x) => str(x.t) && Array.isArray(x.levels) && x.levels.length === 3 && x.levels.every(str))) err(`${p.id}.project`, 'rubric cần ≥ 4 hạng mục, mỗi hạng mục 3 mức');
      if (!strs(pj.traps)) err(`${p.id}.project`, 'thiếu traps');
    }
  }
  console.log(`  ${count - before} bài tập`);
}
console.log('\nLoại bài:', Object.entries(types).map(([k, v]) => `${k} ${v}`).join(', ') || 'không có');
console.log(errors ? `${errors} lỗi` : 'OK, không có lỗi');
await closeAll();
process.exit(errors ? 1 : 0);
