/* Worker kiểm tra kiểu và dịch TypeScript. Compiler chỉ được tải khi người học chạy bài "code" đầu tiên. */
const V = self.location.search;
let ready = null;
function load() {
  if (!ready) {
    ready = (async () => {
      self.importScripts('../../vendor/typescript.min.js' + V, '../../vendor/ts-lib.js' + V, 'ts-check.js' + V);
    })();
  }
  return ready;
}
self.onmessage = async (e) => {
  const { id, ex, code, warm } = e.data;
  try {
    await load();
    if (warm) { self.DPTs.compile(self.ts, self.TS_LIB, { lang: 'ts' }, 'const a = 1;'); return; }
    self.postMessage({ id, ...self.DPTs.compile(self.ts, self.TS_LIB, ex, code) });
  } catch (err) {
    ready = null;
    self.postMessage({ id, fatal: String((err && err.message) || err) });
  }
};
