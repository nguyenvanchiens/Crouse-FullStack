/* Worker chạy shell mô phỏng cho bài tập bash */
const V = self.location.search;
let mods = null;
self.onmessage = async (e) => {
  const { id, ex, src } = e.data;
  try {
    if (!mods) mods = Promise.all([import('../../vendor/bash.js' + V), import('./bash-grade.mjs' + V)]);
    const [shell, grade] = await mods;
    self.postMessage({ id, ...(await grade.gradeBash(shell, ex, src)) });
  } catch (err) {
    mods = null;
    self.postMessage({ id, fatal: String((err && err.message) || err) });
  }
};
