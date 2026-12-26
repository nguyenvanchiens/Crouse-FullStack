/* Chấm các loại bài tập không cần chạy code: write, predict, order, review, diagnose, classify, explain.
 * Dùng chung cho trình duyệt (window.DPGrade) và cho Node (tests/validate-practice.mjs), để bài nào
 * qua được kiểm tra lúc soạn thì cũng chấm đúng như vậy trên trang.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DPGrade = api;
})(typeof self !== 'undefined' ? self : globalThis, function (root) {
  'use strict';
  const G = {};
  const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

  /* ---------- Bỏ chú thích để dòng bị comment không được tính là đã làm ---------- */
  const HASH = ['yaml', 'bash', 'dockerfile', 'nginx', 'hcl', 'ini', 'promql', 'python', 'http', 'text', 'conf'];
  const SLASH = ['typescript', 'javascript', 'tsx', 'groovy', 'go', 'json', 'hcl', 'css'];
  G.stripComments = function (lang, src) {
    const hash = HASH.includes(lang), slash = SLASH.includes(lang), dash = lang === 'sql', html = lang === 'html';
    let out = '', q = '', i = 0;
    const s = String(src);
    while (i < s.length) {
      const c = s[i], n = s[i + 1];
      if (q) {
        out += c;
        if (c === '\\' && q !== "'" && n !== undefined) { out += n; i += 2; continue; }
        if (c === q || (c === '\n' && q !== '`')) q = '';
        i++; continue;
      }
      const start = i === 0 || /\s/.test(s[i - 1]);
      if ((hash && c === '#' && start && !(lang === 'dockerfile' && /^#\s*syntax=/.test(s.slice(i, i + 12)))) || (slash && c === '/' && n === '/' && s[i - 1] !== ':') || (dash && c === '-' && n === '-')) {
        while (i < s.length && s[i] !== '\n') i++;
        continue;
      }
      if ((slash || dash) && c === '/' && n === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; continue; }
      if (html && s.startsWith('<!--', i)) { const e = s.indexOf('-->', i + 4); i = e < 0 ? s.length : e + 3; continue; }
      // Dấu nháy đơn trong văn bản thường (yaml, dockerfile, text) hay là dấu câu: chỉ coi là chuỗi khi đứng sau khoảng trắng hoặc ký tự mở
      if (c === '"' || c === '`' || (c === "'" && (slash || dash || i === 0 || /[\s=([{,:]/.test(s[i - 1])))) { if (!(c === '`' && !slash)) q = c; }
      out += c; i++;
    }
    return out.split('\n').map((l) => l.replace(/\s+$/, '')).join('\n');
  };

  /* ---------- write: chấm theo luật ---------- */
  const hit = (re, s) => { re.lastIndex = 0; return re.test(s); };
  G.checkRule = function (r, ctx) {
    const s = r.raw ? ctx.raw : ctx.src;
    if (r.has && !arr(r.has).some((re) => hit(re, s))) return false;
    if (r.all && !arr(r.all).every((re) => hit(re, s))) return false;
    if (r.not && arr(r.not).some((re) => hit(re, s))) return false;
    if (r.count) { const [re, min, max] = r.count; const n = (s.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length; if (n < (min ?? 0) || n > (max ?? Infinity)) return false; }
    if (r.order) { let at = 0; for (const re of r.order) { const m = new RegExp(re.source, re.flags.replace('g', '')).exec(s.slice(at)); if (!m) return false; at += m.index + m[0].length; } }
    if (r.test) { let v; try { v = r.test(s, ctx); } catch (e) { v = false; } if (v !== true) return typeof v === 'string' ? v : false; }
    return true;
  };
  G.write = function (ex, raw) {
    raw = String(raw || '').replace(/\r\n?/g, '\n');
    const ctx = { raw, src: G.stripComments(ex.lang, raw), doc: null, docs: [] };
    const results = [];
    if (!ctx.src.trim()) return { ok: false, results: [{ n: 'Có nội dung', ok: false, why: 'Bạn chưa viết gì. Bắt đầu từ tiêu chí đầu tiên trong danh sách.' }] };
    if (ex.lang === 'yaml' || ex.lang === 'json') {
      const y = root.jsyaml || G.jsyaml;
      try {
        ctx.docs = ex.lang === 'json' ? [JSON.parse(raw)] : y ? y.loadAll(raw).filter((d) => d != null) : [];
        ctx.doc = ctx.docs[0] ?? null;
        results.push({ n: ex.lang === 'json' ? 'JSON hợp lệ' : 'YAML hợp lệ', ok: true });
      } catch (e) {
        const line = e.mark ? e.mark.line + 1 : (/line (\d+)/.exec(e.message) || [])[1];
        results.push({ n: ex.lang === 'json' ? 'JSON hợp lệ' : 'YAML hợp lệ', ok: false, line: line ? +line : undefined, why: `Trình phân tích dừng${line ? ' ở dòng ' + line : ''}: ${String(e.reason || e.message).split('\n')[0]}. ${ex.lang === 'json' ? 'Kiểm tra dấu phẩy cuối và nháy kép.' : 'Hay gặp nhất: lệch thụt lề, dùng tab thay dấu cách, thiếu dấu cách sau dấu hai chấm.'}` });
        return { ok: false, results };
      }
    }
    for (const r of ex.rules) {
      const v = G.checkRule(r, ctx);
      results.push({ n: r.n, ok: v === true, why: v === true ? undefined : typeof v === 'string' ? v : r.why });
    }
    return { ok: results.every((r) => r.ok), results };
  };
  // Đọc một đường dẫn trong YAML đã phân tích: get(doc, 'spec.template.spec.containers.0.image')
  G.get = (o, path) => String(path).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);

  /* ---------- predict: tự gõ kết quả ---------- */
  const MUL = { k: 1e3, 'nghìn': 1e3, 'ngàn': 1e3, m: 1e6, tr: 1e6, 'triệu': 1e6, b: 1e9, 'tỷ': 1e9, 'tỉ': 1e9 };
  // Chấp nhận cả cách viết Việt Nam lẫn quốc tế: 1.200 = 1,200 = 1200; 1,5 = 1.5; 12k; 3 triệu; đơn vị viết kèm được bỏ qua
  G.parseNum = function (s) {
    const m = /^(-?)([\d.,_]+)(e[+-]?\d+)?([^\d]*)$/.exec(String(s).trim().toLowerCase().replace(/\s+/g, '').replace(/^[~≈]/, ''));
    if (!m || !/\d/.test(m[2])) return NaN;
    let n = m[2].replace(/_/g, '');
    const dot = n.lastIndexOf('.'), com = n.lastIndexOf(',');
    if (dot >= 0 && com >= 0) n = dot > com ? n.replace(/,/g, '') : n.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}([.,]\d{3})+$/.test(n) && !/^0/.test(n)) n = n.replace(/[.,]/g, '');
    else n = n.replace(',', '.');
    const v = Number(n + (m[3] || '')) * (MUL[m[4].split('/')[0]] || 1);
    return m[1] ? -v : v;
  };
  const normText = (s, cs) => { const t = String(s).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n').replace(/[“”]/g, '"').replace(/[‘’]/g, "'"); return cs ? t : t.toLowerCase(); };
  const seq = (s) => String(s).split(/[\s,;|→>]+/).map((x) => x.trim()).filter(Boolean);
  G.matchAsk = function (q, ans, target) {
    const kind = q.kind || (typeof q.a === 'number' ? 'num' : 'text');
    if (kind === 'num') { const v = G.parseNum(ans), t = typeof target === 'number' ? target : G.parseNum(target); if (!isFinite(v)) return false; const tol = q.tol ?? 0; return Math.abs(v - t) <= Math.max(Math.abs(t) * tol, 1e-9); }
    if (kind === 'seq') { const a = seq(ans), b = seq(target); return a.length === b.length && a.every((x, i) => (q.cs ? x === b[i] : x.toLowerCase() === b[i].toLowerCase())); }
    if (kind === 'set') { const f = (x) => [...new Set(seq(x).map((y) => y.toLowerCase()))].sort().join('|'); return f(ans) === f(target); }
    return normText(ans, q.cs) === normText(target, q.cs);
  };
  G.predict = function (ex, answers) {
    const results = ex.ask.map((q, i) => {
      const a = answers[i];
      if (a == null || !String(a).trim()) return { n: q.q, ok: false, empty: true, why: 'Bạn chưa trả lời câu này.' };
      if ([q.a, ...arr(q.alt)].some((t) => G.matchAsk(q, a, t))) return { n: q.q, ok: true, note: q.why };
      const w = arr(q.wrong).find(([t]) => G.matchAsk({ ...q, tol: q.tol ? Math.min(q.tol, 0.02) : 0 }, a, t));
      const bad = (q.kind || (typeof q.a === 'number' ? 'num' : 'text')) === 'num' && !isFinite(G.parseNum(a));
      return { n: q.q, ok: false, why: bad ? 'Câu này cần một con số, ví dụ 1200 hoặc 1,2k.' : w ? w[1] : q.hint || 'Chưa đúng. Đi lại từng bước trên giấy rồi thử lần nữa.' };
    });
    return { ok: results.every((r) => r.ok), results };
  };

  /* ---------- order: sắp xếp. answer là mảng chỉ số item (0..n-1), item thừa có chỉ số n + k ---------- */
  G.order = function (ex, answer) {
    const n = ex.items.length, extra = arr(ex.extra);
    const used = answer.filter((x) => x != null);
    const wrongExtra = used.filter((x) => x >= n);
    if (wrongExtra.length) return { ok: false, at: used.indexOf(wrongExtra[0]), results: [{ n: 'Không dùng bước thừa', ok: false, why: extra[wrongExtra[0] - n].why }] };
    if (used.length < n) return { ok: false, results: [{ n: 'Đủ các bước', ok: false, why: `Còn thiếu ${n - used.length} bước trong chuỗi.` }] };
    const group = (i) => { const g = arr(ex.free).findIndex((f) => f.includes(i)); return g < 0 ? 'i' + i : 'g' + g; };
    for (let i = 0; i < n; i++) {
      if (group(used[i]) !== group(i)) return { ok: false, at: i, results: [{ n: `Đúng tới bước ${i}`, ok: false, why: `Vị trí ${i + 1} chưa đúng: “${ex.items[used[i]]}”. ${arr(ex.why)[used[i]] || 'Bước này cần kết quả của một bước khác trước đó.'}` }] };
    }
    return { ok: true, results: [{ n: 'Đúng thứ tự', ok: true }] };
  };

  /* ---------- review: tìm dòng có vấn đề ---------- */
  G.review = function (ex, marked) {
    const max = ex.max ?? 2;
    const lines = new Set(marked);
    const found = ex.bugs.map((b) => b.at.some((l) => lines.has(l)));
    const neutral = new Set(ex.bugs.flatMap((b) => [...b.at, ...arr(b.near)]));
    const extra = [...lines].filter((l) => !neutral.has(l)).sort((a, b) => a - b);
    const nf = found.filter(Boolean).length;
    const results = [
      { n: `Tìm đủ ${ex.bugs.length} vấn đề`, ok: nf === ex.bugs.length, why: `Mới thấy ${nf}/${ex.bugs.length}. ${ex.bugs.filter((_, i) => !found[i]).slice(0, 1).map((b) => b.hint).join('')}` },
      { n: `Đánh dấu nhầm không quá ${max} dòng`, ok: extra.length <= max, why: `Bạn đánh dấu nhầm ${extra.length} dòng. Báo lỗi tràn lan trong review thật làm đồng nghiệp bỏ qua cả lỗi thật.` }
    ];
    return { ok: results.every((r) => r.ok), results, found, extra: extra.map((l) => ({ line: l, why: (ex.fine || {})[l] || 'Dòng này không có vấn đề đáng kể.' })) };
  };

  /* ---------- diagnose: đi từng bước; wrong = số lần chọn sai ---------- */
  G.diagnoseMax = (ex) => ex.max ?? Math.max(1, Math.floor(ex.steps.length / 3));
  G.diagnose = (ex, wrong) => { const max = G.diagnoseMax(ex); return { ok: wrong <= max, results: [{ n: `Kết luận đúng với tối đa ${max} lần chọn sai`, ok: wrong <= max, why: `Bạn chọn sai ${wrong} lần. Trong sự cố thật, mỗi bước sai là thêm thời gian hệ thống hỏng. Đọc lại phản hồi rồi làm lại từ đầu.` }] }; };

  /* ---------- classify ---------- */
  G.classify = function (ex, answers) {
    const results = ex.items.map((it, i) => ({ n: it.t, ok: answers[i] === it.a, empty: answers[i] == null, why: answers[i] == null ? 'Chưa chọn.' : it.why }));
    return { ok: results.every((r) => r.ok), results };
  };

  /* ---------- explain: bài viết ngắn có tiêu chí tự động + tự chấm ---------- */
  G.explain = function (ex, text) {
    const t = String(text || '').trim(), words = t ? t.split(/\s+/).length : 0, min = ex.min ?? 60;
    const results = [{ n: `Ít nhất ${min} từ`, ok: words >= min, why: `Mới có ${words} từ. Viết như đang giải thích cho đồng nghiệp chưa biết gì về việc này.` }];
    for (const r of ex.need) results.push({ n: r.n, ok: arr(r.has).some((re) => hit(re, t)), why: r.why });
    return { ok: results.every((r) => r.ok), results };
  };

  return G;
});
