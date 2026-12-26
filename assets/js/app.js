/* Điều hướng, sự kiện, tìm kiếm. Nội dung trang ở pages.js, bài tập ở practice.js, dữ liệu và tiến độ ở core.js. */
(function () {
  'use strict';
  const DP = window.DP;
  const { $, $$, esc, rich, PHASES, LABS } = DP;
  const P = DP.pages, main = $('#main');
  const narrow = () => matchMedia('(max-width: 1000px)').matches;
  DP.calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sideOpen = DP.store.read('devpath-side', true);
  DP.sideOpen = () => sideOpen && !narrow();
  let current = null;

  let toastTimer;
  const toast = (DP.toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200); });
  DP.onStorageError = () => { const b = $('#storeWarn'); if (b) b.hidden = false; };
  DP.onExternalChange = (k) => { if (k === 'progress') { DP.refreshNav(); if (!current?.player) render(true); } };

  /* ---------- Router ---------- */
  function parseHash() {
    const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
    return { parts: path.split('/').filter(Boolean), query: Object.fromEntries(new URLSearchParams(qs || '')) };
  }
  const ROUTES = { roadmap: P.roadmap, guide: P.guide, review: P.review, labs: P.labs, master: P.master, career: P.career, progress: P.progress };
  function render(keep) {
    const { parts, query } = parseHash();
    const [r, a, b, c] = parts;
    DP.dropPage(); DP.codeStore.length = 0;
    const page = (current = r === undefined ? P.home() : r === 'phase' ? P.phase(a, query) : r === 'learn' ? P.learn(a, b, c, query) : r === 'lab' ? P.lab(a) : r === 'exam' ? P.exam(a) : r === 'arena' ? P.arena(a, b) : r === 'kit' ? P.kit(a) : r === 'projects' ? P.projects(query) : ROUTES[r] ? ROUTES[r]() : P.notFound());
    const y = window.scrollY;
    document.body.dataset.route = page.player ? 'learn' : r || 'home';
    main.innerHTML = page.player ? page.html : `<div class="page">${page.html}</div>`;
    const nav = page.nav || { labs: 'arena' }[r] || r || 'home';
    $$('[data-nav]').forEach((x) => { if (x.dataset.nav === nav) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    document.title = page.title ? `${page.title} | DevPath` : 'DevPath: học backend bằng cách làm';
    closeMenu();
    window.scrollTo(0, keep ? y : 0);
    DP.refreshNav();
    page.after?.();
    if (!keep && render.ready) main.focus({ preventScroll: true });
    render.ready = true;
  }
  DP.render = () => render(true);
  DP.refreshNav = function () {
    const n = DP.due().length, o = DP.overall();
    $$('[data-due]').forEach((x) => { x.textContent = n > 99 ? '99+' : n || ''; x.hidden = !n; });
    $$('[data-overall]').forEach((x) => { x.textContent = `${o.done}/${o.total}`; });
  };
  DP.jump = (id) => requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.tagName === 'DETAILS') el.open = true;
    el.scrollIntoView({ block: 'start', behavior: DP.calm() ? 'auto' : 'smooth' });
  });
  const navigate = (href) => { if (location.hash === href) render(); else location.hash = href; };

  /* Gọi sau mỗi lần làm bài hoặc trả lời câu hỏi trong bài học */
  DP.afterAnswer = function (L) { const passed = DP.checkPass(L); P.refreshLesson(L, passed); DP.refreshNav(); if (passed) toast('Đã đạt bài này.'); };

  /* ---------- Sự kiện ---------- */
  main.addEventListener('change', (e) => {
    const cb = e.target.closest('input[type="checkbox"][data-id]');
    if (cb) { DP.set(cb.dataset.id, cb.checked ? Date.now() : null); cb.closest('.check').classList.toggle('is-done', cb.checked); DP.refreshNav(); return; }
    const imp = e.target.closest('[data-act="import"]');
    if (imp?.files[0]) {
      imp.files[0].text().then((t) => {
        const data = JSON.parse(t);
        if (DP.overall().done && !confirm('Nhập file sẽ thay tiến độ đang có trên trình duyệt này. Tiếp tục?')) return;
        DP.importData(data); render(); toast('Đã nhập tiến độ.');
      }).catch(() => toast('File không đọc được. Hãy chọn file .json đã xuất từ trang này.')).finally(() => { imp.value = ''; });
    }
  });
  main.addEventListener('click', (e) => {
    const opt = e.target.closest('.quiz-q[data-quiz] .opt');
    if (opt && !opt.disabled) return answer(opt);
    const copy = e.target.closest('[data-copy]');
    if (copy) return copyText(DP.codeStore[+copy.dataset.copy] || '', copy);
    const j = e.target.closest('[data-jump]');
    if (j) { e.preventDefault(); return DP.jump(j.dataset.jump); }
    const btn = e.target.closest('[data-act]');
    if (btn) ACT[btn.dataset.act]?.(btn);
  });
  const lessonOf = (key) => DP.lessonOf(key);
  function redrawQuiz(box) { const L = lessonOf(box.dataset.quiz), i = +box.dataset.i; const t = document.createElement('div'); t.innerHTML = P.quizItem(L, window.LESSON_CONTENT[L.id].quiz[i], i); const n = t.firstElementChild; box.replaceWith(n); return n; }
  function answer(opt) {
    const box = opt.closest('.quiz-q'), key = box.dataset.quiz, L = lessonOf(key), q = window.LESSON_CONTENT[L.id].quiz[+box.dataset.i];
    const a = +opt.dataset.opt, old = DP.get(key) || {}, ok = a === q.answer;
    // Giữ nguyên thứ tự lựa chọn đang hiện: chỉ tăng số lần sai khi người học bấm trả lời lại
    DP.set(key, { ...old, a, wrong: ok ? old.wrong : (old.wrong || 0) + 1 });
    const n = redrawQuiz(box);
    if (!ok && DP.passed(L.id)) DP.schedule(key, 1);
    ($('[data-act="quiz-again"]', n) || $('.quiz-t', n)).focus?.({ preventScroll: true });
    DP.afterAnswer(L);
  }
  const ACT = {
    'quiz-again'(b) { const box = b.closest('.quiz-q'), v = DP.get(box.dataset.quiz) || {}; DP.set(box.dataset.quiz, { x: (v.x || 0) + 1, wrong: v.wrong }); $('.opt', redrawQuiz(box)).focus({ preventScroll: true }); P.refreshLesson(lessonOf(box.dataset.quiz)); },
    'to-work'() { const L = current?.lesson; if (!L) return; const s = DP.lessonStatus(L); const el = DP.passed(L.id) ? $('#passBox') : s.exLeft ? $('#work') : $('.quiz-q:not(.is-right)') || $('#quiz'); el?.scrollIntoView({ block: 'start', behavior: DP.calm() ? 'auto' : 'smooth' }); },
    side() { const p = $('#player'), open = !p.classList.contains('side-open'); p.classList.toggle('side-open', open); $$('.pt [data-act="side"]').forEach((x) => x.setAttribute('aria-expanded', open)); if (!narrow()) { sideOpen = open; DP.store.write('devpath-side', open); } if (open && narrow()) $('.ps .icon-btn').focus(); else if (narrow()) $('.pt [data-act="side"]').focus(); },
    theme() { toggleTheme(); },
    retry() { render(true); },
    pace(b) { DP.store.write(DP.KEYS.pace, +b.dataset.h); render(true); $(`[data-act="pace"][data-h="${b.dataset.h}"]`)?.focus({ preventScroll: true }); },
    'play-video'(b) { const box = b.closest('.video'); box.insertAdjacentHTML('beforeend', `<div class="video-f"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.id)}?autoplay=1&rel=0" title="${esc(b.dataset.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`); b.remove(); },
    export() { const blob = new Blob([JSON.stringify(DP.exportData(), null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `devpath-${DP.today()}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Đã xuất file sao lưu.'); },
    reset() { if (confirm('Xoá toàn bộ tiến độ, bài đang viết và lịch ôn trên trình duyệt này? Không khôi phục được nếu chưa xuất file.')) { DP.resetAll(); render(); toast('Đã xoá.'); } }
  };
  document.addEventListener('keydown', (e) => {
    const r = e.target.closest?.('.pace [role="radio"]');
    if (r && /^Arrow/.test(e.key)) { e.preventDefault(); const all = $$('.pace [role="radio"]'); const n = all[(all.indexOf(r) + (/Right|Down/.test(e.key) ? 1 : -1) + all.length) % all.length]; ACT.pace(n); }
  });

  function copyText(text, btn) {
    const done = () => { btn.textContent = 'Đã chép'; setTimeout(() => { btn.textContent = 'Sao chép'; }, 1500); };
    const manual = () => { const ta = document.createElement('textarea'); ta.value = text; ta.className = 'sr-only'; document.body.append(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (x) { toast('Trình duyệt chặn sao chép. Hãy bôi đen rồi chép tay.'); } ta.remove(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, manual); else manual();
  }

  /* ---------- Giao diện sáng/tối, menu ---------- */
  function toggleTheme() {
    const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'), t = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('devpath-theme', t); } catch (e) { /* bị chặn lưu trữ thì chỉ đổi trong phiên này */ }
  }
  $('#themeBtn').addEventListener('click', toggleTheme);
  const menu = $('#nav'), scrim = $('#scrim'), menuBtn = $('#menuBtn');
  const openMenu = () => { menu.classList.add('open'); scrim.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); $('a', menu).focus(); };
  function closeMenu() { menu.classList.remove('open'); scrim.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => (menu.classList.contains('open') ? closeMenu() : openMenu()));
  scrim.addEventListener('click', closeMenu);
  $('#skip').addEventListener('click', (e) => { e.preventDefault(); ($('#playerContent') || main).focus(); });

  /* ---------- Tìm kiếm ---------- */
  const INDEX = [], add = (kind, title, sub, href, text) => INDEX.push({ kind, title, sub, href, text: DP.norm(`${title} ${text || ''}`), nt: DP.norm(title) });
  PHASES.forEach((p) => { add('Chương', p.title, `Chương ${p.num}`, `#/phase/${p.id}`, p.tag + ' ' + p.summary); p.lessons.forEach((l) => add('Bài', l.t, `Chương ${p.num}, ${l.part.t}`, l.href, l.d + ' ' + (l.info.do || ''))); });
  LABS.forEach((l) => add('Lab', l.title, `Chương ${DP.phase(l.phase).num}`, `#/lab/${l.id}`, l.goal));
  (window.KITS || []).forEach((k) => add('Thực chiến', k.t, k.file, `#/kit/${k.id}`, k.d));
  DP.PINDEX.arena.forEach((a) => add('Thực chiến', a.t, DP.TYPES[a.type], `#/arena/${a.p}/${a.id}`, a.sum));
  [['Hôm nay', '#/'], ['Lộ trình', '#/roadmap'], ['Ôn tập', '#/review'], ['Thực chiến', '#/arena'], ['Đích đến', '#/master'], ['Dự án', '#/projects'], ['Cách học', '#/guide'], ['Sự nghiệp', '#/career'], ['Tiến độ', '#/progress']].forEach(([t, h]) => add('Trang', t, '', h));
  const pal = $('#palette'), pin = $('#paletteInput'), pres = $('#paletteResults');
  let sel = 0, items = [], back = null;
  const openPal = () => { back = document.activeElement; pal.hidden = false; pin.value = ''; search(''); pin.focus(); };
  const closePal = (keepFocus) => { pal.hidden = true; if (!keepFocus) back?.focus?.(); };
  function search(q) {
    const w = DP.norm(q.trim()).split(/\s+/).filter(Boolean);
    items = w.length ? INDEX.map((x) => (w.every((t) => x.text.includes(t)) ? { x, s: w.reduce((a, t) => a + (x.nt.includes(t) ? 10 : 1), 0) + (x.nt.startsWith(w[0]) ? 5 : 0) } : null)).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 40).map((r) => r.x) : INDEX.filter((x) => x.kind === 'Trang' || x.kind === 'Chương');
    sel = 0;
    pres.innerHTML = items.map((x, i) => `<li role="option" id="opt${i}" aria-selected="${!i}"><a href="${x.href}" tabindex="-1"><span class="k">${esc(x.kind)}</span><span class="t">${esc(x.title)}</span><span class="s">${esc(x.sub)}</span></a></li>`).join('');
    $('#paletteEmpty').textContent = items.length ? '' : `Không có kết quả cho “${q}”. Thử từ ngắn hơn, ví dụ: docker, jwt, index.`;
    pin.setAttribute('aria-activedescendant', items.length ? 'opt0' : '');
  }
  const move = (d) => { if (!items.length) return; sel = (sel + d + items.length) % items.length; $$('li', pres).forEach((li, i) => li.setAttribute('aria-selected', i === sel)); $('#opt' + sel).scrollIntoView({ block: 'nearest' }); pin.setAttribute('aria-activedescendant', 'opt' + sel); };
  $('#searchBtn').addEventListener('click', openPal);
  pin.addEventListener('input', () => search(pin.value));
  pal.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Tab') e.preventDefault();
    else if (e.key === 'Enter' && items[sel]) { e.preventDefault(); closePal(true); navigate(items[sel].href); }
  });
  pal.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); closePal(true); navigate(a.getAttribute('href')); } else if (e.target === pal) closePal(); });
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (pal.hidden) openPal(); else closePal(); } else if (e.key === '/' && pal.hidden && !typing) { e.preventDefault(); openPal(); } else if (e.key === 'Escape') { if (!pal.hidden) closePal(); else if (menu.classList.contains('open')) { closeMenu(); menuBtn.focus(); } else if (narrow() && $('#player.side-open')) ACT.side(); }
  });

  window.addEventListener('hashchange', () => render());
  render();
})();
