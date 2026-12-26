/* Worker chạy PostgreSQL (PGlite) trong trình duyệt. File wasm nén gzip được tải ở lần chạy SQL đầu tiên rồi nằm trong cache. */
const V = self.location.search;
const VENDOR = '../../vendor/';
let boot = null;
let loaded = 0;
const state = {};

async function gunzip(name, total) {
  const res = await fetch(new URL(VENDOR + name + V, self.location.href));
  if (!res.ok) throw new Error('Không tải được ' + name + ' (HTTP ' + res.status + ')');
  const count = new TransformStream({ transform(chunk, ctl) { loaded += chunk.byteLength; self.postMessage({ progress: Math.min(1, loaded / total) }); ctl.enqueue(chunk); } });
  return new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip')));
}

function start() {
  if (!boot) {
    loaded = 0;
    boot = (async () => {
      const TOTAL = 5400000;
      const [{ PGlite }, grade, wasm, initdb, data] = await Promise.all([
        import(VENDOR + 'pglite.js' + V),
        import('./pg-grade.mjs' + V),
        gunzip('pglite.wasm.gz', TOTAL).then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b)),
        gunzip('initdb.wasm.gz', TOTAL).then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b)),
        gunzip('pglite.data.gz', TOTAL).then((r) => r.blob())
      ]);
      const db = await PGlite.create({ pgliteWasmModule: wasm, initdbWasmModule: initdb, fsBundle: data });
      return { db, grade };
    })();
    boot.catch(() => { boot = null; });
  }
  return boot;
}

let queue = Promise.resolve();
self.onmessage = (e) => {
  const { id, op, key, ex, src } = e.data;
  queue = queue.then(async () => {
    try {
      const { db, grade } = await start();
      // ex được clone mỗi lần gửi nên dùng key để biết có phải vẫn là bài cũ không
      if (state.id !== key) { state.id = key; state.dirty = true; }
      state.key = ex;
      if (op === 'grade') self.postMessage({ id, ...(await grade.gradeSql(db, ex, src, state)) });
      else if (op === 'expected') self.postMessage({ id, table: await grade.expected(db, ex, state) });
      else self.postMessage({ id });
    } catch (err) {
      state.dirty = true;
      self.postMessage({ id, fatal: String((err && err.message) || err) });
    }
  });
};
