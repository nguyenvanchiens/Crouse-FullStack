/* Giao diện bài tập: DP.practice.mount(el, ex, { id, onResult }) cho cả 10 loại bài. */
(function () {
  'use strict';
  const DP = window.DP;
  const { $, $$, esc, rich } = DP;
  const EDITOR = { code: 1, sql: 1, bash: 1, write: 1 };
  const RUN = { code: 'Chạy và chấm', sql: 'Chạy và chấm', bash: 'Chạy và chấm', write: 'Kiểm tra', predict: 'Kiểm tra', order: 'Kiểm tra', review: 'Nộp phần review', classify: 'Kiểm tra', explain: 'Kiểm tra bài viết' };
  const TICK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CROSS = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const SEE_AFTER = 3; // số lần chấm chưa đạt trước khi được xem lời giải

  const code = (c) => DP.codeBlock({ lang: c.lang, file: c.file || c.t, src: c.src });
  const paras = (a) => a.map((x) => `<p>${rich(x)}</p>`).join('');
  const lines = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>');

  function table(t, caption) {
    if (!t) return '';
    const cell = (v) => (v == null ? '<i class="null">NULL</i>' : esc(v));
    return `<div class="tbl" tabindex="0" role="region" aria-label="${esc(caption)}"><table><caption>${esc(caption)}${t.total > t.rows.length ? ` (${t.rows.length}/${t.total} dòng đầu)` : ` (${t.total} dòng)`}</caption><thead><tr>${t.cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((v) => `<td>${cell(v)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${t.cols.length}">Không có dòng nào</td></tr>`}</tbody></table></div>`;
  }

  /* Tiêu chí hiện trước khi làm để người học biết thế nào là đạt */
  function criteria(ex) {
    if (ex.type === 'code') return [...(ex.lang !== 'js' ? ['TypeScript strict không báo lỗi'] : []), ...(ex.types || []).map((t) => t.n), ...ex.tests.map((t) => t.n)];
    if (ex.type === 'sql' || ex.type === 'bash') return ex.checks.map((c) => c.n);
    if (ex.type === 'write') return [...(ex.lang === 'yaml' || ex.lang === 'json' ? [ex.lang.toUpperCase() + ' hợp lệ'] : []), ...ex.rules.map((r) => r.n)];
    if (ex.type === 'explain') return [`Ít nhất ${ex.min ?? 60} từ`, ...ex.need.map((r) => r.n)];
    return null;
  }

  function mount(el, ex, opt) {
    const id = opt.id, key = opt.key || id;
    const saved = () => DP.get(key) || {};
    const put = (o) => { if (!opt.ephemeral) DP.set(key, { ...saved(), ...o }); };
    let hint = 0, busy = false, api = null, tries = 0;
    const st = saved();
    const crit = criteria(ex);
    const redo = !!opt.redo;

    el.className = 'ex' + (st.ok && !redo ? ' is-pass' : '');
    el.innerHTML = `
      <header class="ex-head">
        <p class="ex-kind">${esc(DP.TYPES[ex.type])}<span class="ex-state" data-state>${st.ok && !redo ? TICK + 'Đã đạt' : ''}</span></p>
        <h3 id="${id}-t" tabindex="-1">${rich(ex.t)}</h3>
        <div class="ex-task">${paras(ex.task)}</div>
      </header>
      ${ex.evidence ? ex.evidence.map(code).join('') : ''}
      ${ex.type === 'sql' ? `<details class="ex-schema"><summary>Dữ liệu có sẵn (schema)</summary>${code({ lang: 'sql', file: 'schema.sql', src: ex.schema })}</details>` : ''}
      ${ex.type === 'bash' && ex.files ? Object.entries(ex.files).map(([f, s]) => `<details class="ex-schema"><summary>File có sẵn: <code>${esc(f)}</code></summary>${code({ lang: 'text', file: f, src: s })}</details>`).join('') : ''}
      ${crit ? `<div class="ex-crit"><p class="ex-sub">Đạt khi</p><ol>${crit.map((n) => `<li><span class="ci" aria-hidden="true"></span><span class="ct">${rich(n)}</span></li>`).join('')}</ol></div>` : ''}
      <div class="ex-body"></div>
      ${ex.type === 'diagnose' ? '' : `<div class="ex-actions">
        <button type="button" class="btn btn-primary" data-x="run">${RUN[ex.type]}</button>
        ${EDITOR[ex.type] ? '<kbd class="ex-kbd">Ctrl Enter</kbd>' : ''}
        ${ex.hints?.length ? `<button type="button" class="btn btn-quiet" data-x="hint">Gợi ý <span data-hn>0/${ex.hints.length}</span></button>` : ''}
        ${EDITOR[ex.type] || ex.type === 'explain' ? '<button type="button" class="btn btn-quiet" data-x="reset">Làm lại từ đầu</button>' : ''}
        <button type="button" class="btn btn-quiet" data-x="solution" ${st.ok ? '' : 'hidden'}>Xem lời giải mẫu</button>
      </div>`}
      <div class="ex-hints" aria-live="polite"></div>
      <div class="ex-out" role="status" aria-live="polite"></div>
      <div class="ex-sol"></div>`;
    const body = $('.ex-body', el), out = $('.ex-out', el);
    const btn = (n) => $(`[data-x="${n}"]`, el);

    /* ---------- Kết quả ---------- */
    function paint(results) {
      const lis = $$('.ex-crit li', el);
      if (!lis.length) return;
      lis.forEach((li) => { li.className = ''; $('.ci', li).innerHTML = ''; });
      results.forEach((r) => { const li = lis.find((x, i) => crit[i] === r.n && !x.className); if (li) { li.className = r.ok ? 'ok' : r.skip ? 'skip' : 'no'; $('.ci', li).innerHTML = r.ok ? TICK : r.skip ? '' : CROSS; } });
    }
    function report(r) {
      const bad = r.results.filter((x) => !x.ok), good = r.results.length - bad.length;
      const shown = bad.filter((x) => !x.skip);
      if (r.ok) return `<p class="verdict ok">${TICK}Đạt. ${ex.after ? '' : 'Bài làm qua hết tiêu chí.'}</p>${ex.after ? `<p class="ex-after">${rich(ex.after)}</p>` : ''}`;
      return `<p class="verdict no">Chưa đạt${r.results.length > 1 ? `, qua ${good}/${r.results.length} tiêu chí` : ''}.</p>
        ${shown.slice(0, 3).map((x, i) => `<div class="fb ${i ? '' : 'first'}"><p class="fb-n">${CROSS}<span>${rich(x.n)}${x.line ? ` <span class="fb-line">dòng ${x.line}</span>` : ''}</span></p>${x.got ? `<p class="fb-got">${lines(x.got)}</p>` : ''}${x.why ? `<p>${lines(x.why)}</p>` : ''}</div>`).join('')}
        ${shown.length > 3 ? `<p class="muted">Còn ${shown.length - 3} tiêu chí chưa đạt. Sửa các mục trên trước, nhiều khi chúng cùng một nguyên nhân.</p>` : ''}`;
    }
    function finish(r, extra = '') {
      tries++;
      const first = !saved().ok;
      if (r.ok) put({ ok: Date.now(), n: (st.n || 0) + tries, ...(redo ? { redo: Date.now() } : {}) });
      else if (first) put({ n: (st.n || 0) + tries });
      paint(r.results);
      out.innerHTML = report(r) + extra;
      DP.highlight?.(out);
      el.classList.toggle('is-pass', !!r.ok || (!redo && !!saved().ok));
      if (r.ok) $('[data-state]', el).innerHTML = TICK + 'Đã đạt';
      const sb = btn('solution');
      if (sb && (r.ok || saved().ok || (st.n || 0) + tries >= SEE_AFTER)) sb.hidden = false;
      opt.onResult?.(!!r.ok);
    }
    async function run() {
      if (busy) return;
      busy = true;
      const b = btn('run'), label = b.textContent;
      b.disabled = true; b.textContent = 'Đang chấm…';
      const slow = setTimeout(() => { out.innerHTML = `<p class="ex-load">Đang tải bộ chấm. Lần đầu có thể mất vài giây, các lần sau chạy ngay.<span class="load-bar"><span></span></span></p>`; }, 700);
      const prog = (p) => { const s = $('.load-bar span', out); if (s) s.style.width = Math.round(p * 100) + '%'; };
      try { await api.grade(prog); } catch (e) {
        clearTimeout(slow);
        out.innerHTML = `<p class="verdict no">Không chấm được.</p><p>${esc(e.message)}</p>`;
      }
      clearTimeout(slow);
      if (document.contains(b)) { b.disabled = false; b.textContent = label; }
      busy = false;
    }

    /* ---------- Lời giải ---------- */
    function solution() {
      if (EDITOR[ex.type]) return code({ lang: ex.type === 'code' ? (ex.lang === 'js' ? 'javascript' : 'typescript') : ex.type === 'write' ? ex.lang : ex.type, file: 'Lời giải mẫu', src: ex.solution });
      if (ex.type === 'predict') return `<ol class="sol-list">${ex.ask.map((q) => `<li><p>${rich(q.q)}</p><p><strong>${rich(String(q.a))}</strong>. ${rich(q.why)}</p></li>`).join('')}</ol>`;
      if (ex.type === 'order') return `<ol class="sol-list">${ex.items.map((t, i) => `<li><p>${rich(t)}</p><p class="muted">${rich(ex.why[i])}</p></li>`).join('')}</ol>`;
      if (ex.type === 'review') return `<ol class="sol-list">${ex.bugs.map((b) => `<li><p><strong>Dòng ${b.at.join(', ')}: ${rich(b.t)}</strong></p><p>${rich(b.why)}</p><p>Cách sửa: ${rich(b.fix)}</p></li>`).join('')}</ol>`;
      if (ex.type === 'classify') return `<ol class="sol-list">${ex.items.map((it) => `<li><p>${rich(it.t)}</p><p><strong>${rich(ex.buckets[it.a])}</strong>. ${rich(it.why)}</p></li>`).join('')}</ol>`;
      if (ex.type === 'explain') return `<div class="sample">${ex.sample.split('\n').filter((x) => x.trim()).map((x) => `<p>${rich(x)}</p>`).join('')}</div>`;
      return '';
    }
    function showSolution() {
      const box = $('.ex-sol', el);
      if (box.innerHTML) { box.innerHTML = ''; btn('solution').textContent = 'Xem lời giải mẫu'; return; }
      if (!saved().ok && !opt.ephemeral) put({ seen: Date.now() });
      box.innerHTML = `<p class="ex-sub">Lời giải mẫu</p>${!saved().ok ? '<p class="muted">Đọc hiểu rồi đóng lại và tự viết. Bài này sẽ quay lại trong phần Ôn tập sau 3 ngày để bạn làm lần nữa.</p>' : ''}${solution()}`;
      btn('solution').textContent = 'Ẩn lời giải mẫu';
      DP.highlight?.(box);
    }

    api = BODY[ex.type]({ ex, id, body, el, out, finish, opt, run, initial: redo ? undefined : DP.draft(key), save: (v) => { if (!opt.ephemeral) DP.draft(key, v); }, saved });

    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-x]');
      if (!b || !el.contains(b)) return;
      if (b.dataset.x === 'run') run();
      if (b.dataset.x === 'hint') { if (hint < ex.hints.length) { $('.ex-hints', el).insertAdjacentHTML('beforeend', `<p class="hint"><strong>Gợi ý ${hint + 1}.</strong> ${rich(ex.hints[hint])}</p>`); hint++; $('[data-hn]', b).textContent = `${hint}/${ex.hints.length}`; b.disabled = hint >= ex.hints.length; put({ h: Math.max(saved().h || 0, hint) }); } }
      if (b.dataset.x === 'reset') { if (confirm('Xoá bài đang làm và quay về nội dung ban đầu?')) { DP.draft(key, null); api.reset(); out.innerHTML = ''; paint([]); } }
      if (b.dataset.x === 'solution') showSolution();
    });
    return { destroy: () => api.destroy?.() };
  }

  /* ---------- Phần thân của từng loại bài ---------- */
  const BODY = {};
  function editorBody(o, lang) {
    const { ex, id, body, run } = o;
    const start = ex.starter || '';
    const label = `Bài làm: ${ex.t}`;
    body.innerHTML = `<div class="ed"><div class="ed-bar"><span>${esc(ex.file || { ts: 'bai-lam.ts', js: 'bai-lam.js', sql: 'query.sql', bash: 'script.sh' }[lang] || lang)}</span></div><div class="ed-host" id="${id}-ed"></div></div>`;
    const host = $('.ed-host', body);
    let ed = null, t = null;
    const onChange = (v) => { clearTimeout(t); t = setTimeout(() => o.save(v), 400); };
    host.innerHTML = '<p class="ed-wait">Đang mở ô soạn code…</p>';
    const ready = DP.script('vendor/codemirror.js').then(() => {
      if (!document.contains(host)) return;
      host.innerHTML = '';
      ed = window.DPEditorLib.create({ parent: host, doc: o.initial ?? start, lang, label, onChange, onRun: run });
    }).catch(() => {
      // Không tải được editor thì vẫn làm bài được bằng ô nhập thường
      host.innerHTML = `<textarea class="ed-plain" spellcheck="false" autocapitalize="off" aria-label="${esc(label)}"></textarea>`;
      const ta = $('textarea', host); ta.value = o.initial ?? start; ta.addEventListener('input', () => onChange(ta.value));
      ed = { get: () => ta.value, set: (s) => { ta.value = s; }, mark() {}, focus: () => ta.focus(), destroy() {} };
    });
    return { ready, get: () => ed.get(), mark: (l) => ed.mark(l || []), reset: () => { ed.set(start); ed.mark([]); clearTimeout(t); o.save(null); }, destroy: () => ed?.destroy() };
  }
  BODY.code = (o) => {
    const ed = editorBody(o, o.ex.lang === 'js' ? 'js' : 'ts');
    return { ...ed, async grade() {
      await ed.ready; const src = ed.get(); o.save(src);
      const r = await DP.engine.code(o.ex, src);
      ed.mark(r.ok ? [] : r.lines);
      o.finish(r, r.logs?.length ? `<details class="ex-log" ${r.ok ? '' : 'open'}><summary>console.log (${r.logs.length} dòng)</summary><pre tabindex="0">${esc(r.logs.join('\n'))}</pre></details>` : '');
    } };
  };
  BODY.sql = (o) => {
    const ed = editorBody(o, 'sql');
    const wantsTable = o.ex.checks.some((c) => c.same);
    if (wantsTable) {
      o.body.insertAdjacentHTML('beforeend', '<details class="ex-schema" data-expect><summary>Xem kết quả mong đợi</summary><div><p class="muted">Đang chạy…</p></div></details>');
      const d = $('[data-expect]', o.body); let done = false;
      d.addEventListener('toggle', async () => {
        if (!d.open || done) return; done = true;
        const box = $('div', d);
        try { box.innerHTML = table(await DP.engine.expected(o.ex, o.id + ':x'), 'Kết quả mong đợi'); } catch (e) { done = false; box.innerHTML = `<p>${esc(e.message)}</p>`; }
      });
    }
    return { ...ed, async grade(prog) {
      await ed.ready; const src = ed.get(); o.save(src);
      const r = await DP.engine.sql(o.ex, src, o.id, prog);
      ed.mark(r.lines);
      o.finish(r, r.table ? table(r.table, 'Kết quả câu lệnh của bạn') : '');
    } };
  };
  BODY.bash = (o) => {
    const ed = editorBody(o, 'bash');
    return { ...ed, async grade() {
      await ed.ready; const src = ed.get(); o.save(src);
      const r = await DP.engine.bash(o.ex, src);
      const txt = [r.stdout, r.stderr].filter(Boolean).join('');
      o.finish(r, r.stdout != null ? `<div class="ex-log"><p class="ex-sub">Kết quả khi chạy${r.exitCode ? ` (mã thoát ${r.exitCode})` : ''}</p><pre tabindex="0">${esc(txt.slice(0, 4000) || '(không in ra gì)')}</pre></div>` : '');
    } };
  };
  BODY.write = (o) => {
    const ed = editorBody(o, o.ex.lang);
    return { ...ed, async grade() {
      await ed.ready; const src = ed.get(); o.save(src);
      const r = await DP.engine.plain('write', o.ex, src);
      ed.mark(r.ok ? [] : r.results.filter((x) => x.line).map((x) => x.line));
      o.finish(r);
    } };
  };
  BODY.predict = (o) => {
    const v = Array.isArray(o.initial) ? o.initial : [];
    const { ex, id, body } = o;
    const kind = (q) => q.kind || (typeof q.a === 'number' ? 'num' : 'text');
    body.innerHTML = `${ex.code ? code(ex.code) : ''}<ol class="asks">${ex.ask.map((q, i) => `<li class="ask"><label for="${id}-a${i}">${rich(q.q)}</label>
      ${String(q.a).includes('\n') || (kind(q) === 'seq' && String(q.a).length > 40) ? `<textarea id="${id}-a${i}" rows="${Math.min(8, String(q.a).split('\n').length + 1)}" spellcheck="false" autocapitalize="off">${esc(v[i] || '')}</textarea>` : `<input id="${id}-a${i}" type="text" ${kind(q) === 'num' ? 'inputmode="decimal"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(v[i] || '')}">`}
      <p class="ask-fb" aria-live="polite"></p></li>`).join('')}</ol>`;
    const inputs = $$('input, textarea', body);
    body.addEventListener('input', () => o.save(inputs.map((x) => x.value)));
    body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); o.run(); } });
    return { async grade() {
      const r = await DP.engine.plain('predict', ex, inputs.map((x) => x.value));
      r.results.forEach((x, i) => { const li = $$('.ask', body)[i]; li.className = 'ask ' + (x.ok ? 'ok' : 'no'); $('.ask-fb', li).innerHTML = x.ok ? `${TICK}<span>${rich(x.note || 'Đúng.')}</span>` : `${CROSS}<span>${rich(x.why)}</span>`; });
      o.finish({ ok: r.ok, results: r.ok ? r.results : r.results.map((x) => ({ ...x, skip: true })) });
    } };
  };
  BODY.order = (o) => {
    const { ex, id, body } = o;
    const all = [...ex.items, ...(ex.extra || []).map((x) => x.t)];
    const view = DP.shuffled(all.length, id + 'o');
    let pick = Array.isArray(o.initial) ? o.initial.filter((x) => x < all.length) : [];
    let bad = null;
    function draw(focus) {
      body.innerHTML = `<div class="ord"><div><p class="ex-sub">Các bước chưa xếp</p><ul class="ord-pool">${view.filter((i) => !pick.includes(i)).map((i) => `<li><button type="button" data-add="${i}">${rich(all[i])}</button></li>`).join('') || '<li class="muted">Đã dùng hết. Nếu có bước thừa, bỏ nó ra khỏi danh sách bên dưới.</li>'}</ul></div>
        <div><p class="ex-sub">Thứ tự của bạn</p><ol class="ord-list">${pick.map((i, k) => `<li class="${bad === k ? 'no' : ''}"><span>${rich(all[i])}</span><span class="ord-btns"><button type="button" data-up="${k}" aria-label="Đưa lên: ${esc(all[i])}" ${k ? '' : 'disabled'}>↑</button><button type="button" data-down="${k}" aria-label="Đưa xuống: ${esc(all[i])}" ${k < pick.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-del="${k}" aria-label="Bỏ ra: ${esc(all[i])}">✕</button></span></li>`).join('') || '<li class="muted empty">Bấm vào bước đầu tiên ở danh sách trên.</li>'}</ol></div></div>`;
      if (focus) ($(focus, body) || $('[data-add]', body) || $('[data-del]', body))?.focus();
    }
    draw();
    body.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset; bad = null; let f;
      if (d.add != null) { pick.push(+d.add); f = '[data-add]'; }
      if (d.del != null) { pick.splice(+d.del, 1); f = `[data-del="${Math.max(0, +d.del - 1)}"]`; }
      if (d.up != null) { const k = +d.up; [pick[k - 1], pick[k]] = [pick[k], pick[k - 1]]; f = `[data-up="${k - 1}"]:not(:disabled), [data-down="${k - 1}"]`; }
      if (d.down != null) { const k = +d.down; [pick[k + 1], pick[k]] = [pick[k], pick[k + 1]]; f = `[data-down="${k + 1}"]:not(:disabled), [data-up="${k + 1}"]`; }
      o.save(pick); draw(f);
    });
    return { async grade() { const r = await DP.engine.plain('order', ex, pick); bad = r.at ?? null; draw(); o.finish(r); } };
  };
  BODY.review = (o) => {
    const { ex, body } = o;
    const src = ex.code.src.split('\n');
    const marked = new Set(Array.isArray(o.initial) ? o.initial : []);
    body.innerHTML = `<p class="ex-sub">Bấm vào dòng có vấn đề, bấm lần nữa để bỏ. <span data-n></span></p><div class="rv" role="group" aria-label="Code cần review">${ex.code.file ? `<div class="ed-bar"><span>${esc(ex.code.file)}</span></div>` : ''}<div class="rv-scroll">${src.map((l, i) => (l.trim() ? `<button type="button" class="rv-l" data-l="${i + 1}" aria-pressed="false"><span class="rv-n">${i + 1}</span><code>${esc(l)}</code></button>` : `<span class="rv-l blank"><span class="rv-n">${i + 1}</span></span>`)).join('')}</div></div><div class="rv-notes" aria-live="polite"></div>`;
    const draw = () => { $$('.rv-l[data-l]', body).forEach((b) => b.setAttribute('aria-pressed', marked.has(+b.dataset.l))); $('[data-n]', body).textContent = marked.size ? `Đang chọn ${marked.size} dòng.` : ''; };
    draw();
    body.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b) return; const l = +b.dataset.l; if (marked.has(l)) marked.delete(l); else marked.add(l); o.save([...marked]); b.classList.remove('hit', 'miss'); draw(); });
    return { async grade() {
      const r = await DP.engine.plain('review', ex, [...marked]);
      $$('.rv-l[data-l]', body).forEach((b) => { const l = +b.dataset.l, k = ex.bugs.findIndex((x) => x.at.includes(l)); b.classList.toggle('hit', marked.has(l) && k >= 0); b.classList.toggle('miss', r.extra.some((x) => x.line === l)); });
      $('.rv-notes', body).innerHTML = [...ex.bugs.filter((_, i) => r.found[i]).map((b) => `<div class="fb good"><p class="fb-n">${TICK}<span>Dòng ${b.at.join(', ')}: ${rich(b.t)}</span></p><p>${rich(b.why)}</p><p>Cách sửa: ${rich(b.fix)}</p></div>`), ...r.extra.map((x) => `<div class="fb"><p class="fb-n">${CROSS}<span>Dòng ${x.line} không phải lỗi cần báo</span></p><p>${rich(x.why)}</p></div>`)].join('');
      o.finish(r);
    } };
  };
  BODY.classify = (o) => {
    const { ex, id, body } = o;
    const ans = Array.isArray(o.initial) ? o.initial.slice() : [];
    body.innerHTML = `<ol class="cls">${ex.items.map((it, i) => `<li><fieldset><legend>${rich(it.t)}</legend><div class="cls-opts">${ex.buckets.map((b, k) => `<label><input type="radio" name="${id}-c${i}" value="${k}" ${ans[i] === k ? 'checked' : ''}><span>${rich(b)}</span></label>`).join('')}</div><p class="ask-fb" aria-live="polite"></p></fieldset></li>`).join('')}</ol>`;
    body.addEventListener('change', (e) => { const i = +e.target.name.split('-c').pop(); ans[i] = +e.target.value; o.save(ans); $$('.cls > li', body)[i].className = ''; $$('.ask-fb', body)[i].innerHTML = ''; });
    return { async grade() {
      const r = await DP.engine.plain('classify', ex, ex.items.map((_, i) => ans[i]));
      r.results.forEach((x, i) => { $$('.cls > li', body)[i].className = x.ok ? 'ok' : 'no'; $$('.ask-fb', body)[i].innerHTML = x.ok ? `${TICK}<span>${rich(ex.items[i].why)}</span>` : x.empty ? `${CROSS}<span>Chưa chọn.</span>` : `${CROSS}<span>Chưa đúng. ${rich(x.why)}</span>`; });
      if (!o.opt.ephemeral && !o.saved().ok && r.results.filter((x) => !x.ok && !x.empty).length * 3 >= ex.items.length) DP.set(o.opt.key || id, { ...o.saved(), seen: Date.now() });
      o.finish({ ok: r.ok, results: r.results.map((x) => ({ ...x, skip: !x.ok })) });
    } };
  };
  BODY.explain = (o) => {
    const { ex, id, body } = o;
    body.innerHTML = `<label class="ex-sub" for="${id}-w">Bài viết của bạn</label><textarea id="${id}-w" class="write" rows="10">${esc(o.initial || '')}</textarea><p class="muted" data-wc></p><div data-self></div>`;
    const ta = $('textarea', body), wc = () => { const n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; $('[data-wc]', body).textContent = `${n} từ, cần ít nhất ${ex.min ?? 60}.`; };
    wc(); let t; ta.addEventListener('input', () => { wc(); clearTimeout(t); t = setTimeout(() => o.save(ta.value), 400); });
    return { reset() { ta.value = ''; o.save(null); wc(); $('[data-self]', body).innerHTML = ''; }, async grade() {
      o.save(ta.value);
      const r = await DP.engine.plain('explain', ex, ta.value);
      const box = $('[data-self]', body);
      if (!r.ok) { box.innerHTML = ''; o.finish(r); return; }
      // Máy chỉ kiểm được có đủ ý hay không. Phần hay dở thì đối chiếu với bài mẫu và tự chấm
      const checks = $$('input', box);
      if (checks.length && checks.every((c) => c.checked)) { o.finish(r); return; }
      if (!checks.length) box.innerHTML = `<div class="fb good"><p class="fb-n">${TICK}<span>Đủ các ý bắt buộc. Giờ đọc bài mẫu, tự chấm bài của mình rồi bấm kiểm tra lần nữa.</span></p><details class="ex-schema"><summary>Bài mẫu</summary><div class="sample">${ex.sample.split('\n').filter((x) => x.trim()).map((x) => `<p>${rich(x)}</p>`).join('')}</div></details>${ex.self.map((s) => `<label class="self"><input type="checkbox"><span>${rich(s)}</span></label>`).join('')}</div>`;
      else o.out.innerHTML = '<p class="verdict no">Còn mục tự chấm chưa đánh dấu. Mục nào chưa đúng thì sửa bài viết trước.</p>';
    } };
  };
  BODY.diagnose = (o) => {
    const { ex, id, body, el } = o;
    let wrong = 0, at = 0;
    const max = Math.max(1, ex.max ?? Math.floor(ex.steps.length / 3));
    const render = () => { body.innerHTML = '<ol class="dg"></ol>'; wrong = 0; at = 0; o.out.innerHTML = ''; step(); };
    function step(focus) {
      const s = ex.steps[at];
      const ol = $('.dg', body);
      ol.insertAdjacentHTML('beforeend', `<li class="dg-step"><p class="dg-q" tabindex="-1"><span>Bước ${at + 1}/${ex.steps.length}.</span> ${rich(s.q)}</p><div class="dg-opts">${DP.shuffled(s.options.length, id + at).map((k) => `<div><button type="button" class="opt" data-k="${k}">${rich(s.options[k].t)}</button><p class="opt-fb" aria-live="polite"></p></div>`).join('')}</div></li>`);
      if (focus) $('.dg-step:last-child .dg-q', body).focus();
    }
    body.addEventListener('click', async (e) => {
      const b = e.target.closest('.opt');
      if (!b || b.disabled) return;
      const s = ex.steps[at], op = s.options[+b.dataset.k], li = b.closest('.dg-step');
      if (li !== $('.dg-step:last-child', body)) return;
      b.disabled = true; b.classList.add(op.ok ? 'ok' : 'no');
      b.nextElementSibling.innerHTML = rich(op.fb);
      if (!op.ok) { wrong++; return; }
      $$('.opt', li).forEach((x) => { x.disabled = true; });
      if (op.reveal) { li.insertAdjacentHTML('beforeend', code(op.reveal)); DP.highlight?.(li); }
      at++;
      if (at < ex.steps.length) { step(true); return; }
      await DP.script('js/engine/grade.js');
      const r = window.DPGrade.diagnose(ex, wrong);
      body.insertAdjacentHTML('beforeend', `<div class="fb good root"><p class="fb-n"><span>Kết luận sự cố</span></p><p>${rich(ex.root)}</p></div>`);
      o.finish(r, `<p class="muted">Chọn sai ${wrong} lần, tối đa cho phép ${max}.</p><button type="button" class="btn ${r.ok ? '' : 'btn-primary'}" data-again>Làm lại từ đầu</button>`);
    });
    el.addEventListener('click', (e) => { if (e.target.closest('[data-again]')) { render(); $('.dg-q', body)?.focus(); } });
    render();
    return { grade() {} };
  };

  DP.practice = { mount, table, TICK, CROSS };
})();
