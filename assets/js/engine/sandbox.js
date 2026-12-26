/* Tạo mã nguồn cho worker chạy bài tập "code": code của người học + thư viện test nhỏ + các test.
 * Không dùng eval: cả đoạn được nạp như một worker riêng, nên CSP của trang vẫn chặt và vòng lặp vô hạn chỉ cần terminate().
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DPSandbox = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  // Thư viện chạy trong worker. Viết thành hàm rồi lấy nguồn bằng toString() để có tô màu và kiểm tra cú pháp.
  function lib() {
    const __real = { setTimeout: self.setTimeout.bind(self), clearTimeout: self.clearTimeout.bind(self), setInterval: self.setInterval.bind(self), clearInterval: self.clearInterval.bind(self), now: Date.now.bind(Date), perf: performance.now.bind(performance), Date: Date };
    const __logs = [];
    function __fmt(v, depth, seen) {
      depth = depth || 0; seen = seen || [];
      if (typeof v === 'string') return depth ? JSON.stringify(v) : v;
      if (typeof v === 'bigint') return v + 'n';
      if (typeof v === 'function') return '[Function' + (v.name ? ': ' + v.name : '') + ']';
      if (typeof v === 'symbol' || v === null || typeof v !== 'object') return Object.is(v, -0) ? '-0' : String(v);
      if (seen.includes(v)) return '[Circular]';
      if (v instanceof Error) return v.name + ': ' + v.message;
      if (v instanceof __real.Date) return isNaN(v) ? 'Invalid Date' : v.toISOString();
      if (v instanceof RegExp) return String(v);
      if (v instanceof Promise) return 'Promise {…}';
      if (depth > 4) return Array.isArray(v) ? '[…]' : '{…}';
      const next = seen.concat([v]), f = (x) => __fmt(x, depth + 1, next);
      if (Array.isArray(v)) return '[' + v.slice(0, 50).map(f).join(', ') + (v.length > 50 ? ', … (' + v.length + ' phần tử)' : '') + ']';
      if (v instanceof Map) return 'Map(' + v.size + ') {' + [...v].slice(0, 30).map((e) => f(e[0]) + ' => ' + f(e[1])).join(', ') + '}';
      if (v instanceof Set) return 'Set(' + v.size + ') {' + [...v].slice(0, 30).map(f).join(', ') + '}';
      const name = v.constructor && v.constructor !== Object && v.constructor.name ? v.constructor.name + ' ' : '';
      const keys = Object.keys(v);
      return name + '{' + (keys.length ? ' ' + keys.slice(0, 30).map((k) => (/^[\w$]+$/.test(k) ? k : JSON.stringify(k)) + ': ' + f(v[k])).join(', ') + ' ' : '') + '}';
    }
    function __eq(a, b, seen) {
      if (Object.is(a, b)) return true;
      if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
      seen = seen || [];
      if (seen.some((p) => p[0] === a && p[1] === b)) return true;
      const s = seen.concat([[a, b]]);
      if (a instanceof __real.Date || b instanceof __real.Date) return a instanceof __real.Date && b instanceof __real.Date && a.getTime() === b.getTime();
      if (a instanceof Error || b instanceof Error) return a instanceof Error && b instanceof Error && a.name === b.name && a.message === b.message;
      if (Array.isArray(a) !== Array.isArray(b)) return false;
      if (a instanceof Map || b instanceof Map) return a instanceof Map && b instanceof Map && a.size === b.size && [...a].every((e) => b.has(e[0]) && __eq(e[1], b.get(e[0]), s));
      if (a instanceof Set || b instanceof Set) return a instanceof Set && b instanceof Set && a.size === b.size && [...a].every((x) => b.has(x) || [...b].some((y) => __eq(x, y, s)));
      const ka = Object.keys(a), kb = Object.keys(b);
      return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && __eq(a[k], b[k], s));
    }
    class AssertionError extends Error { constructor(m) { super(m); this.name = 'AssertionError'; } }
    const __fail = (msg, extra) => { throw new AssertionError((msg ? msg + (extra ? '. ' : '') : '') + (extra || '')); };
    const __matchErr = (e, m) => m == null || (typeof m === 'function' ? e instanceof m : m instanceof RegExp ? m.test(String((e && e.message) || e)) : true);
    const assert = Object.assign((v, msg) => { if (!v) __fail(msg, msg ? '' : 'Điều kiện không đúng, nhận được ' + __fmt(v, 1)); }, {
      ok(v, msg) { assert(v, msg); },
      equal(a, b, msg) { if (!Object.is(a, b)) __fail(msg, 'Cần ' + __fmt(b, 1) + ', nhận được ' + __fmt(a, 1)); },
      notEqual(a, b, msg) { if (Object.is(a, b)) __fail(msg, 'Không được bằng ' + __fmt(b, 1)); },
      deepEqual(a, b, msg) { if (!__eq(a, b)) __fail(msg, 'Cần ' + __fmt(b, 1) + ', nhận được ' + __fmt(a, 1)); },
      near(a, b, eps, msg) { if (!(Math.abs(a - b) <= eps)) __fail(msg, 'Cần khoảng ' + b + ' (±' + eps + '), nhận được ' + __fmt(a, 1)); },
      atMost(a, b, msg) { if (!(a <= b)) __fail(msg, 'Cần ≤ ' + b + ', nhận được ' + __fmt(a, 1)); },
      atLeast(a, b, msg) { if (!(a >= b)) __fail(msg, 'Cần ≥ ' + b + ', nhận được ' + __fmt(a, 1)); },
      match(s, re, msg) { if (!re.test(String(s))) __fail(msg, 'Cần khớp ' + re + ', nhận được ' + __fmt(s, 1)); },
      throws(fn, m, msg) { let r; try { r = fn(); } catch (e) { if (!__matchErr(e, m)) __fail(msg, 'Lỗi được ném ra chưa đúng loại: ' + __fmt(e)); return e; } if (r && typeof r.then === 'function') r.then(() => {}, () => {}); __fail(msg, 'Cần ném lỗi nhưng hàm trả về ' + __fmt(r, 1)); },
      async rejects(p, m, msg) { let r; try { r = await (typeof p === 'function' ? p() : p); } catch (e) { if (!__matchErr(e, m)) __fail(msg, 'Lỗi trả về chưa đúng loại: ' + __fmt(e)); return e; } __fail(msg, 'Cần Promise bị reject nhưng nó trả về ' + __fmt(r, 1)); },
      fail(msg) { __fail(msg || 'Không được chạy tới đây'); }
    });
    // Hàm giả có ghi lại các lần gọi: const f = spy(async () => 1); f.calls.length
    function spy(impl) {
      const f = function (...args) { f.calls.push(args); return impl ? impl.apply(this, args) : undefined; };
      f.calls = [];
      Object.defineProperty(f, 'count', { get: () => f.calls.length });
      return f;
    }
    const __macro = () => new Promise((r) => __real.setTimeout(r, 0));
    const sleep = (ms) => new Promise((r) => __real.setTimeout(r, ms));
    // Đồng hồ giả: test được timeout, retry, TTL mà không phải chờ thật
    const clock = {
      t: 0, q: [], id: 1, on: false,
      install(start) {
        if (clock.on) clock.uninstall();
        clock.t = start == null ? 1700000000000 : start; clock.p0 = clock.t; clock.q = []; clock.on = true;
        const add = (fn, ms, args, every) => { const id = clock.id++; clock.q.push({ id, at: clock.t + Math.max(0, Number(ms) || 0), fn, args, every: every ? Math.max(1, Number(ms) || 0) : 0 }); return id; };
        const del = (id) => { clock.q = clock.q.filter((x) => x.id !== id); };
        self.setTimeout = (fn, ms, ...a) => add(fn, ms, a, false);
        self.setInterval = (fn, ms, ...a) => add(fn, ms, a, true);
        self.clearTimeout = del; self.clearInterval = del;
        class FakeDate extends __real.Date { constructor(...a) { if (a.length) super(...a); else super(clock.t); } static now() { return clock.t; } }
        self.Date = FakeDate;
        performance.now = () => clock.t - clock.p0;
        return clock;
      },
      async tick(ms) {
        const end = clock.t + ms;
        await __macro();
        for (let guard = 0; guard < 100000; guard++) {
          const nx = clock.q.filter((x) => x.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
          if (!nx) break;
          clock.t = Math.max(clock.t, nx.at);
          if (nx.every) nx.at += nx.every; else clock.q = clock.q.filter((x) => x !== nx);
          nx.fn(...nx.args);
          await __macro();
        }
        clock.t = end;
        await __macro();
      },
      uninstall() { self.setTimeout = __real.setTimeout; self.setInterval = __real.setInterval; self.clearTimeout = __real.clearTimeout; self.clearInterval = __real.clearInterval; self.Date = __real.Date; try { performance.now = __real.perf; } catch (e) { /* bỏ qua */ } clock.on = false; }
    };
    for (const k of ['log', 'info', 'warn', 'error', 'debug']) console[k] = (...a) => { if (__logs.length < 300) __logs.push(a.map((x) => __fmt(x)).join(' ')); };
  }

  const LIB = lib.toString().replace(/^function lib\(\) \{\n/, '').replace(/\}\s*$/, '');

  const count = (s) => s.split('\n').length;

  /* js: code người học đã bỏ kiểu và bỏ export. Trả về { src, offset } với offset = số dòng đứng trước code người học. */
  function build({ js, setup = '', tests = [], testMs = 3000 }) {
    const head = `${LIB}\nself.onunhandledrejection=(e)=>{if(e&&e.preventDefault)e.preventDefault();};\n(async()=>{let __tests;try{\n${setup}\n`;
    const body = `${js}\n`;
    const tail = `;__tests=[${tests.map((t) => `async()=>{${t.run}\n}`).join(',\n')}];\n}catch(e){self.postMessage({type:'crash',name:e&&e.name,message:String((e&&e.message)||e),stack:String((e&&e.stack)||''),logs:__logs});return;}\n`
      + `const out=[];for(let i=0;i<__tests.length;i++){self.postMessage({type:'start',i});const at=__logs.length;let t;try{await Promise.race([__tests[i](),new Promise((_,r)=>{t=__real.setTimeout(()=>r(new AssertionError('Quá ${testMs / 1000} giây chưa xong: có Promise không bao giờ resolve, hoặc chờ thật quá lâu')),${testMs});})]);out.push({ok:true});}catch(e){out.push({ok:false,name:e&&e.name,message:String((e&&e.message)||e),stack:String((e&&e.stack)||''),logs:__logs.slice(at)});}finally{__real.clearTimeout(t);if(clock.on)clock.uninstall();}}\n`
      + `self.postMessage({type:'done',out,logs:__logs});\n})();`;
    return { src: head + body + tail, offset: count(head) - 1 };
  }

  return { build };
});
