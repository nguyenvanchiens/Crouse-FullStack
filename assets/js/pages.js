/* Các trang. Mỗi hàm trả về { html, after?, title?, nav? }. */
(function () {
  'use strict';
  const DP = window.DP;
  const { $, $$, esc, rich, PHASES, LESSONS, LABS } = DP;
  const GUIDE = window.GUIDE, CAPSTONE = window.CAPSTONE, CAREER = window.CAREER, LADDER = window.LADDER;
  const MASTER = window.MASTER || [], KITS = window.KITS || [], ARENA = DP.PINDEX.arena || [];
  const P = (DP.pages = {});
  const { TICK } = DP.practice;

  /* ---------- Biểu tượng ---------- */
  const I = (DP.icon = (d, s = 18) => `<svg viewBox="0 0 20 20" width="${s}" height="${s}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`);
  const IC = (DP.IC = {
    prev: I('<path d="M12 4l-6 6 6 6"/>'), next: I('<path d="M8 4l6 6-6 6"/>'), list: I('<path d="M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01"/>'), close: I('<path d="M5 5l10 10M15 5L5 15"/>'),
    ext: I('<path d="M8 4h8v8M16 4L6 14"/>', 13), play: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>', moon: I('<path d="M16.5 12A7 7 0 0 1 8 3.5a7 7 0 1 0 8.5 8.5z"/>'), lock: I('<rect x="4" y="9" width="12" height="8" rx="1.5"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/>', 15), dl: I('<path d="M10 3v10M6 9l4 4 4-4M4 17h12"/>')
  });

  /* ---------- Khối dùng lại ---------- */
  const LANG = { ts: 'typescript', js: 'javascript', tsx: 'typescript', html: 'xml', hcl: 'plaintext', promql: 'plaintext', text: 'plaintext', http: 'plaintext', conf: 'plaintext' };
  const codeStore = (DP.codeStore = []);
  DP.codeBlock = (c) => {
    const i = codeStore.push(c.src) - 1;
    return `<figure class="code"><figcaption><span class="file">${esc(c.file || c.lang)}</span><button type="button" class="copy" data-copy="${i}" aria-label="Sao chép ${esc(c.file || 'code')}">Sao chép</button></figcaption><pre tabindex="0"><code class="language-${LANG[c.lang] || c.lang || 'plaintext'}">${esc(c.src)}</code></pre></figure>`;
  };
  DP.highlight = (root = document) => { if (window.hljs) $$('pre code:not(.hljs)', root).forEach((el) => { try { window.hljs.highlightElement(el); } catch (e) { /* ngôn ngữ chưa nạp */ } }); };
  const bar = (pct, label) => `<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><span style="width:${pct}%"></span></div>`;
  const check = (id, html, cls = '') => `<label class="check ${cls} ${DP.read(id) ? 'is-done' : ''}"><input type="checkbox" data-id="${id}" ${DP.read(id) ? 'checked' : ''}><span class="box" aria-hidden="true">${TICK}</span><span class="check-body">${html}</span></label>`;
  const mins = (n) => (n < 60 ? `${n} phút` : `${Math.floor(n / 60)} giờ${n % 60 ? ' ' + (n % 60) + ' phút' : ''}`);
  const skeleton = '<div class="skeleton" role="status"><span class="sr-only">Đang tải nội dung</span><i></i><i></i><i></i></div>';
  const failBox = (what) => `<div class="empty is-error"><h2>Chưa tải được ${what}</h2><p>Có thể mạng vừa bị ngắt. Tiến độ và bài đang làm của bạn vẫn còn trên máy.</p><button type="button" class="btn btn-primary" data-act="retry">Tải lại phần này</button></div>`;
  DP.failBox = failBox;
  const STATE = { pass: 'đã đạt', part: 'đang làm', read: 'đã đọc, chưa kiểm tra', new: 'chưa học' };
  const mark = (s) => `<span class="mk mk-${s}" aria-hidden="true">${s === 'pass' ? TICK : ''}</span>`;
  const cell = (L, cur) => `<a class="c c-${DP.stateOf(L)}${L.opt ? ' c-opt' : ''}${cur && L.id === cur ? ' c-cur' : ''}" href="${L.href}" tabindex="-1" title="${esc(L.no + ' ' + L.t)}: ${STATE[DP.stateOf(L)]}"></a>`;
  /* Bản đồ ô ly: mỗi bài một ô, đạt thì tô mực */
  const cells = (p, cur) => `<span class="cells" aria-hidden="true">${p.parts.map((x) => `<span class="cg">${x.lessons.map((l) => cell(l, cur)).join('')}</span>`).join('')}</span>`;
  const legend = '<p class="legend"><span><i class="c c-pass"></i>Đã đạt</span><span><i class="c c-part"></i>Đang làm</span><span><i class="c c-read"></i>Đã đọc, chưa kiểm tra</span><span><i class="c c-new"></i>Chưa học</span></p>';
  const levelName = ['', 'Vừa sức', 'Khó', 'Rất khó'];
  const deferredNote = (part) => { const a = part.m.after && DP.phase(part.m.after); return a ? `Học sau chương ${a.num}` : ''; };

  /* ---------- Hôm nay ---------- */
  const DEMO = {
    type: 'review', t: 'API này để lộ đơn hàng của người khác. Ở dòng nào?', max: 0,
    task: ['Người dùng đăng nhập rồi, chỉ cần đổi số trên URL là xem được đơn của khách khác.'],
    code: { lang: 'typescript', file: 'orders.controller.ts', src: `@Get('orders/:id')\n@UseGuards(JwtAuthGuard)\nasync findOne(@Param('id') id: string, @User() user: AuthUser) {\n  const order = await this.db.order.findUnique({ where: { id } });\n  if (!order) throw new NotFoundException();\n  return order;\n}` },
    bugs: [{ at: [4], near: [6], t: 'Tìm đơn chỉ theo id, không kiểm tra chủ sở hữu', why: 'Guard chỉ biết người gọi đã đăng nhập, không biết đơn này của ai. Lỗi này tên là IDOR, nằm trong nhóm đứng đầu OWASP Top 10.', fix: 'Tìm kèm chủ sở hữu: `where: { id, customerId: user.id }`. Không khớp thì trả 404.', hint: 'Biến `user` được lấy ra nhưng có dòng nào dùng tới nó không?' }],
    fine: { 2: 'Guard này đúng và cần có, nhưng nó chỉ trả lời câu hỏi "bạn là ai".', 3: 'Lấy `id` từ URL là bình thường. Vấn đề là dùng nó thế nào.', 5: 'Trả 404 khi không tìm thấy là đúng.', 6: 'Trả về đơn không sai, miễn là đã chắc đơn đó của người đang hỏi.' }
  };
  P.home = function () {
    const o = DP.overall(), started = o.done > 0 || Object.keys(DP.state.progress).length > 0;
    const nx = DP.nextLesson(), due = DP.due();
    const map = `<section class="block map" aria-labelledby="mapT">
      <div class="sec-head"><h2 id="mapT">Bản đồ khóa học</h2><p>${o.done}/${o.total} bài đã đạt. Mỗi ô là một bài, chỉ được tô khi bạn qua bài tập và câu hỏi của bài đó.</p></div>
      <div class="map-list">${PHASES.map((p) => { const c = DP.chapter(p); return `<div class="map-row"><a class="map-name" href="#/phase/${p.id}"><span class="num">${p.num}</span><span>${esc(p.title)}</span></a>${cells(p, nx?.id)}<span class="map-n">${c.done}/${c.total}${c.exam ? ` <b title="Đã qua bài kiểm tra chương">KT</b>` : ''}</span></div>`; }).join('')}</div>${legend}</section>`;
    if (!started) {
      return {
        html: `<section class="hero">
          <div class="hero-text"><h1>Học backend bằng cách làm. Bài nào cũng được chấm.</h1>
            <p class="lead">${LESSONS.length} bài từ dòng lệnh đầu tiên tới vận hành hệ thống thật. Đọc xong chưa tính là xong: bạn viết code, viết SQL, xử lý sự cố ngay trên trang, và chỉ qua bài khi bài làm chạy đúng.</p>
            <div class="btn-row"><a class="btn btn-primary btn-lg" data-first href="${nx.href}">Học bài đầu tiên</a><a class="btn btn-lg" href="#/master">Học xong làm được gì</a></div>
            <p class="muted small">Miễn phí, không cần tài khoản. Tiến độ lưu trên trình duyệt này.</p></div>
          <div class="hero-demo"><p class="ex-sub">Thử một bài, mất khoảng một phút</p><div id="demo"></div></div>
        </section>
        <section class="block"><div class="sec-head"><h2>Đích đến là năm việc này</h2><p>Bạn phải tự làm được, không có hướng dẫn từng bước. Khóa học có bài kiểm chứng cho từng việc.</p></div>
          <ol class="five">${MASTER.map((m) => `<li><h3>${esc(m.t)}</h3><p>${esc(m.short)}</p></li>`).join('')}</ol></section>
        ${map}`,
        after: () => { DP.script('js/engine/grade.js').catch(() => {}); DP.practice.mount($('#demo'), DEMO, { id: 'demo', ephemeral: true }); }
      };
    }
    const w = DP.week(), pace = DP.store.read(DP.KEYS.pace, 12), goal = Math.max(2, Math.round((o.total / (PHASES.reduce((a, p) => a + p.weeks, 0) * GUIDE.hoursPerWeek)) * pace));
    const p = nx && nx.p, c = p && DP.chapter(p);
    const examReady = PHASES.find((x) => { const s = DP.chapter(x); return s.done === s.total && !s.exam; });
    const projReady = PHASES.find((x) => { const s = DP.chapter(x); return s.exam && !s.project; });
    const steps = [];
    if (due.length) steps.push({ t: `Ôn ${Math.min(due.length, 20)} câu đến hạn`, d: `Khoảng ${Math.max(2, Math.round(Math.min(due.length, 20) * 0.6))} phút. Làm trước khi học bài mới để kiến thức cũ không rơi mất.`, href: '#/review', b: 'Bắt đầu ôn', k: 'due' });
    if (examReady) steps.push({ t: `Kiểm tra chương ${examReady.num}`, d: `Bạn đã đạt hết bài bắt buộc của ${examReady.title}. 20 câu, cần đúng từ 16.`, href: `#/exam/${examReady.id}`, b: 'Vào kiểm tra' });
    if (nx) { const st = DP.stateOf(nx); steps.push({ t: nx.t, d: `${st === 'part' ? 'Đang làm dở. ' : ''}Chương ${p.num}, bài ${nx.no}. ${nx.info.do ? nx.info.do + '.' : nx.d}`, href: nx.href, b: st === 'part' ? 'Làm tiếp' : 'Học bài này', k: 'next' }); }
    if (projReady) steps.push({ t: `Dự án chương ${projReady.num}: ${projReady.project.title}`, d: 'Làm song song với bài mới, mỗi buổi một mốc.', href: `#/phase/${projReady.id}?s=project`, b: 'Mở dự án' });
    const weak = DP.weak(4);
    const old = LESSONS.filter((l) => DP.stateOf(l) === 'read').length;
    return {
      html: `<header class="page-head today-head"><h1>Hôm nay</h1>
        <div class="week" role="img" aria-label="Tuần này đạt ${w.p} trên ${goal} bài">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => `<span class="${w.days[i].on ? 'on' : ''}${w.days[i].today ? ' now' : ''}"><i></i>${d}</span>`).join('')}<p><strong>${w.p}/${goal}</strong> bài tuần này</p></div></header>
      ${old && !o.done ? `<div class="note"><p>Bạn có ${old} bài đánh dấu đã học từ phiên bản trước. Các dấu đó vẫn còn, nhưng giờ một bài chỉ tính là xong khi qua bài tập và câu hỏi. Bài nào bạn đã chắc thì làm nhanh phần kiểm tra ở cuối bài là được tô.</p></div>` : ''}
      <ol class="todo">${steps.slice(0, 4).map((s, i) => `<li class="${i ? '' : 'first'}"><div><h2>${rich(s.t)}</h2><p>${rich(s.d)}</p></div><a class="btn ${i ? '' : 'btn-primary'}" ${s.k === 'next' ? 'data-continue' : ''} href="${s.href}">${s.b}</a></li>`).join('') || '<li class="first"><div><h2>Bạn đã đạt mọi bài trong khóa</h2><p>Còn lại là chứng minh năm việc ở trang Đích đến và hoàn thành Capstone.</p></div><a class="btn btn-primary" href="#/master">Xem đích đến</a></li>'}</ol>
      ${c ? `<section class="block here"><div class="sec-head"><h2>Bạn đang ở chương ${p.num}: ${esc(p.title)}</h2><p>${c.done}/${c.total} bài đạt, bài kiểm tra ${c.exam ? 'đã qua' : 'chưa làm'}, dự án ${c.reqDone}/${c.reqs} tiêu chí.</p></div>${bar(c.pct, 'Tiến độ chương')}</section>` : ''}
      <section class="block"><div class="sec-head"><h2>Phần còn yếu</h2>${weak.length ? '<p>Tính từ câu trả lời sai, bài làm nhiều lần và lời giải đã phải xem.</p>' : ''}</div>
        ${weak.length ? `<ul class="weak">${weak.map((x) => `<li><a href="${x.L.href}"><strong>${esc(x.L.t)}</strong><span>${esc(x.why.join(', '))}</span></a></li>`).join('')}</ul>` : '<p class="muted">Chưa có đủ dữ liệu. Khi bạn làm sai ở đâu, bài đó sẽ hiện ở đây kèm lý do.</p>'}</section>
      ${map}`
    };
  };

  /* ---------- Lộ trình ---------- */
  P.roadmap = function () {
    const nx = DP.nextLesson();
    return {
      title: 'Lộ trình',
      html: `<header class="page-head"><h1>Lộ trình</h1><p class="lead">${PHASES.length} chương, ${LESSONS.length} bài, chia thành ${GUIDE.stages.length} chặng. Học theo thứ tự: chương sau dùng những gì bạn đã làm ở chương trước. Đã đi làm và chắc phần nào thì vào thẳng bài kiểm tra của chương đó.</p></header>
      ${GUIDE.stages.map((s, si) => `<section class="stage"><div class="stage-head"><h2><span class="num">Chặng ${si + 1}</span>${esc(s.t)}</h2><p>${esc(s.why)}</p></div>
        <ol class="chs">${s.ids.map(DP.phase).filter(Boolean).map((p) => { const c = DP.chapter(p); return `<li><a class="ch" href="#/phase/${p.id}"><span class="num">${p.num}</span><span class="ch-t"><strong>${esc(p.title)}</strong><span>${esc(p.summary)}</span></span><span class="ch-n">${c.complete ? `<b class="ok">${TICK}Hoàn thành</b>` : c.done ? `${c.done}/${c.total} bài` : `${c.total} bài, ${p.weeks} tuần`}</span></a>${cells(p, nx?.id)}</li>`; }).join('')}</ol></section>`).join('')}
      ${legend}`
    };
  };

  /* ---------- Trang chương ---------- */
  P.phase = function (id, q) {
    const p = DP.phase(id);
    if (!p) return P.notFound();
    const idx = PHASES.indexOf(p), prev = PHASES[idx - 1], next = PHASES[idx + 1];
    const c = DP.chapter(p), nx = DP.nextLesson(p), labs = DP.labsOf(p.id), kits = KITS.filter((k) => k.after === p.id), ar = ARENA.filter((a) => a.p === p.id);
    const ex = DP.state.progress[DP.examKey(p.id)];
    const openPart = q.m != null ? +q.m : (nx || p.lessons[0]).mi;
    const stepsTo = [
      [`${c.done}/${c.total} bài học đã đạt`, c.done === c.total], [`Bài kiểm tra chương${ex ? `: cao nhất ${ex.best}/20` : ''}`, c.exam], [`Dự án: ${c.reqDone}/${c.reqs} tiêu chí`, c.project]
    ];
    return {
      title: p.title, nav: 'roadmap',
      html: `<nav class="crumbs" aria-label="Đường dẫn"><a href="#/roadmap">Lộ trình</a><span aria-hidden="true">/</span><span>Chương ${p.num}</span></nav>
      <header class="page-head"><h1>${esc(p.title)}</h1><p class="lead">${esc(p.summary)}</p></header>
      <div class="ch-top"><div class="ch-cells">${cells(p, nx?.id)}</div>
        <ul class="ch-need">${stepsTo.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${mark(ok ? 'pass' : 'new')}<span>${t}</span></li>`).join('')}</ul>
        <div class="btn-row">${nx ? `<a class="btn btn-primary" data-start href="${nx.href}">${c.done ? 'Học tiếp' : 'Bắt đầu chương'}: ${esc(nx.t)}</a>` : c.exam ? '<a class="btn btn-primary" href="#project" data-jump="project">Làm dự án chương</a>' : `<a class="btn btn-primary" href="#/exam/${p.id}">Vào bài kiểm tra chương</a>`}${nx && !c.exam ? `<a class="btn" href="#/exam/${p.id}">Kiểm tra vượt chương</a>` : ''}</div></div>
      <section class="block"><h2>Học xong chương này bạn</h2><ul class="outs">${p.outcomes.map((x) => `<li>${rich(x)}</li>`).join('')}</ul></section>
      <section class="block"><h2>Bài học</h2>
        ${p.parts.map((x) => { const need = x.lessons.filter((l) => !l.opt), d = need.filter((l) => DP.passed(l.id)).length; return `<details class="part" id="m${x.mi}" ${x.mi === openPart ? 'open' : ''}><summary><span class="part-t">${x.no}. ${esc(x.t)}</span><span class="part-n">${deferredNote(x) ? `<em>${deferredNote(x)}</em>` : ''}${d}/${need.length}</span></summary>
          <ol class="les">${x.lessons.map((l) => { const s = DP.stateOf(l); return `<li><a href="${l.href}">${mark(s)}<span class="les-t"><strong>${l.no} ${rich(l.t)}</strong><span>${rich(l.info.do || l.d)}</span></span><span class="les-k">${l.opt ? 'Đọc thêm' : (l.info.e || []).map((t) => DP.TYPES[t]).join(', ')}<span class="sr-only">, ${STATE[s]}</span></span></a></li>`; }).join('')}</ol>
          <div class="part-mini" data-mini="${p.id}.m${x.mi}">${skeleton}</div></details>`; }).join('')}</section>
      ${labs.length || kits.length || ar.length ? `<section class="block"><h2>Thực chiến của chương</h2><ul class="links">${kits.map((k) => `<li><a href="#/kit/${k.id}">${mark(DP.read('kit.' + k.id) ? 'pass' : 'new')}<span><strong>${esc(k.t)}</strong><span>Bộ kiểm tra chạy trên máy bạn, ${mins(k.min)}</span></span></a></li>`).join('')}${ar.map((a) => `<li><a href="#/arena/${a.p}/${a.id}">${mark(DP.get(`${a.p}.arena.${a.id}`)?.ok ? 'pass' : 'new')}<span><strong>${esc(a.t)}</strong><span>${DP.TYPES[a.type]}, ${mins(a.min)}, ${levelName[a.level].toLowerCase()}</span></span></a></li>`).join('')}${labs.map((l) => `<li><a href="#/lab/${l.id}">${mark(P.labDone(l) ? 'pass' : 'new')}<span><strong>${esc(l.title)}</strong><span>Lab trên máy bạn, ${mins(l.minutes)}</span></span></a></li>`).join('')}</ul></section>` : ''}
      <section class="block" id="exam"><h2>Bài kiểm tra chương</h2><p>20 câu tình huống trộn từ mọi bài, cần đúng từ 16. Câu sai được đưa vào phần Ôn tập và chỉ ra bài cần học lại.${ex ? ` Bạn đã làm ${ex.n} lần, cao nhất ${ex.best}/20.` : ''}</p><a class="btn" href="#/exam/${p.id}">${c.exam ? 'Làm lại' : 'Vào kiểm tra'}</a></section>
      <section class="block" id="project" data-project="${p.id}">${skeleton}</section>
      <section class="block" id="checkpoint"><h2>Tự hỏi trước khi sang chương mới</h2><p class="muted">Trả lời thành tiếng, không nhìn bài. Phần này để bạn tự soi, không tính vào tiến độ.</p>${p.checkpoint.map((x, i) => check(`${p.id}.cp.${i}`, rich(x))).join('')}</section>
      <nav class="pager" aria-label="Chuyển chương">${prev ? `<a href="#/phase/${prev.id}"><small>Chương trước</small><span>${esc(prev.title)}</span></a>` : '<span></span>'}${next ? `<a class="r" href="#/phase/${next.id}"><small>Chương sau</small><span>${esc(next.title)}</span></a>` : '<a class="r" href="#/projects"><small>Tiếp theo</small><span>Dự án tổng hợp Capstone</span></a>'}</nav>`,
      after: async () => {
        if (q.m != null) DP.jump('m' + q.m); else if (q.s) DP.jump(q.s);
        const el = $(`[data-project="${p.id}"]`);
        try { await DP.loadPractice(p.id); } catch (e) { if (el?.isConnected) { el.innerHTML = failBox('đề dự án'); $$('[data-mini]').forEach((x) => { x.innerHTML = ''; }); } return; }
        if (!el?.isConnected) return;
        const X = window.PRACTICE[p.id] || {};
        $$('[data-mini]').forEach((b) => { b.innerHTML = miniProject(p, +b.dataset.mini.split('.m')[1], X.practice); });
        el.innerHTML = project(p, X.project);
        DP.highlight(el.parentElement);
        if (q.s === 'project') DP.jump('project');
      }
    };
  };
  function miniProject(p, mi, all) {
    const list = all?.['m' + mi] || [], m = p.modules[mi];
    return `${list.length ? `<h3>Mini project của phần</h3>${list.map((x, i) => { const k = `${p.id}.m${mi}.x${i}`, done = x.how.every((_, h) => DP.read(`${k}.h${h}`)); return `<details class="mini"><summary>${mark(done ? 'pass' : 'new')}<span>${rich(x.t)}</span></summary><div><p><strong>Đạt khi:</strong> ${rich(x.pass)}</p>${(x.files || []).map((f) => DP.codeBlock(f)).join('')}<p class="ex-sub">Tự kiểm từng mục</p>${x.how.map((h, n) => check(`${k}.h${n}`, rich(h), 'small')).join('')}<p class="miss"><strong>Hay hỏng ở:</strong> ${rich(x.miss)}</p></div></details>`; }).join('')}` : ''}
    ${m.res?.length ? `<h3>Đọc thêm</h3><ul class="res">${m.res.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}${IC.ext}</a></li>`).join('')}</ul>` : ''}`;
  }
  P.mini = miniProject;
  function project(p, x) {
    if (!x) return `<h2>Dự án chương: ${esc(p.project.title)}</h2><p>${rich(p.project.desc)}</p>`;
    const kit = KITS.find((k) => k.id === x.kit || k.file === x.kit || k.file === x.kit + '.mjs');
    return `<h2>Dự án chương: ${esc(p.project.title)}</h2>${x.brief.map((b) => `<p>${rich(b)}</p>`).join('')}
      ${kit ? `<p class="note">Dự án này có bộ kiểm tra chạy trên máy bạn: <a href="#/kit/${kit.id}">${esc(kit.t)}</a>. Qua bộ đó là bằng chứng khách quan nhất.</p>` : ''}
      <h3>Tiêu chí đạt</h3><p class="muted">Chỉ đánh dấu sau khi đã làm đúng cách kiểm ghi bên dưới từng mục.</p>
      ${x.must.map((r, i) => check(DP.projKey(p.id, i), `<span>${rich(r.t)}</span><small>Kiểm: ${rich(r.how)}</small>`)).join('')}
      <h3>Các mốc</h3><ol class="miles">${x.steps.map((s) => `<li><strong>${rich(s.t)}</strong><p>${rich(s.d)}</p><p class="muted">Có trong tay: ${rich(s.out)}</p></li>`).join('')}</ol>
      <h3>Thang tự chấm</h3>${rubric(x.rubric)}
      <h3>Bẫy hay gặp</h3><ul>${x.traps.map((t) => `<li>${rich(t)}</li>`).join('')}</ul>
      ${x.stretch ? `<h3>Muốn khó hơn</h3><ul>${x.stretch.map((t) => `<li>${rich(t)}</li>`).join('')}</ul>` : ''}`;
  }
  const rubric = (rows) => `<div class="tbl wide" tabindex="0" role="region" aria-label="Thang tự chấm"><table class="rubric"><thead><tr><th scope="col">Hạng mục</th><th scope="col">Chưa đạt</th><th scope="col">Đạt</th><th scope="col">Tốt</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${rich(r.t)}</th>${r.levels.map((l, i) => `<td data-l="${['Chưa đạt', 'Đạt', 'Tốt'][i]}">${rich(l)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* ---------- Trang học ---------- */
  let mounted = [];
  const drop = () => { mounted.forEach((m) => m.destroy()); mounted = []; };
  DP.dropPage = drop;
  function quizItem(L, q, i) {
    const key = `${L.id}.q${i}`, v = DP.get(key), a = v?.a, done = a != null, ok = done && a === q.answer;
    return `<div class="quiz-q ${done ? (ok ? 'is-right' : 'is-wrong') : ''}" data-quiz="${key}" data-i="${i}"><p class="quiz-t" id="${key}-t">${i + 1}. ${rich(q.q)}</p><div class="quiz-o" role="group" aria-labelledby="${key}-t">${DP.shuffled(q.options.length, key + (v?.x || '')).map((k) => `<button type="button" class="opt ${done && k === q.answer ? 'ok' : ''} ${done && k === a && !ok ? 'no' : ''}" data-opt="${k}" ${done ? 'disabled' : ''}>${rich(q.options[k])}</button>`).join('')}</div>
      <div class="quiz-e" aria-live="polite">${done ? `<p><strong>${ok ? 'Đúng.' : 'Chưa đúng.'}</strong> ${rich(q.explain)}</p>${ok ? '' : '<button type="button" class="btn btn-sm" data-act="quiz-again">Trả lời lại câu này</button>'}` : ''}</div></div>`;
  }
  P.quizItem = quizItem;
  const ytWatch = (id) => `https://www.youtube.com/watch?v=${id}`;
  const videos = (v) => (v?.length ? `<details class="videos"><summary>${IC.play}<span>${v.length} video tham khảo (không bắt buộc)</span></summary>${v.map((x) => `<div class="video" data-video="${esc(x.id)}"><p><strong>${esc(x.title)}</strong><span>${esc(x.channel)}, ${x.minutes} phút, ${x.lang === 'vi' ? 'tiếng Việt' : 'tiếng Anh, có phụ đề tự động'}</span></p><div class="btn-row">${x.embed ? `<button type="button" class="btn btn-sm" data-act="play-video" data-id="${esc(x.id)}" data-title="${esc(x.title)}">Phát tại đây</button>` : ''}<a class="btn btn-sm btn-quiet" href="${ytWatch(x.id)}" target="_blank" rel="noopener noreferrer">Mở trên YouTube${IC.ext}</a></div></div>`).join('')}</details>` : '');
  const lessonBody = (c) => c.sections.map((s) => `<section class="sec"><h2>${rich(s.h)}</h2>${s.p.map((x) => `<p>${rich(x)}</p>`).join('')}${s.list ? `<ul>${s.list.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}${s.code ? DP.codeBlock(s.code) : ''}</section>`).join('');

  function statusText(L) {
    if (DP.passed(L.id)) return { t: 'Đã đạt bài này', c: 'ok' };
    if (L.opt) return { t: 'Bài đọc thêm, không bắt buộc', c: '' };
    if (!DP.chapterReady(L.p.id)) return { t: 'Đang tải', c: '' };
    const s = DP.lessonStatus(L), a = s.ex.length - s.exLeft, b = s.quiz.length - s.quizLeft;
    return { t: `Bài tập ${a}/${s.ex.length}, câu hỏi ${b}/${s.quiz.length}`, c: '' };
  }
  function passBox(L) {
    const c = DP.chapter(L.p), nx = LESSONS.slice(L.i + 1).find((l) => (l.p === L.p || L.p.last !== L) && !l.opt && !DP.passed(l.id));
    const [href, label] = nx && c.done < c.total ? [nx.href, 'Bài tiếp: ' + nx.t] : c.done === c.total && !c.exam ? [`#/exam/${L.p.id}`, 'Vào bài kiểm tra chương'] : [`#/phase/${L.p.id}`, 'Về trang chương'];
    return `<div class="passed" tabindex="-1">${TICK}<div><h2>Bạn đã đạt bài này</h2><p>Các câu hỏi của bài sẽ quay lại trong phần Ôn tập sau 1 đến 2 ngày.</p></div><a class="btn btn-primary" href="${href}">${rich(label)}</a></div>`;
  }
  P.refreshLesson = function (L, justPassed) {
    const s = statusText(L), el = $('#lessonStatus');
    if (el) { el.className = 'pb-status ' + s.c; el.querySelector('span').textContent = s.t; }
    const pb = $('#passBox');
    if (pb) { pb.innerHTML = DP.passed(L.id) ? passBox(L) : ''; if (justPassed) { const b = $('.passed', pb); b?.scrollIntoView({ block: 'nearest', behavior: DP.calm() ? 'auto' : 'smooth' }); b?.focus({ preventScroll: true }); } }
    $$(`.ps-l[data-lesson="${L.id}"] .mk`).forEach((m) => { m.outerHTML = mark(DP.stateOf(L)); });
    const c = DP.chapter(L.p), n = $('#playerCount'); if (n) n.textContent = `${c.done}/${c.total}`;
  };
  P.learn = function (pid, mi, ti, q) {
    const L = DP.lesson(`${pid}.m${mi}.t${ti}`);
    if (!L) return P.notFound();
    const p = L.p, prev = LESSONS[L.i - 1], next = LESSONS[L.i + 1], last = p.last === L;
    const st = statusText(L), c = DP.chapter(p);
    const nextHref = last ? `#/phase/${p.id}?s=exam` : next.href;
    return {
      title: L.t, nav: 'roadmap', player: true, lesson: L,
      html: `<div class="player ${DP.sideOpen() ? 'side-open' : ''}" id="player">
      <header class="pt"><a class="icon-btn" href="#/phase/${p.id}" aria-label="Về trang chương ${p.num}">${IC.prev}</a><p class="pt-t"><a href="#/phase/${p.id}">${p.num}. ${esc(p.title)}</a></p><p class="pt-n"><span id="playerCount">${c.done}/${c.total}</span> bài đạt</p><button type="button" class="icon-btn" data-act="theme" aria-label="Đổi giao diện sáng/tối">${$('#themeBtn').innerHTML}</button><button type="button" class="icon-btn" data-act="side" aria-label="Danh sách bài học" aria-expanded="${DP.sideOpen()}" aria-controls="playerSide">${IC.list}</button></header>
      <div class="pbody"><div class="pc" id="playerContent" tabindex="-1"><article class="wrap">
          <p class="l-meta">${esc(L.part.t)}, bài ${L.no}${L.opt ? ' <span class="tag">Đọc thêm</span>' : ''}</p><h1>${rich(L.t)}</h1><p class="l-intro">${rich(L.d)}</p>
          ${L.info.do ? `<p class="l-do"><strong>Học xong bạn làm được:</strong> ${rich(L.info.do)}.</p>` : ''}
          <div id="lessonContent">${skeleton}</div></article></div>
        <aside class="ps" id="playerSide" aria-label="Danh sách bài học"><div class="ps-head"><h2>Bài trong chương</h2><button type="button" class="icon-btn" data-act="side" aria-label="Đóng danh sách">${IC.close}</button></div><div class="ps-list">${p.parts.map((x) => `<details class="ps-sec" ${x === L.part ? 'open' : ''}><summary>${x.no}. ${esc(x.t)}</summary><ol>${x.lessons.map((l) => `<li><a class="ps-l ${l === L ? 'active' : ''}" ${l === L ? 'aria-current="page"' : ''} href="${l.href}" data-lesson="${l.id}">${mark(DP.stateOf(l))}<span>${l.no} ${esc(l.t)}</span></a></li>`).join('')}</ol></details>`).join('')}<a class="ps-x" href="#/exam/${p.id}">Bài kiểm tra chương</a><a class="ps-x" href="#/phase/${p.id}?s=project">Dự án chương</a></div></aside></div>
      <footer class="pb">${prev ? `<a class="btn btn-quiet" data-prev href="${prev.href}" aria-label="Bài trước: ${esc(prev.t)}">${IC.prev}<span>Bài trước</span></a>` : '<span></span>'}<button type="button" class="pb-status ${st.c}" id="lessonStatus" data-act="to-work"><span>${st.t}</span></button><a class="btn btn-quiet" data-next href="${nextHref}" aria-label="${last ? 'Hết chương, tới bài kiểm tra' : 'Bài sau: ' + esc(next.t)}"><span>${last ? 'Kiểm tra chương' : 'Bài sau'}</span>${IC.next}</a></footer></div>`,
      after: async () => {
        $('.ps-l.active')?.scrollIntoView({ block: 'center' });
        const box = $('#lessonContent');
        try { await DP.loadChapter(p.id); } catch (e) { if (box.isConnected) { box.innerHTML = failBox('bài học'); $('#lessonStatus span').textContent = 'Chưa tải được'; } return; }
        if (!box.isConnected) return;
        const X = window.LESSON_CONTENT[L.id], W = window.PRACTICE[L.id] || {};
        if (!X) { box.innerHTML = failBox('bài học'); return; }
        const mini = window.PRACTICE[p.id]?.practice?.['m' + L.mi], lastOfPart = L.part.lessons[L.part.lessons.length - 1] === L;
        box.innerHTML = `${videos(X.videos)}<div class="prose">${lessonBody(X)}</div>
          ${X.pitfalls?.length ? `<section class="boxed pit"><h2>Lỗi hay gặp</h2><ul>${X.pitfalls.map((x) => `<li>${rich(x)}</li>`).join('')}</ul></section>` : ''}
          ${X.summary?.length ? `<section class="boxed"><h2>Nhớ lại nhanh</h2><ul>${X.summary.map((x) => `<li>${rich(x)}</li>`).join('')}</ul></section>` : ''}
          ${W.ex?.length ? `<section class="work" id="work"><h2 class="work-h">Làm bài</h2>${W.ex.map(() => '<section class="ex"></section>').join('')}</section>` : ''}
          ${X.quiz?.length ? `<section class="quiz" id="quiz"><h2 class="work-h">Trả lời câu hỏi</h2>${X.quiz.map((x, i) => quizItem(L, x, i)).join('')}</section>` : ''}
          <div id="passBox"></div>
          ${lastOfPart && mini?.length ? `<section class="boxed"><h2>Đã hết phần này</h2><p>Dùng những gì vừa học để làm mini project của phần: ${rich(mini[0].t)}</p><a class="btn" href="#/phase/${p.id}?m=${L.mi}">Mở mini project</a></section>` : ''}`;
        (W.ex || []).forEach((ex, i) => mounted.push(DP.practice.mount($$('.work .ex', box)[i], ex, { id: `${L.id}.e${i}`.replace(/\./g, '-'), key: `${L.id}.e${i}`, onResult: () => DP.afterAnswer(L) })));
        DP.highlight(box);
        P.refreshLesson(L);
        if (q.at) DP.jump(q.at);
      }
    };
  };

  /* ---------- Ôn tập ---------- */
  P.review = function () {
    const due = DP.due(), total = Object.keys(DP.state.review).length, nd = DP.nextDue();
    const head = `<header class="page-head"><h1>Ôn tập</h1><p class="lead">Câu hỏi quay lại sau 1, 3, 7, 16, 35 rồi 90 ngày. Trả lời sai thì hôm sau gặp lại. Nhớ được qua nhiều lần cách quãng mới là nhớ thật.</p></header>`;
    if (!due.length) return { title: 'Ôn tập', html: `${head}<div class="empty"><h2>${total ? 'Hôm nay không còn câu nào đến hạn' : 'Chưa có gì để ôn'}</h2><p>${total ? `${total} câu đang chờ tới ngày. Lượt gần nhất: ${new Date(nd).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' })}.` : 'Khi bạn đạt một bài học, câu hỏi của bài đó sẽ tự vào lịch ôn.'}</p>${DP.nextLesson() ? `<a class="btn btn-primary" href="${DP.nextLesson().href}">Học bài tiếp theo</a>` : ''}</div>` };
    const list = due.slice(0, 20);
    return {
      title: 'Ôn tập',
      html: `${head}<div class="rev"><p class="rev-n" id="revN"></p><div id="revBox" aria-live="polite">${skeleton}</div></div>`,
      after: () => session(list)
    };
  };
  function session(list) {
    let at = 0, right = 0;
    const wrong = [];
    const box = $('#revBox'), n = $('#revN');
    async function show() {
      drop();
      if (!box.isConnected) return;
      if (at >= list.length) {
        const more = DP.due().length;
        n.textContent = '';
        box.innerHTML = `<div class="empty"><h2>Xong lượt ôn: nhớ được ${right}/${list.length}</h2>${wrong.length ? `<p>Nên đọc lại:</p><ul class="weak">${[...new Set(wrong)].map((L) => `<li><a href="${L.href}"><strong>${esc(L.t)}</strong><span>Chương ${L.p.num}</span></a></li>`).join('')}</ul>` : '<p>Không sai câu nào. Lần tới các câu này sẽ quay lại sau quãng dài hơn.</p>'}<div class="btn-row">${more ? '<button type="button" class="btn btn-primary" data-act="retry">Ôn tiếp ' + Math.min(more, 20) + ' câu nữa</button>' : ''}<a class="btn" href="#/">Về trang Hôm nay</a></div></div>`;
        return;
      }
      const { k } = list[at], pid = k.slice(0, 3);
      n.textContent = `Câu ${at + 1}/${list.length}`;
      try { await DP.loadChapter(pid); } catch (e) { box.innerHTML = failBox('câu hỏi'); return; }
      if (!box.isConnected) return;
      const go = (ok, L) => { if (ok) right++; else if (L) wrong.push(L); };
      const ek = /^(.+)\.e(\d+)$/.exec(k);
      if (ek) {
        const L = DP.lesson(ek[1]), ex = window.PRACTICE[ek[1]]?.ex?.[+ek[2]];
        if (!ex) { DP.unschedule(k); list.splice(at, 1); return show(); }
        box.innerHTML = `<p class="muted">Lần trước bạn đã xem lời giải bài này. Giờ tự làm lại từ đầu.</p><section class="ex"></section><div class="btn-row"><button type="button" class="btn" id="revNext">Để hôm khác</button></div>`;
        let ok = false;
        mounted.push(DP.practice.mount($('.ex', box), ex, { id: 'rev-ex', key: k, redo: true, onResult: (r) => { if (r && !ok) { ok = true; DP.unschedule(k); DP.logAdd('r'); go(true); $('#revNext').textContent = 'Câu tiếp'; $('#revNext').className = 'btn btn-primary'; } } }));
        DP.highlight(box);
        $('#revNext').onclick = () => { if (!ok) { DP.answered(k, false); go(false, L); } at++; show(); };
        return;
      }
      const x = /^(p\d\d)\.x(\d+)$/.exec(k), L = x ? DP.lesson(window.PRACTICE[pid]?.exam?.[+x[2]]?.from) : DP.lessonOf(k);
      const q = x ? window.PRACTICE[pid]?.exam?.[+x[2]] : window.LESSON_CONTENT[L.id]?.quiz?.[+k.split('.q')[1]];
      if (!q) { DP.unschedule(k); list.splice(at, 1); return show(); }
      box.innerHTML = `<div class="quiz-q"><p class="muted">Chương ${DP.phase(pid).num}</p><p class="quiz-t" id="rq" tabindex="-1">${rich(q.q)}</p><div id="revO"><button type="button" class="btn btn-primary" id="revShow">Đã nghĩ xong, hiện lựa chọn</button></div><div class="quiz-e" id="revE"></div></div>`;
      $('#rq').focus({ preventScroll: true });
      $('#revShow').onclick = () => {
        $('#revO').innerHTML = `<div class="quiz-o" role="group" aria-labelledby="rq">${DP.shuffled(q.options.length, k + DP.today()).map((i) => `<button type="button" class="opt" data-ro="${i}">${rich(q.options[i])}</button>`).join('')}</div>`;
        $('#revO .opt').focus();
        $('#revO').onclick = (e) => {
          const b = e.target.closest('[data-ro]'); if (!b || b.disabled) return;
          const ok = +b.dataset.ro === q.answer, r = DP.answered(k, ok);
          go(ok, L);
          $$('#revO .opt').forEach((o) => { o.disabled = true; if (+o.dataset.ro === q.answer) o.classList.add('ok'); });
          if (!ok) b.classList.add('no');
          const days = Math.max(1, Math.round((r.due - Date.now()) / 864e5));
          $('#revE').innerHTML = `<p><strong>${ok ? 'Đúng.' : 'Chưa đúng.'}</strong> ${rich(q.explain)}</p><p class="muted">Gặp lại sau ${days} ngày.${L ? ` <a href="${L.href}">Mở lại bài: ${esc(L.t)}</a>` : ''}</p><button type="button" class="btn btn-primary" id="revNext">${at + 1 < list.length ? 'Câu tiếp' : 'Xem kết quả'}</button>`;
          $('#revNext').onclick = () => { at++; show(); };
          $('#revNext').focus();
          DP.refreshNav();
        };
      };
    }
    show();
  }

  /* ---------- Kiểm tra chương ---------- */
  P.exam = function (pid) {
    const p = DP.phase(pid);
    if (!p) return P.notFound();
    const c = DP.chapter(p), rec = DP.get(DP.examKey(pid));
    return {
      title: `Kiểm tra chương ${p.num}`, nav: 'roadmap',
      html: `<nav class="crumbs" aria-label="Đường dẫn"><a href="#/phase/${pid}">Chương ${p.num}: ${esc(p.title)}</a><span aria-hidden="true">/</span><span>Kiểm tra</span></nav>
      <header class="page-head"><h1>Kiểm tra chương ${p.num}</h1><p class="lead">20 câu, cần đúng từ 16. Không có gợi ý, kết quả hiện sau khi nộp. ${c.done < c.total ? `Bạn còn ${c.total - c.done} bài chưa đạt; vẫn làm được để biết mình hổng ở đâu.` : ''}${rec ? ` Lần cao nhất: ${rec.best}/20.` : ''}</p></header>
      <form id="exam">${skeleton}</form>`,
      after: async () => {
        const f = $('#exam');
        try { await DP.loadChapter(pid); } catch (e) { if (f.isConnected) f.innerHTML = failBox('đề kiểm tra'); return; }
        if (!f.isConnected) return;
        const seed = pid + 'n' + (rec?.n || 0) + DP.today();
        const own = (window.PRACTICE[pid]?.exam || []).map((q, i) => ({ q, key: `${pid}.x${i}`, from: q.from }));
        const pool = p.core.flatMap((l) => (window.LESSON_CONTENT[l.id]?.quiz || []).map((q, i) => ({ q, key: `${l.id}.q${i}`, from: l.id })));
        const shuf = (a, s) => DP.shuffled(a.length, seed + s).map((i) => a[i]);
        const picked = shuf(own, 'a').slice(0, 12);
        const seen = new Set();
        for (const x of shuf(pool, 'b')) { if (picked.length >= 20) break; if (!seen.has(x.from)) { seen.add(x.from); picked.push(x); } }
        const qs = shuf(picked, 'c');
        f.innerHTML = `${qs.map((x, i) => `<fieldset class="quiz-q" id="eq${i}"><legend class="quiz-t">${i + 1}. ${rich(x.q.q)}</legend><div class="quiz-o">${DP.shuffled(x.q.options.length, seed + i).map((k) => `<label class="opt"><input type="radio" name="q${i}" value="${k}"><span>${rich(x.q.options[k])}</span></label>`).join('')}</div><div class="quiz-e"></div></fieldset>`).join('')}<div class="exam-bar"><p id="exN">0/${qs.length} câu đã chọn</p><button class="btn btn-primary">Nộp bài</button></div><div id="exR" tabindex="-1"></div>`;
        const left = () => qs.findIndex((_, i) => !f.elements['q' + i].value);
        f.addEventListener('change', () => { $('#exN').textContent = `${qs.filter((_, i) => f.elements['q' + i].value).length}/${qs.length} câu đã chọn`; });
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const l = left();
          if (l >= 0) { DP.toast(`Còn câu ${l + 1} chưa chọn.`); $('#eq' + l).scrollIntoView({ block: 'center' }); f.elements['q' + l][0].focus({ preventScroll: true }); return; }
          let ok = 0; const miss = [];
          qs.forEach((x, i) => {
            const v = +f.elements['q' + i].value, good = v === x.q.answer, box = $('#eq' + i);
            if (good) ok++; else { miss.push(x.from); DP.schedule(x.key, 1); }
            box.classList.add(good ? 'is-right' : 'is-wrong');
            $$('.opt', box).forEach((o) => { const r = $('input', o); r.disabled = true; if (+r.value === x.q.answer) o.classList.add('ok'); else if (r.checked) o.classList.add('no'); });
            $('.quiz-e', box).innerHTML = `<p><strong>${good ? 'Đúng.' : 'Chưa đúng.'}</strong> ${rich(x.q.explain)}</p>`;
          });
          const need = Math.ceil(qs.length * 0.8), pass = ok >= need, old = DP.get(DP.examKey(pid)) || {};
          const score = Math.round((ok / qs.length) * 20);
          DP.set(DP.examKey(pid), { n: (old.n || 0) + 1, best: Math.max(old.best || 0, score), last: score, at: Date.now(), miss: [...new Set(miss)], pass: old.pass || (pass ? Date.now() : 0) });
          DP.logAdd('e');
          const relearn = [...new Set(miss)].map(DP.lesson).filter(Boolean);
          $('.exam-bar', f).remove();
          const r = $('#exR');
          r.innerHTML = `<div class="${pass ? 'passed' : 'empty'}">${pass ? TICK : ''}<div><h2>${ok}/${qs.length} câu đúng. ${pass ? 'Bạn đã qua bài kiểm tra chương.' : `Cần ${need} câu để qua.`}</h2>${relearn.length ? `<p>Học lại ${relearn.length > 1 ? 'các bài này' : 'bài này'} rồi ${pass ? 'củng cố' : 'thử lại, lần sau đề sẽ khác'}:</p><ul class="weak">${relearn.map((x) => `<li><a href="${x.href}"><strong>${esc(x.t)}</strong></a></li>`).join('')}</ul>` : ''}<div class="btn-row"><a class="btn btn-primary" href="#/phase/${pid}${pass ? '?s=project' : ''}">${pass ? 'Sang dự án chương' : 'Về trang chương'}</a></div></div></div>`;
          r.scrollIntoView({ block: 'start' }); r.focus({ preventScroll: true });
          DP.refreshNav();
        });
      }
    };
  };

  /* ---------- Thực chiến ---------- */
  P.labDone = (l) => Array.from({ length: l.n }, (_, i) => DP.read(`${l.id}.v${i}`)).every(Boolean);
  const locked = (pid) => { const p = DP.phase(pid), c = DP.chapter(p); return c.done / c.total < 0.6 ? `Nên học xong chương ${p.num} trước` : ''; };
  P.arena = function (pid, aid) {
    if (pid) return arenaOne(pid, aid);
    const row = (href, done, t, d, meta, note) => `<li><a href="${href}">${mark(done ? 'pass' : 'new')}<span><strong>${esc(t)}</strong><span>${rich(d)}</span><small>${esc(meta)}${note ? `. ${esc(note)}` : ''}</small></span></a></li>`;
    return {
      title: 'Thực chiến',
      html: `<header class="page-head"><h1>Thực chiến</h1><p class="lead">Không có gợi ý, không nói trước cần kiến thức của bài nào, giống lúc đi làm. Làm sau khi học xong chương tương ứng.</p></header>
      <nav class="jump" aria-label="Các nhóm bài"><a href="#kits" data-jump="kits">Bộ kiểm tra trên máy bạn (${KITS.length})</a><a href="#cases" data-jump="cases">Sự cố và review (${ARENA.length})</a><a href="#labs" data-jump="labs">Lab (${LABS.length})</a></nav>
      <section class="block" id="kits"><div class="sec-head"><h2>Bộ kiểm tra trên máy bạn</h2><p>Tải một file, chạy bằng Node. Nó dựng tình huống hoặc gọi vào sản phẩm của bạn rồi chấm. Qua hết thì nhận mã để ghi vào tiến độ.</p></div><ul class="links">${KITS.map((k) => row(`#/kit/${k.id}`, DP.read('kit.' + k.id), k.t, k.d, `${mins(k.min)}, sau chương ${DP.phase(k.after).num}`, '')).join('')}</ul></section>
      <section class="block" id="cases"><div class="sec-head"><h2>Sự cố và review</h2><p>Làm ngay trên trang.</p></div>${PHASES.filter((p) => ARENA.some((a) => a.p === p.id)).map((p) => `<h3 class="grp">Chương ${p.num}: ${esc(p.title)}${locked(p.id) ? ` <span class="muted">${locked(p.id)}</span>` : ''}</h3><ul class="links">${ARENA.filter((a) => a.p === p.id).map((a) => row(`#/arena/${a.p}/${a.id}`, DP.get(`${a.p}.arena.${a.id}`)?.ok, a.t, a.sum, `${DP.TYPES[a.type]}, ${mins(a.min)}, ${levelName[a.level].toLowerCase()}`, '')).join('')}</ul>`).join('')}</section>
      <section class="block" id="labs"><div class="sec-head"><h2>Lab</h2><p>Dựng thật trên máy hoặc cloud, có hướng dẫn từng bước. Làm xong thì xoá đi và dựng lại theo phần thử thách ở cuối lab, không nhìn hướng dẫn.</p></div><ul class="links">${LABS.map((l) => row(`#/lab/${l.id}`, P.labDone(l), l.title, l.goal, `${mins(l.minutes)}, ${l.level.toLowerCase()}, chương ${DP.phase(l.phase).num}`, '')).join('')}</ul></section>`
    };
  };
  function arenaOne(pid, aid) {
    const a = ARENA.find((x) => x.p === pid && x.id === aid);
    if (!a) return P.notFound();
    const i = ARENA.indexOf(a), nx = ARENA[i + 1], key = `${pid}.arena.${aid}`;
    return {
      title: a.t, nav: 'arena',
      html: `<nav class="crumbs" aria-label="Đường dẫn"><a href="#/arena">Thực chiến</a><span aria-hidden="true">/</span><span>${levelName[a.level]}, khoảng ${mins(a.min)}</span></nav>
      <header class="page-head"><h1>${esc(a.t)}</h1><p class="lead">${rich(a.sum)}</p></header><section class="ex" id="arenaEx">${skeleton}</section>
      <nav class="pager" aria-label="Chuyển bài"><a href="#/arena"><small>Danh sách</small><span>Tất cả bài thực chiến</span></a>${nx ? `<a class="r" href="#/arena/${nx.p}/${nx.id}"><small>Bài sau</small><span>${esc(nx.t)}</span></a>` : ''}</nav>`,
      after: async () => {
        const el = $('#arenaEx');
        try { await DP.loadPractice(pid); } catch (e) { if (el.isConnected) el.innerHTML = failBox('bài thực chiến'); return; }
        if (!el.isConnected) return;
        const ex = window.PRACTICE[pid].arena.find((x) => x.id === aid);
        mounted.push(DP.practice.mount(el, ex, { id: key.replace(/\./g, '-'), key }));
        DP.highlight(el);
      }
    };
  }
  P.kit = function (id) {
    const k = KITS.find((x) => x.id === id);
    if (!k) return P.notFound();
    const done = DP.read('kit.' + k.id);
    return {
      title: k.t, nav: 'arena',
      html: `<nav class="crumbs" aria-label="Đường dẫn"><a href="#/arena">Thực chiến</a><span aria-hidden="true">/</span><span>${mins(k.min)}</span></nav>
      <header class="page-head"><h1>${esc(k.t)}</h1><p class="lead">${rich(k.d)}</p></header>
      <section class="block"><h2>Bạn phải làm gì</h2>${k.task.map((x) => `<p>${rich(x)}</p>`).join('')}<h3>Đạt khi</h3><ul>${k.pass.map((x) => `<li>${rich(x)}</li>`).join('')}</ul></section>
      <section class="block"><h2>Cách chạy</h2><p>Cần Node 24 trở lên. File chỉ là một script đọc được, không cài gì thêm, chỉ ghi trong thư mục nó tạo ra. Mở ra đọc trước khi chạy là thói quen tốt với mọi script tải từ mạng.</p>
        <p><a class="btn btn-primary" href="${DP.asset('kits/' + k.file)}" download="${k.file}">${IC.dl}Tải ${esc(k.file)}</a></p>${DP.codeBlock({ lang: 'bash', file: 'Terminal', src: k.run })}</section>
      <section class="block"><h2>Ghi nhận kết quả</h2>${done ? `<p class="verdict ok">${TICK}Đã qua bộ kiểm tra này.</p>` : `<form id="kitF" class="inline"><label for="kitC">Mã hoàn thành script in ra khi mọi tiêu chí đạt</label><div class="btn-row"><input id="kitC" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${k.id}-XXXX-XXXXXX"><button class="btn btn-primary">Ghi nhận</button></div><p id="kitE" class="err" role="alert"></p></form>`}
        <p class="muted small">Mã chỉ để bạn theo dõi tiến độ, không phải chứng chỉ. Bằng chứng thật là sản phẩm và số đo của bạn.</p></section>`,
      after: () => { const f = $('#kitF'); if (f) f.onsubmit = (e) => { e.preventDefault(); if (DP.checkCode(k.id, $('#kitC').value)) { DP.set('kit.' + k.id, Date.now()); DP.logAdd('p'); DP.toast('Đã ghi nhận.'); DP.render(); } else $('#kitE').textContent = `Mã không đúng. Chép nguyên dòng bắt đầu bằng ${k.id}- mà script in ra ở cuối.`; }; }
    };
  };
  P.labs = () => { const r = P.arena(); return { ...r, after: () => DP.jump('labs') }; };
  P.lab = function (id) {
    const l = DP.lab(id);
    if (!l) return P.notFound();
    const i = LABS.indexOf(l), prev = LABS[i - 1], next = LABS[i + 1], p = DP.phase(l.phase);
    return {
      title: l.title, nav: 'arena',
      html: `<nav class="crumbs" aria-label="Đường dẫn"><a href="#/arena">Thực chiến</a><span aria-hidden="true">/</span><a href="#/phase/${p.id}">Chương ${p.num}</a></nav>
      <header class="page-head"><h1>${esc(l.title)}</h1><p class="lead">${rich(l.goal)}</p><p class="muted">${mins(l.minutes)}, mức ${l.level.toLowerCase()}.</p></header>
      <div id="lab">${skeleton}</div>
      <nav class="pager" aria-label="Chuyển lab">${prev ? `<a href="#/lab/${prev.id}"><small>Lab trước</small><span>${esc(prev.title)}</span></a>` : '<span></span>'}${next ? `<a class="r" href="#/lab/${next.id}"><small>Lab sau</small><span>${esc(next.title)}</span></a>` : ''}</nav>`,
      after: async () => {
        const el = $('#lab'); let x;
        try { x = await DP.loadLab(id); } catch (e) { if (el.isConnected) el.innerHTML = failBox('lab'); return; }
        if (!el.isConnected) return;
        el.innerHTML = `${x.need?.length ? `<section class="boxed"><h2>Cần có trước</h2><ul>${x.need.map((n) => `<li>${rich(n)}</li>`).join('')}</ul></section>` : ''}
      ${x.cost ? `<section class="boxed pit"><h2>Chi phí</h2><p>${rich(x.cost)}</p></section>` : ''}
      <ol class="steps">${x.steps.map((s, k) => `<li><h2><span class="num">${k + 1}</span>${esc(s.t)}</h2><p>${rich(s.d)}</p>${s.code ? DP.codeBlock({ lang: s.lang, file: s.file, src: s.code }) : ''}</li>`).join('')}</ol>
      <section class="block"><h2>Kiểm chứng</h2><p class="muted">Lab tính là xong khi mọi mục dưới đây đúng trên máy bạn.${DP.read(id + '.done') && !P.labDone(l) ? ' Trước đây bạn đã đánh dấu xong lab này, hãy đối chiếu lại từng mục.' : ''}</p>${x.verify.map((v, k) => check(`${id}.v${k}`, rich(v))).join('')}</section>
      <section class="boxed pit"><h2>Lỗi hay gặp</h2><ul>${x.pitfalls.map((n) => `<li>${rich(n)}</li>`).join('')}</ul></section>
      ${x.challenge ? `<section class="block"><h2>Thử lại không nhìn hướng dẫn</h2><p>${rich(x.challenge.t)}</p><h3>Đạt khi</h3>${x.challenge.pass.map((n, k) => check(`${id}.c${k}`, rich(n))).join('')}</section>` : ''}`;
        DP.highlight(el);
      }
    };
  };

  /* ---------- Đích đến: 5 việc của mức master ---------- */
  const PROOF = {
    kit: (id) => { const k = KITS.find((x) => x.id === id); return k && { t: k.t, href: `#/kit/${id}`, ok: DP.read('kit.' + id), k: 'Bộ kiểm tra' }; },
    arena: (id) => { const [p, a] = id.split('/'); const x = ARENA.find((y) => y.p === p && y.id === a); return x && { t: x.t, href: `#/arena/${id}`, ok: !!DP.get(`${p}.arena.${a}`)?.ok, k: DP.TYPES[x.type] }; },
    lab: (id) => { const l = DP.lab(id); return l && { t: l.title, href: `#/lab/${id}`, ok: P.labDone(l), k: 'Lab' }; },
    exam: (id) => { const p = DP.phase(id); return p && { t: `Kiểm tra chương ${p.num}: ${p.title}`, href: `#/exam/${id}`, ok: DP.examPassed(id), k: 'Kiểm tra' }; },
    project: (id) => { const p = DP.phase(id); return p && { t: `Dự án: ${p.project.title}`, href: `#/phase/${id}?s=project`, ok: DP.chapter(p).project, k: 'Tự chấm' }; },
    cap: () => ({ t: CAPSTONE.name, href: '#/projects?s=capstone', ok: P.capDone(), k: 'Tự chấm' })
  };
  DP.proof = (x) => PROOF[x[0]]?.(x[1]);
  P.master = function () {
    return {
      title: 'Đích đến', nav: 'master',
      html: `<header class="page-head"><h1>Đích đến: năm việc bạn phải tự làm được</h1><p class="lead">Đây là cách khóa học hiểu chữ "master": nhận việc, làm xong và chứng minh được là đúng, không cần ai chỉ từng bước. Mỗi việc có bài dạy và bài kiểm chứng.</p></header>
      ${MASTER.map((m) => { const ls = m.teach.map(DP.lesson).filter(Boolean), d = ls.filter((l) => DP.passed(l.id)).length, pr = m.proof.map(DP.proof).filter(Boolean), pd = pr.filter((x) => x.ok).length; return `<section class="mst ${pd === pr.length ? 'is-done' : ''}" id="${m.id}"><h2>${esc(m.t)}</h2><p>${rich(m.d)}</p>
        <div class="mst-g"><div><h3>Bài dạy <span>${d}/${ls.length}</span></h3><ul>${ls.map((l) => `<li><a href="${l.href}">${mark(DP.stateOf(l))}<span>${esc(l.t)}</span></a></li>`).join('')}</ul></div><div><h3>Bài kiểm chứng <span>${pd}/${pr.length}</span></h3><ul>${pr.map((x) => `<li><a href="${x.href}">${mark(x.ok ? 'pass' : 'new')}<span>${esc(x.t)} <small>${x.k}</small></span></a></li>`).join('')}</ul></div></div></section>`; }).join('')}
      <section class="boxed"><h2>Điều khóa học không chứng minh thay bạn được</h2><ul><li>Dự án và phần viết là bạn tự chấm theo rubric. Nhờ một người đi làm xem lại vẫn tốt hơn.</li><li>Trực sự cố thật, làm việc nhóm và hệ thống có người dùng thật chỉ có được khi đi làm hoặc đóng góp mã nguồn mở.</li></ul></section>`
    };
  };

  /* ---------- Dự án ---------- */
  P.capDone = () => CAPSTONE.milestones.every((ms, mi) => ms.items.every((_, i) => DP.read(`cap.m${mi}.${i}`)));
  P.projects = function (q) {
    return {
      title: 'Dự án',
      html: `<header class="page-head"><h1>Dự án</h1><p class="lead">Mỗi chương có một dự án, phần lớn nối tiếp nhau trên cùng một sản phẩm. Cuối khóa là Capstone gộp tất cả.</p></header>
      <ul class="links proj">${PHASES.map((p) => { const c = DP.chapter(p); return `<li><a href="#/phase/${p.id}?s=project">${mark(c.project ? 'pass' : c.reqDone ? 'part' : 'new')}<span><strong>${esc(p.project.title)}</strong><span>${rich(p.project.desc)}</span><small>Chương ${p.num}, ${c.reqDone}/${c.reqs} tiêu chí</small></span></a></li>`; }).join('')}</ul>
      <section class="block" id="capstone"><div class="sec-head"><h2>Capstone: ${esc(CAPSTONE.name)}</h2><p>${esc(CAPSTONE.pitch)}</p></div>
        <dl class="arch">${CAPSTONE.architecture.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <h3>Các mốc</h3><div class="ms">${CAPSTONE.milestones.map((ms, mi) => `<section><h4>${esc(ms.t)}</h4>${ms.items.map((it, i) => check(`cap.m${mi}.${i}`, rich(it), 'small')).join('')}${ms.proof ? `<p class="muted small">Chứng minh: ${rich(ms.proof)}</p>` : ''}</section>`).join('')}</div>
        <h3>Thang chấm</h3>${CAPSTONE.levels ? rubric(CAPSTONE.levels) : ''}</section>
      <section class="block"><div class="sec-head"><h2>Dự án phụ theo trình độ</h2><p>Cần thêm bài tập hoặc portfolio thì chọn ở đây. Không bắt buộc.</p></div><ol class="lad">${LADDER.map((x) => `<li><strong>${esc(x.t)}</strong><p>${esc(x.d)}</p><small>${esc(x.skills.join(', '))}</small></li>`).join('')}</ol></section>`,
      after: () => { if (q?.s) DP.jump(q.s); }
    };
  };

  /* ---------- Sự nghiệp ---------- */
  P.career = () => ({
    title: 'Sự nghiệp',
    html: `<header class="page-head"><h1>Đi xin việc</h1><p class="lead">Nhà tuyển dụng muốn thấy bằng chứng bạn làm được. Phần này giúp bạn gom bằng chứng đã có trong khóa và tập nói về nó.</p></header>
      <section class="block"><h2>Việc bạn đã sẵn sàng làm</h2>${CAREER.skills.map((s, i) => check(`career.s${i}`, rich(s))).join('')}</section>
      <section class="block"><h2>Hồ sơ</h2><dl class="arch">${CAREER.portfolio.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>
      <section class="block"><h2>Câu hỏi phỏng vấn</h2><p class="muted">Nói thành tiếng trong 2 phút trước, rồi mới mở phần đối chiếu. Đánh dấu khi bạn nói được đủ ý mà không nhìn.</p>${CAREER.interview.map((g, gi) => `<h3 class="grp">${esc(g.t)}</h3>${g.q.map((q, qi) => { const [t, pts, from] = Array.isArray(q) ? q : [q]; const L = from && DP.lesson(from); return `<details class="mini"><summary>${mark(DP.read(`iv.${gi}.${qi}`) ? 'pass' : 'new')}<span>${esc(t)}</span></summary><div>${pts ? `<p class="ex-sub">Câu trả lời tốt có đủ các ý</p><ul>${pts.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}${L ? `<p><a href="${L.href}">Học lại: ${esc(L.t)}</a></p>` : ''}${check(`iv.${gi}.${qi}`, 'Tôi nói được đủ ý mà không nhìn', 'small')}</div></details>`; }).join('')}`).join('')}</section>
      <section class="block"><h2>Thói quen nên giữ</h2><ul>${CAREER.habits.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></section>`
  });

  /* ---------- Cách học ---------- */
  const dur = (weeks, h) => { const w = Math.max(1, Math.round((weeks * GUIDE.hoursPerWeek) / h)); return w < 9 ? `khoảng ${w} tuần` : `khoảng ${w} tuần, tức ${(Math.round((w / 4.33) * 10) / 10).toString().replace('.', ',')} tháng`; };
  P.guide = function () {
    const h = DP.store.read(DP.KEYS.pace, 12), tw = PHASES.reduce((a, p) => a + p.weeks, 0);
    const link = (id, t) => (DP.lab(id) ? `<a href="#/lab/${id}">${esc(t)}</a>` : KITS.some((k) => k.id === id) ? `<a href="#/kit/${id}">${esc(t)}</a>` : `<a href="#/phase/${id}">${esc(t)}</a>`);
    return {
      title: 'Cách học',
      html: `<header class="page-head"><h1>Cách học</h1><p class="lead">Bấm qua các bài thì nhanh nhưng không để lại gì. Trang này nói cách dùng khóa học để cuối cùng tự làm được việc.</p></header>
      <section class="block"><h2>Bạn học được bao nhiêu giờ mỗi tuần?</h2><div class="pace" role="radiogroup" aria-label="Số giờ học mỗi tuần">${GUIDE.paces.map((p) => `<button type="button" role="radio" aria-checked="${p.h === h}" data-act="pace" data-h="${p.h}"><strong>${p.h === 17.5 ? '15 đến 20' : p.h} giờ</strong><span>${esc(p.t)}</span></button>`).join('')}</div><p class="pace-r">Với nhịp này, cả khóa mất <strong>${dur(tw, h)}</strong>. Trang Hôm nay sẽ đặt mục tiêu bài mỗi tuần theo nhịp bạn chọn.</p></section>
      <section class="block"><h2>Một bài học đi qua những bước nào</h2><ol class="miles">${GUIDE.loop.map(([t, d]) => `<li><strong>${esc(t)}</strong><p>${rich(d)}</p></li>`).join('')}</ol></section>
      <section class="block"><h2>Khi nào một thứ được tính là xong</h2><div class="tbl wide" tabindex="0" role="region" aria-label="Khi nào tính là xong"><table><thead><tr><th scope="col">Phần</th><th scope="col">Xong khi</th><th scope="col">Ai chấm</th></tr></thead><tbody>${GUIDE.done.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td>${rich(r[1])}</td><td>${rich(r[2])}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="block"><h2>Các chặng</h2>${GUIDE.stages.map((s, i) => { const ps = s.ids.map(DP.phase); return `<details class="mini" ${i ? '' : 'open'}><summary><span>Chặng ${i + 1}: ${esc(s.t)} <span class="muted">${dur(ps.reduce((a, p) => a + p.weeks, 0), h)}</span></span></summary><div><p>${esc(s.why)}</p><p>${ps.map((p) => `<a href="#/phase/${p.id}">${p.num}. ${esc(p.title)}</a>`).join('<br>')}</p><div class="mst-g"><div><h3>Sau chặng này bạn làm được</h3><ul>${s.can.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>Đi tiếp khi</h3>${s.gate.map((g, gi) => check(`guide.s${i}.g${gi}`, esc(g), 'small')).join('')}</div></div></div></details>`; }).join('')}</section>
      <section class="block"><h2>Tuần học mẫu, 10 đến 12 giờ</h2><div class="tbl wide" tabindex="0" role="region" aria-label="Tuần học mẫu"><table><thead><tr><th scope="col">Ngày</th><th scope="col">Thời gian</th><th scope="col">Làm gì</th></tr></thead><tbody>${GUIDE.week.map(([d, t, w]) => `<tr><th scope="row">${esc(d)}</th><td>${esc(t)}</td><td>${esc(w)}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="block"><h2>Để đi được tới cuối</h2><ul>${GUIDE.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></section>
      <section class="block"><h2>Đang đi làm, cần gấp một kỹ năng</h2><div class="ms">${GUIDE.shortcuts.map((s) => `<section><h4>${esc(s.t)}</h4><ol>${s.steps.map(([id, t]) => `<li>${link(id, t)}</li>`).join('')}</ol><p class="muted small">${esc(s.note)}</p></section>`).join('')}</div></section>`
    };
  };

  /* ---------- Tiến độ ---------- */
  P.progress = function () {
    const o = DP.overall(), w = DP.weak(8), rev = Object.values(DP.state.review), strong = rev.filter((r) => (r.s || 0) >= 3).length;
    return {
      title: 'Tiến độ',
      html: `<header class="page-head"><h1>Tiến độ</h1><p class="lead">${o.done}/${o.total} bài đạt, ${o.exams}/${PHASES.length} bài kiểm tra chương, ${o.projects}/${PHASES.length} dự án, ${KITS.filter((k) => DP.read('kit.' + k.id)).length}/${KITS.length} bộ kiểm tra thực chiến.</p>${bar(o.pct, 'Tiến độ toàn khóa')}</header>
      <section class="block"><h2>Từng chương</h2><div class="tbl wide" tabindex="0" role="region" aria-label="Tiến độ từng chương"><table class="prog"><thead><tr><th scope="col">Chương</th><th scope="col">Bài đạt</th><th scope="col">Kiểm tra</th><th scope="col">Dự án</th></tr></thead><tbody>${PHASES.map((p) => { const c = DP.chapter(p), e = DP.get(DP.examKey(p.id)); return `<tr><th scope="row"><a href="#/phase/${p.id}">${p.num}. ${esc(p.title)}</a></th><td>${c.done}/${c.total}${c.read ? ` <span class="muted">(+${c.read} đã đọc)</span>` : ''}</td><td>${e ? `${c.exam ? 'Qua, ' : 'Chưa qua, '}${e.best}/20` : 'Chưa làm'}</td><td>${c.reqDone}/${c.reqs}</td></tr>`; }).join('')}</tbody></table></div></section>
      <section class="block"><h2>Trí nhớ</h2>${rev.length ? `<p>${rev.length} câu đang trong lịch ôn, ${strong} câu đã nhớ qua ít nhất 3 lần cách quãng, ${DP.due().length} câu đến hạn.</p>${DP.due().length ? '<a class="btn btn-primary" href="#/review">Ôn ngay</a>' : ''}` : '<p class="muted">Chưa có câu nào trong lịch ôn. Đạt một bài học là có.</p>'}</section>
      <section class="block"><h2>Phần còn yếu</h2>${w.length ? `<ul class="weak">${w.map((x) => `<li><a href="${x.L.href}"><strong>${esc(x.L.t)}</strong><span>${esc(x.why.join(', '))}</span></a></li>`).join('')}</ul>` : '<p class="muted">Chưa đủ dữ liệu để kết luận.</p>'}</section>
      <section class="block"><h2>Sao lưu</h2><p>Mọi thứ chỉ nằm trong trình duyệt này: tiến độ, bài đang viết dở, lịch ôn. Xoá dữ liệu trình duyệt là mất. Nên xuất file mỗi tuần một lần.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-act="export">Xuất file sao lưu</button><label class="btn">Nhập từ file<input type="file" accept="application/json" data-act="import" class="sr-only"></label><button type="button" class="btn btn-danger" data-act="reset">Xoá toàn bộ</button></div></section>`
    };
  };
  P.notFound = () => ({ title: 'Không tìm thấy', html: '<div class="empty"><h1>Không tìm thấy trang</h1><p>Đường dẫn này không có hoặc đã đổi.</p><a class="btn btn-primary" href="#/">Về trang Hôm nay</a></div>' });
})();
