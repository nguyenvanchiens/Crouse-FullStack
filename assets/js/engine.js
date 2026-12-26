/* Điều phối các worker chấm bài. Mỗi bộ chạy chỉ được tải khi người học bấm chạy bài đầu tiên thuộc loại đó. */
(function () {
  'use strict';
  const DP = window.DP;
  const base = () => new URL('.', document.baseURI).href;
  const url = (p) => base() + DP.asset(p);

  function channel(path, opts, limitMs, slowMs) {
    let w = null, seq = 0, warm = false;
    const wait = new Map();
    const kill = (msg) => { if (w) w.terminate(); w = null; warm = false; for (const [, p] of wait) p.no(new Error(msg)); wait.clear(); };
    function open() {
      if (w) return w;
      w = new Worker(url(path), opts);
      w.onmessage = (e) => {
        const { id, progress, fatal } = e.data;
        if (progress != null) { for (const [, p] of wait) { p.onProgress?.(progress); p.touch(); } return; }
        const p = wait.get(id);
        if (!p) return;
        wait.delete(id); clearTimeout(p.t); warm = true;
        if (fatal) p.no(new Error(fatal)); else p.ok(e.data);
      };
      w.onerror = (e) => { e.preventDefault?.(); kill('Không khởi động được bộ chấm. Kiểm tra kết nối mạng rồi bấm chạy lại.'); };
      return w;
    }
    return {
      ask(msg, onProgress) {
        const id = ++seq;
        return new Promise((ok, no) => {
          const p = { ok, no, onProgress };
          const arm = () => { clearTimeout(p.t); p.t = setTimeout(() => kill(warm ? 'Chạy quá lâu nên đã dừng. Kiểm tra vòng lặp vô hạn hoặc câu lệnh quét quá nhiều dữ liệu.' : 'Tải bộ chấm quá lâu. Kiểm tra kết nối mạng rồi bấm chạy lại.'), warm ? limitMs : slowMs); };
          p.touch = arm;
          wait.set(id, p);
          try { open().postMessage({ id, ...msg }); arm(); } catch (e) { wait.delete(id); no(e); }
        });
      },
      kill
    };
  }
  const ts = channel('js/engine/ts-worker.js', undefined, 15000, 60000);
  const pg = channel('js/engine/pg-worker.js', { type: 'module' }, 20000, 90000);
  const sh = channel('js/engine/bash-worker.js', { type: 'module' }, 15000, 60000);

  function runJs(src, ms) {
    return new Promise((resolve) => {
      const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      const w = new Worker(u);
      let at = -1;
      const end = (r) => { clearTimeout(t); w.terminate(); URL.revokeObjectURL(u); resolve(r); };
      const t = setTimeout(() => end({ hang: true, at }), ms);
      w.onmessage = (e) => { if (e.data.type === 'start') at = e.data.i; else end(e.data); };
      w.onerror = (e) => { e.preventDefault(); end({ type: 'crash', message: e.message, line: e.lineno }); };
    });
  }
  // Tìm dòng trong bài làm từ stack trace của worker
  function lineOf(stack, offset, map) {
    const m = /(?:blob:[^\s)]*?|<anonymous>):(\d+):\d+/.exec(stack || '');
    if (!m) return null;
    const js = +m[1] - offset;
    return js > 0 ? window.DPTs.mapLine(map, js) : null;
  }

  DP.engine = {
    /* Trả về { ok, results: [{ n, ok, why, line, group }], logs } */
    async code(ex, code) {
      await Promise.all([DP.script('js/engine/ts-check.js'), DP.script('js/engine/sandbox.js')]);
      const c = await ts.ask({ ex: { lang: ex.lang, types: ex.types, setupTypes: ex.setupTypes, anyOk: ex.anyOk }, code });
      const results = [], isTs = ex.lang !== 'js';
      if (isTs || c.errors.length) results.push({ n: isTs ? 'TypeScript strict không báo lỗi' : 'Đúng cú pháp', ok: !c.errors.length, line: c.errors[0]?.line, why: c.errors.slice(0, 4).map((e) => `Dòng ${e.line}: ${e.vi || ''} ${e.msg && e.msg !== 'any' && e.msg !== 'import' ? '(' + e.msg + ')' : ''}`.trim()).join('\n') });
      const lines = c.errors.map((e) => e.line);
      (ex.types || []).forEach((t, i) => results.push({ n: t.n, ok: !c.types[i] && c.js != null, why: c.types[i] ? `${t.why}\n(${c.types[i].msg})` : c.js == null ? 'Chưa kiểm tra được vì code còn lỗi cú pháp.' : undefined }));
      let logs = [];
      if (c.js == null) (ex.tests || []).forEach((t) => results.push({ n: t.n, ok: false, skip: true, why: 'Chưa chạy vì code còn lỗi cú pháp.' }));
      else {
        const b = window.DPSandbox.build({ js: c.js, setup: ex.setup, tests: ex.tests });
        const r = await runJs(b.src, Math.max(8000, ex.tests.length * 3500));
        logs = r.logs || [];
        if (r.type === 'done') {
          ex.tests.forEach((t, i) => {
            const o = r.out[i], own = o.ok ? null : lineOf(o.stack, b.offset, c.map);
            const inCode = own && own <= code.split('\n').length && o.name !== 'AssertionError' ? own : null;
            if (inCode) lines.push(inCode);
            results.push({ n: t.n, ok: o.ok, line: inCode || undefined, got: o.ok ? undefined : (o.name && o.name !== 'AssertionError' ? o.name + ': ' : '') + o.message, why: o.ok ? undefined : t.why });
          });
        } else {
          const line = r.hang ? null : lineOf(r.stack, b.offset, c.map);
          if (line) lines.push(line);
          const why = r.hang ? 'Code không dừng lại, có thể là vòng lặp vô hạn. Kiểm tra điều kiện thoát của vòng lặp hoặc đệ quy.' : `Code bị lỗi ngay khi nạp${line ? ' ở dòng ' + line : ''}: ${r.message}`;
          ex.tests.forEach((t, i) => results.push({ n: t.n, ok: r.hang ? i < r.at : false, skip: r.hang ? i > r.at : i > 0, line: line || undefined, why: r.hang && i > r.at ? 'Chưa chạy tới vì test trước bị treo.' : i === 0 || r.hang ? why : 'Chưa chạy vì code lỗi khi nạp.' }));
        }
      }
      return { ok: results.length > 0 && results.every((x) => x.ok), results, logs, lines: [...new Set(lines)] };
    },
    async sql(ex, src, key, onProgress) { const { type, t, task, hints, wrong, after, ...rest } = ex; const r = await pg.ask({ op: 'grade', key, ex: rest, src }, onProgress); return { ...r, lines: r.error?.line ? [r.error.line] : [] }; },
    async expected(ex, key, onProgress) { return (await pg.ask({ op: 'expected', key, ex: { schema: ex.schema, solution: ex.solution } }, onProgress)).table; },
    async bash(ex, src) { const { files, modes, cwd, env, cmds, twice, checks, solution } = ex; return sh.ask({ ex: { files, modes, cwd, env, cmds, twice, checks, solution }, src }); },
    async plain(type, ex, value) {
      await DP.script('js/engine/grade.js');
      if (type === 'write' && ex.lang === 'yaml') await DP.script('vendor/js-yaml.min.js');
      if (type === 'write' && ex.lang !== 'yaml') return window.DPGrade.write(ex, value);
      return window.DPGrade[type](ex, value);
    }
  };
})();
