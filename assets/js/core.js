/* Lõi: dữ liệu khóa học, tiến độ, ôn tập cách quãng. Không vẽ giao diện. Dùng chung qua window.DP. */
(function () {
  'use strict';
  const DP = (window.DP = {});
  const PHASES = window.PHASES || [];
  const PINDEX = window.PINDEX || { lessons: {}, chapters: {}, arena: [], labs: [] };
  const LABS = PINDEX.labs;

  /* ---------- Tiện ích ---------- */
  DP.$ = (sel, root = document) => root.querySelector(sel);
  DP.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (DP.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  DP.rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  DP.pad = (n) => String(n).padStart(2, '0');
  DP.norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const V = window.DEVPATH_VERSION ? `?v=${window.DEVPATH_VERSION}` : '';
  DP.asset = (path) => 'assets/' + path + V;

  /* ---------- Lưu trữ. Khoá cũ devpath-progress-v1 giữ nguyên, chỉ thêm khoá con ---------- */
  const KEYS = (DP.KEYS = { progress: 'devpath-progress-v1', review: 'devpath-review-v1', drafts: 'devpath-drafts-v1', log: 'devpath-log-v1', pace: 'devpath-pace' });
  let blocked = false;
  const store = (DP.store = {
    read(key, fallback) { try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) {
        if (!blocked) { blocked = true; DP.onStorageError?.(e); }
        return false;
      }
    }
  });
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const S = (DP.state = { progress: obj(store.read(KEYS.progress, {})), review: obj(store.read(KEYS.review, {})), drafts: obj(store.read(KEYS.drafts, {})), log: obj(store.read(KEYS.log, {})) });
  const save = (DP.save = (k) => store.write(KEYS[k], S[k]));
  // Tab khác vừa ghi thì nạp lại, để hai tab không ghi đè tiến độ của nhau
  window.addEventListener('storage', (e) => { const k = Object.keys(KEYS).find((x) => KEYS[x] === e.key); if (k && k in S) { S[k] = obj(store.read(KEYS[k], {})); DP.onExternalChange?.(k); } });

  DP.get = (id) => S.progress[id];
  DP.set = (id, v) => { if (v == null) delete S.progress[id]; else S.progress[id] = v; save('progress'); };
  DP.draft = (id, v) => { if (v === undefined) return S.drafts[id]; if (v === null) delete S.drafts[id]; else S.drafts[id] = v; save('drafts'); };

  /* ---------- Bài học theo thứ tự hiển thị. id vẫn theo vị trí trong dữ liệu nên không bao giờ lệch ---------- */
  const seq = (order, n) => (order && order.length === n ? order : Array.from({ length: n }, (_, i) => i));
  const LESSONS = (DP.LESSONS = []);
  const byId = {};
  PHASES.forEach((p, pi) => {
    p.num = DP.pad(pi);
    p.parts = seq(p.order, p.modules.length).map((mi, k) => {
      const m = p.modules[mi];
      const part = { p, m, mi, no: k + 1, t: m.t, lessons: [] };
      seq(m.order, m.topics.length).forEach((ti, j) => {
        const [t, d, f] = m.topics[ti];
        const L = { p, m, part, mi, ti, t, d, opt: !!(f && f.opt), no: `${k + 1}.${j + 1}`, id: `${p.id}.m${mi}.t${ti}`, href: `#/learn/${p.id}/${mi}/${ti}` };
        L.info = PINDEX.lessons[L.id] || {};
        part.lessons.push(L); byId[L.id] = L;
      });
      return part;
    });
    p.lessons = p.parts.flatMap((x) => x.lessons);
    p.core = p.lessons.filter((l) => !l.opt);
    p.info = PINDEX.chapters[p.id] || {};
  });
  // Đường học: phần có `after` cần kiến thức của chương sau nên được xếp ngay sau chương đó
  PHASES.forEach((p) => {
    p.parts.filter((x) => !x.m.after).forEach((x) => LESSONS.push(...x.lessons));
    PHASES.forEach((q) => q.parts.filter((x) => x.m.after === p.id).forEach((x) => LESSONS.push(...x.lessons)));
  });
  LESSONS.forEach((l, i) => { l.i = i; l.p.last = l; });
  DP.PHASES = PHASES; DP.LABS = LABS; DP.PINDEX = PINDEX;
  DP.lesson = (id) => byId[id];
  DP.phase = (id) => PHASES.find((p) => p.id === id);
  DP.lab = (id) => LABS.find((l) => l.id === id);
  DP.labsOf = (pid) => LABS.filter((l) => l.phase === pid);
  DP.TYPES = { code: 'Viết code', sql: 'Viết SQL', bash: 'Viết lệnh shell', write: 'Viết cấu hình', predict: 'Tự tính kết quả', order: 'Sắp xếp bước', review: 'Review code', diagnose: 'Xử lý sự cố', classify: 'Phân loại', explain: 'Viết giải thích' };

  /* ---------- Tiến độ. Chỉ `.pass` mới tính là hoàn thành; dấu tick cũ được giữ và hiện là "đã đọc" ---------- */
  DP.passed = (id) => !!S.progress[id + '.pass'];
  DP.read = (id) => !!S.progress[id];
  DP.started = (id) => Object.keys(S.progress).some((k) => k.startsWith(id + '.'));
  DP.stateOf = (L) => (DP.passed(L.id) ? 'pass' : startedSet().has(L.id) ? 'part' : DP.read(L.id) ? 'read' : 'new');
  let cacheKeys = null, cacheSet = null;
  function startedSet() {
    const ks = Object.keys(S.progress);
    if (cacheKeys !== ks.length || !cacheSet) { cacheKeys = ks.length; cacheSet = new Set(ks.map((k) => (/^(p\d\d\.m\d+\.t\d+)\.(q|e)\d+$/.exec(k) || [])[1]).filter(Boolean)); }
    return cacheSet;
  }
  const count = (list, f) => list.reduce((a, x) => a + (f(x) ? 1 : 0), 0);
  DP.examKey = (pid) => pid + '.exam';
  DP.examPassed = (pid) => !!S.progress[pid + '.exam']?.pass;
  DP.projKey = (pid, i) => `${pid}.proj.r${i}`;
  DP.chapter = function (p) {
    const total = p.core.length, done = count(p.core, (l) => DP.passed(l.id));
    const reqs = p.info.must || p.project?.reqs.length || 0;
    const rd = Array.from({ length: reqs }, (_, i) => DP.projKey(p.id, i)).filter(DP.read).length;
    const exam = DP.examPassed(p.id), project = reqs > 0 && rd === reqs;
    // Bài học chiếm 70%, bài kiểm tra chương 15%, dự án chương 15%
    const pct = Math.floor((total ? (done / total) * 70 : 0) + (exam ? 15 : 0) + (reqs ? (rd / reqs) * 15 : 0));
    return { done, total, exam, reqs, reqDone: rd, project, pct, complete: done === total && exam && project, read: count(p.core, (l) => !DP.passed(l.id) && DP.read(l.id)) };
  };
  DP.overall = function () {
    const core = LESSONS.filter((l) => !l.opt);
    const c = PHASES.map(DP.chapter);
    return { done: count(core, (l) => DP.passed(l.id)), total: core.length, exams: count(c, (x) => x.exam), projects: count(c, (x) => x.project), chapters: count(c, (x) => x.complete), pct: Math.floor(c.reduce((a, x) => a + x.pct, 0) / Math.max(1, c.length)) };
  };
  // Bài kế tiếp: bài bắt buộc đầu tiên chưa đạt, tính từ bài vừa đạt gần nhất nếu người học nhảy chương
  DP.nextLesson = function (p) {
    const pool = LESSONS.filter((l) => (!p || l.p === p) && !l.opt && !DP.passed(l.id));
    if (p || !pool.length) return pool[0] || null;
    let last = null, at = 0;
    for (const l of LESSONS) { const t = +S.progress[l.id + '.pass'] || 0; if (t > at) { at = t; last = l; } }
    return (last && pool.find((l) => l.i > last.i)) || pool[0];
  };

  /* ---------- Nhật ký theo ngày (để biết tuần này đã học tới đâu) ---------- */
  const DAY = 864e5;
  DP.today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${DP.pad(d.getMonth() + 1)}-${DP.pad(d.getDate())}`; };
  DP.logAdd = (k) => { const d = DP.today(); const e = (S.log[d] = S.log[d] || {}); e[k] = (e[k] || 0) + 1; save('log'); };
  DP.week = function () {
    const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const out = { p: 0, r: 0, e: 0, days: [] };
    for (let i = 0; i < 7; i++) { const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i); const e = S.log[DP.today(+d)] || {}; out.p += e.p || 0; out.r += e.r || 0; out.e += e.e || 0; out.days.push({ on: !!(e.p || e.r || e.e), today: DP.today(+d) === DP.today(), future: d > now }); }
    return out;
  };

  /* ---------- Ôn cách quãng: 1, 3, 7, 16, 35, 90 ngày. Sai thì quay về 1 ngày ----------
   * Khoá: "<id bài>.q<i>" là câu hỏi, "<id bài>.e<i>" là bài tập phải làm lại (đã xem lời giải) */
  DP.STEPS = [1, 3, 7, 16, 35, 90];
  const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
  const dueIn = (n) => startOfDay(Date.now()) + n * DAY;
  DP.schedule = (key, days = 1, keep = false) => { if (keep && S.review[key]) return; const o = S.review[key] || {}; S.review[key] = { s: 0, due: dueIn(days), n: o.n || 0, x: o.x || 0 }; save('review'); };
  DP.answered = function (key, ok) {
    const r = S.review[key] || { s: 0, n: 0, x: 0 };
    r.n = (r.n || 0) + 1;
    if (ok) { r.s = Math.min((r.s || 0) + 1, DP.STEPS.length - 1); r.due = dueIn(DP.STEPS[r.s]); } else { r.s = 0; r.x = (r.x || 0) + 1; r.due = dueIn(1); }
    S.review[key] = r; save('review'); DP.logAdd('r');
    return r;
  };
  DP.unschedule = (key) => { delete S.review[key]; save('review'); };
  const lessonOf = (DP.lessonOf = (key) => byId[(/^p\d\d\.m\d+\.t\d+/.exec(key) || [])[0]]);
  // Câu hay sai lên trước; trong cùng mức thì trộn chương để không đoán được chủ đề
  DP.due = function () {
    const now = Date.now();
    const list = Object.entries(S.review).filter(([k, r]) => r && r.due <= now && (lessonOf(k) || /^p\d\d\.x\d+$/.test(k))).map(([k, r]) => ({ k, r }));
    const h = (s) => { let x = 7; for (const c of s + DP.today()) x = (Math.imul(x, 31) + c.charCodeAt(0)) >>> 0; return x; };
    return list.sort((a, b) => (b.r.x || 0) - (a.r.x || 0) || h(a.k) - h(b.k));
  };
  DP.nextDue = () => { const a = Object.values(S.review).map((r) => r.due).filter((d) => d > Date.now()); return a.length ? Math.min(...a) : null; };

  /* ---------- Còn yếu phần nào: tính từ câu sai, bài làm nhiều lần, lời giải đã xem ---------- */
  DP.weak = function (limit = 5) {
    const m = new Map();
    const add = (id, w, why) => { const L = byId[id]; if (!L) return; const o = m.get(id) || { L, w: 0, why: new Set() }; o.w += w; o.why.add(why); m.set(id, o); };
    for (const [k, v] of Object.entries(S.progress)) {
      const g = /^(p\d\d\.m\d+\.t\d+)\.(q|e)(\d+)$/.exec(k);
      if (!g || !v || typeof v !== 'object') continue;
      if (g[2] === 'q' && v.wrong) add(g[1], v.wrong, 'trả lời sai trong bài');
      if (g[2] === 'e' && v.seen && !v.redo) add(g[1], 3, 'nên làm lại bài tập');
      if (g[2] === 'e' && !v.ok && v.n >= 3) add(g[1], 3, 'chưa làm được bài tập');
    }
    for (const [k, r] of Object.entries(S.review)) if (r.x) { const L = lessonOf(k); if (L) add(L.id, r.x * 2 - Math.min(r.s || 0, 3), 'ôn lại vẫn sai'); }
    for (const p of PHASES) (S.progress[p.id + '.exam']?.miss || []).forEach((id) => add(id, 2, 'sai trong bài kiểm tra chương'));
    return [...m.values()].filter((o) => o.w >= 2).sort((a, b) => b.w - a.w).slice(0, limit).map((o) => ({ L: o.L, why: [...o.why] }));
  };

  /* ---------- Nạp nội dung theo chương ---------- */
  window.LESSON_CONTENT = window.LESSON_CONTENT || {};
  window.PRACTICE = window.PRACTICE || {};
  const loads = {};
  DP.script = (src) => (loads[src] = loads[src] || new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = DP.asset(src); s.async = false;
    s.onload = () => ok(true);
    s.onerror = () => { delete loads[src]; s.remove(); no(new Error('Không tải được ' + src)); };
    document.head.appendChild(s);
  }));
  DP.loadLessons = (pid) => DP.script(`js/data/lessons/${pid}.js`);
  DP.loadPractice = (pid) => Promise.all((PINDEX.files?.[pid] || [pid]).map((f) => DP.script(`js/data/practice/${f}.js`)));
  DP.loadLab = (id) => DP.script(`js/data/labs/${id}.js`).then(() => window.LAB_CONTENT[id]);
  DP.loadChapter = (pid) => Promise.all([DP.loadLessons(pid), DP.loadPractice(pid)]);
  DP.chapterReady = (pid) => !!window.LESSON_CONTENT[DP.phase(pid)?.lessons[0]?.id] && !!window.PRACTICE[pid];

  /* Đạt bài học = qua mọi bài tập và trả lời đúng mọi câu hỏi */
  DP.lessonStatus = function (L) {
    const c = window.LESSON_CONTENT[L.id] || {}, x = window.PRACTICE[L.id] || {};
    const ex = (x.ex || []).map((_, i) => !!S.progress[`${L.id}.e${i}`]?.ok);
    const quiz = (c.quiz || []).map((q, i) => { const v = S.progress[`${L.id}.q${i}`]; return v == null || v.a == null ? null : v.a === q.answer; });
    return { ex, quiz, exLeft: ex.filter((v) => !v).length, quizLeft: quiz.filter((v) => v !== true).length, ready: (ex.length + quiz.length) > 0 && ex.every(Boolean) && quiz.every((v) => v === true) };
  };
  DP.checkPass = function (L) {
    if (DP.passed(L.id)) return false;
    const st = DP.lessonStatus(L);
    if (!st.ready) return false;
    DP.set(L.id + '.pass', Date.now());
    DP.logAdd('p');
    st.quiz.forEach((_, i) => DP.schedule(`${L.id}.q${i}`, S.progress[`${L.id}.q${i}`]?.wrong ? 1 : 2, true));
    st.ex.forEach((_, i) => { const v = S.progress[`${L.id}.e${i}`]; if (v?.seen && !v.redo) DP.schedule(`${L.id}.e${i}`, 3, true); });
    return true;
  };

  /* ---------- Mã hoàn thành do kit in ra ---------- */
  DP.checkCode = function (kit, input) {
    const m = /^([a-z0-9]+)-([a-z0-9]{4})-([a-z0-9]+)$/i.exec(String(input).trim());
    if (!m || m[1].toUpperCase() !== kit.toUpperCase()) return false;
    let h = 2166136261;
    for (const c of `${m[1].toUpperCase()}|${m[2].toLowerCase()}|devpath`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36) === m[3].toLowerCase();
  };

  /* ---------- Xuất, nhập: gồm mọi khoá để chuyển máy không mất gì ---------- */
  DP.exportData = () => ({ app: 'devpath', version: 2, exportedAt: new Date().toISOString(), progress: S.progress, review: S.review, drafts: S.drafts, log: S.log });
  DP.importData = function (data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('bad');
    const p = data.progress && typeof data.progress === 'object' ? data.progress : data.app ? null : data;
    if (!p || Array.isArray(p) || !Object.keys(p).every((k) => /^[\w.-]+$/.test(k))) throw new Error('bad');
    S.progress = p; save('progress');
    for (const k of ['review', 'drafts', 'log']) if (data[k]) { S[k] = obj(data[k]); save(k); }
    cacheKeys = null;
  };
  DP.resetAll = () => { for (const k of ['progress', 'review', 'drafts', 'log']) { S[k] = {}; save(k); } cacheKeys = null; };

  // Xáo trộn cố định theo hạt giống, để vị trí đáp án không đổi khi vẽ lại trang
  DP.shuffled = function (n, seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    const idx = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  };
})();
