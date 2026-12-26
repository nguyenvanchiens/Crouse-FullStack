/* Chấm bài SQL trên PostgreSQL thật (PGlite). Dùng chung cho worker trên trang và cho Node.
 *
 * ex: { schema, tx, solution, checks: [...] }
 * Các loại check (mỗi check có n: tên tiêu chí, why: giải thích khi sai):
 *   { same: true, ordered, names }            so kết quả câu lệnh cuối của bài làm với lời giải mẫu
 *   { sql, rows }                             chạy sql sau bài làm, kết quả phải đúng bằng rows
 *   { ok: 'câu lệnh' }                        câu lệnh phải chạy được
 *   { fails: 'câu lệnh', code: '23505' }      câu lệnh phải bị từ chối (đúng mã lỗi nếu có nêu)
 *   { explain: 'câu lệnh', uses, avoids, maxBuffers }  kế hoạch phải có / không được có (RegExp trên JSON của EXPLAIN,
 *                                             dạng "Node Type": "Sort"); maxBuffers: số trang 8 KB được đọc tối đa khi chạy thật
 *   { must: /re/, mustNot: /re/ }             luật trên chính văn bản câu lệnh (đã bỏ chú thích)
 */
export const PG_VI = {
  '42601': 'Sai cú pháp SQL. Nhìn ngay trước vị trí được báo: thường là thiếu dấu phẩy, dư dấu phẩy trước FROM, hoặc quên đóng ngoặc.',
  '42P01': 'Không có bảng này. Kiểm tra lại tên bảng trong phần dữ liệu mẫu.',
  '42703': 'Không có cột này. Nếu là alias đặt trong SELECT thì chưa dùng được ở WHERE.',
  '42803': 'Cột nằm trong SELECT nhưng không nằm trong GROUP BY và cũng không bọc hàm tổng hợp.',
  '42702': 'Tên cột bị trùng ở nhiều bảng. Thêm tên bảng hoặc alias phía trước.',
  '42883': 'Không có hàm hoặc toán tử cho các kiểu này. Có thể cần ép kiểu.',
  '42804': 'Kiểu dữ liệu không khớp.',
  '42P20': 'Window function dùng sai chỗ: không dùng được trong WHERE, hãy bọc bằng CTE hoặc subquery.',
  '42P07': 'Bảng hoặc index này đã tồn tại.',
  '42701': 'Cột này đã tồn tại.',
  '23505': 'Vi phạm UNIQUE hoặc PRIMARY KEY.',
  '23503': 'Vi phạm khoá ngoại: dòng được tham chiếu không tồn tại hoặc đang được dùng.',
  '23514': 'Vi phạm CHECK.',
  '23502': 'Vi phạm NOT NULL.',
  '22P02': 'Giá trị không đúng định dạng của kiểu cột.',
  '22012': 'Chia cho 0. Dùng NULLIF(mẫu_số, 0).',
  '21000': 'Subquery trả về nhiều hơn một dòng ở chỗ chỉ nhận một dòng.',
  '25001': 'Câu lệnh này không chạy được bên trong transaction.',
  '25P02': 'Transaction đã hỏng vì một lỗi trước đó. Phải ROLLBACK rồi làm lại.',
  '40P01': 'Deadlock.', '55P03': 'Không lấy được khoá.', '57014': 'Câu lệnh bị huỷ vì chạy quá lâu.'
};

const clean = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, '');
const cell = (v) => {
  if (v == null) return null;
  if (typeof v === 'bigint') return Number(v);
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) && v.length < 16) return Number(v);
  if (typeof v === 'number') return Math.round(v * 1e6) / 1e6;
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
};
const show = (r) => '(' + r.map((v) => (v == null ? 'NULL' : String(v))).join(', ') + ')';
const norm = (rows) => rows.map((r) => (Array.isArray(r) ? r : Object.values(r)).map(cell));

export function compareRows(got, want, ordered) {
  const a = norm(got), b = norm(want);
  if (a.length && b.length && a[0].length !== b[0].length) return `Kết quả của bạn có ${a[0].length} cột, cần ${b[0].length} cột.`;
  const key = (r) => JSON.stringify(r);
  const count = new Map();
  for (const r of b) count.set(key(r), (count.get(key(r)) || 0) + 1);
  const extra = [];
  for (const r of a) { const k = key(r), c = count.get(k) || 0; if (c) count.set(k, c - 1); else extra.push(r); }
  const missing = b.filter((r) => { const k = key(r), c = count.get(k) || 0; if (c > 0) { count.set(k, c - 1); return true; } return false; });
  if (extra.length || missing.length) {
    return [`Kết quả của bạn có ${a.length} dòng, cần ${b.length} dòng.`, missing.length ? `Thiếu dòng: ${missing.slice(0, 2).map(show).join(' ')}.` : '', extra.length ? `Dòng không nên có: ${extra.slice(0, 2).map(show).join(' ')}.` : ''].filter(Boolean).join(' ');
  }
  if (ordered) { const i = a.findIndex((r, k) => key(r) !== key(b[k])); if (i >= 0) return `Đủ dòng nhưng sai thứ tự từ dòng ${i + 1}: đang là ${show(a[i])}, cần ${show(b[i])}.`; }
  return null;
}

const errInfo = (e, src) => {
  const pos = e.position ? Number(e.position) : null;
  const line = pos && src ? src.slice(0, pos - 1).split('\n').length : undefined;
  return { code: e.code, message: String(e.message || e).split('\n')[0], vi: PG_VI[e.code], line };
};
const run = async (db, sql) => { const r = await db.exec(sql, { rowMode: 'array' }); return r; };
const lastSelect = (rs) => [...rs].reverse().find((r) => r.fields && r.fields.length) || null;

/* state giữ bài đang nạp dữ liệu để không phải seed lại giữa các lần chạy */
export async function gradeSql(db, ex, src, state = {}) {
  const text = clean(src);
  if (!text.trim()) return { ok: false, results: [{ n: 'Có câu lệnh', ok: false, why: 'Bạn chưa viết câu lệnh nào.' }] };
  const raw = ex.tx || /\b(begin|start\s+transaction|commit|rollback|concurrently|vacuum)\b/i.test(text);
  if (state.key !== ex || state.dirty) {
    await db.exec('ROLLBACK').catch(() => {});
    await db.exec('RESET ALL; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
    if (ex.schema) await db.exec(ex.schema);
    state.key = ex; state.dirty = false;
  }
  const results = [];
  let table = null;
  const finish = async (r) => { if (raw) { state.dirty = true; await db.exec('ROLLBACK').catch(() => {}); } else await db.exec('ROLLBACK').catch(() => { state.dirty = true; }); return r; };
  if (raw) state.dirty = true; else await db.exec('BEGIN');
  let mine;
  try {
    mine = await run(db, src);
  } catch (e) {
    const er = errInfo(e, src);
    return finish({ ok: false, error: er, results: [{ n: 'Câu lệnh chạy được', ok: false, line: er.line, why: `PostgreSQL báo${er.line ? ' ở dòng ' + er.line : ''}: ${er.message}. ${er.vi || ''}` }] });
  }
  const last = lastSelect(mine);
  if (last) table = { cols: last.fields.map((f) => f.name), rows: last.rows.slice(0, 50).map((r) => r.map((v) => (v instanceof Date ? v.toISOString() : typeof v === 'object' && v !== null ? JSON.stringify(v) : typeof v === 'bigint' ? String(v) : v))), total: last.rows.length };
  // Mỗi check chạy trong một savepoint để không ảnh hưởng check sau
  const sp = async (fn) => {
    if (raw) { const inTx = await db.exec('SAVEPOINT chk').then(() => true, () => false); try { return await fn(); } finally { if (inTx) await db.exec('ROLLBACK TO chk; RELEASE chk').catch(() => {}); } }
    await db.exec('SAVEPOINT chk');
    try { return await fn(); } finally { await db.exec('ROLLBACK TO chk; RELEASE chk'); }
  };
  for (const c of ex.checks) {
    let detail = '';
    let ok = true;
    try {
      if (c.must && !(Array.isArray(c.must) ? c.must : [c.must]).every((re) => re.test(text))) ok = false;
      if (c.mustNot && (Array.isArray(c.mustNot) ? c.mustNot : [c.mustNot]).some((re) => re.test(text))) ok = false;
      if (ok && c.same) {
        if (!last) { ok = false; detail = 'Câu lệnh cuối của bạn không trả về bảng kết quả nào.'; } else {
          let want;
          if (raw) want = lastSelect(await run(db, ex.solution));
          else { await db.exec('SAVEPOINT chk'); try { await db.exec('ROLLBACK TO chk'); want = await solutionRows(db, ex); } finally { await db.exec('ROLLBACK TO chk; RELEASE chk').catch(() => {}); } }
          const diff = compareRows(last.rows, want.rows, c.ordered);
          if (diff) { ok = false; detail = diff; }
          if (ok && c.names) { const a = last.fields.map((f) => f.name.toLowerCase()), b = want.fields.map((f) => f.name.toLowerCase()); if (a.join() !== b.join()) { ok = false; detail = `Tên cột cần là: ${b.join(', ')}. Của bạn: ${a.join(', ')}.`; } }
        }
      }
      if (ok && c.sql) {
        const r = await sp(() => run(db, c.sql));
        const diff = compareRows(lastSelect(r)?.rows || [], c.rows, c.ordered);
        if (diff) { ok = false; detail = diff.replace('Kết quả của bạn', 'Truy vấn kiểm tra').replace('cần', 'mong đợi'); }
      }
      if (ok && c.ok) { try { await sp(() => run(db, c.ok)); } catch (e) { ok = false; const er = errInfo(e); detail = `Lệnh này đáng lẽ phải chạy được: ${c.ok.trim().slice(0, 160)}. PostgreSQL báo: ${er.message}.`; } }
      if (ok && c.fails) {
        try { await sp(() => run(db, c.fails)); ok = false; detail = `Lệnh này đáng lẽ phải bị từ chối nhưng vẫn chạy: ${c.fails.trim().slice(0, 160)}.`; } catch (e) { if (c.code && e.code !== c.code) { ok = false; detail = `Bị từ chối nhưng vì lý do khác (${e.code}: ${String(e.message).split('\n')[0]}).`; } }
      }
      if (ok && c.explain) {
        const opt = c.maxBuffers ? 'ANALYZE, BUFFERS, FORMAT JSON' : 'FORMAT JSON';
        let tree = (await sp(() => run(db, `EXPLAIN (${opt}) ` + c.explain)))[0].rows[0][0];
        if (typeof tree === 'string') tree = JSON.parse(tree);
        // Thụt dòng để văn bản luôn có dạng "Node Type": "Sort"
        const plan = JSON.stringify(tree, null, 1);
        const nodes = [...plan.matchAll(/"Node Type": "([^"]+)"/g)].map((m) => m[1]);
        const top = tree[0].Plan;
        const pages = (top['Shared Hit Blocks'] || 0) + (top['Shared Read Blocks'] || 0);
        if (c.uses && !c.uses.test(plan)) ok = false;
        if (c.avoids && c.avoids.test(plan)) ok = false;
        const heavy = c.maxBuffers && pages > c.maxBuffers;
        if (heavy) ok = false;
        if (!ok) detail = `Kế hoạch hiện tại: ${[...new Set(nodes)].join(' → ')}.${heavy ? ` Phải đọc ${pages} trang dữ liệu, mục tiêu là không quá ${c.maxBuffers}.` : ''}`;
      }
      if (ok && c.test) { const v = await sp(() => c.test({ db, src: text, last, run: (q) => run(db, q) })); if (v !== true) { ok = false; detail = typeof v === 'string' ? v : ''; } }
    } catch (e) { ok = false; const er = errInfo(e); detail = `Không kiểm tra được vì: ${er.message}. ${er.vi || ''}`; }
    results.push({ n: c.n, ok, why: ok ? undefined : [detail, c.why].filter(Boolean).join(' ') });
  }
  return finish({ ok: results.every((r) => r.ok), results, table });
}

async function solutionRows(db, ex) {
  const r = await db.exec(ex.solution, { rowMode: 'array' });
  return lastSelect(r) || { rows: [], fields: [] };
}

/* Chạy lời giải mẫu để hiện "kết quả mong đợi" trên trang */
export async function expected(db, ex, state = {}) {
  state.dirty = true;
  await db.exec('ROLLBACK').catch(() => {});
  await db.exec('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  if (ex.schema) await db.exec(ex.schema);
  const last = lastSelect(await db.exec(ex.solution, { rowMode: 'array' }));
  return last ? { cols: last.fields.map((f) => f.name), rows: last.rows.slice(0, 20).map((r) => r.map((v) => (v instanceof Date ? v.toISOString() : typeof v === 'object' && v !== null ? JSON.stringify(v) : typeof v === 'bigint' ? String(v) : v))), total: last.rows.length } : null;
}
