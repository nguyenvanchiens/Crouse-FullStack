// Chạy bộ chấm bài trong Node bằng đúng các file mà trình duyệt dùng (assets/js/engine, assets/vendor)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { Worker } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
const file = (...p) => path.join(ROOT, 'assets', ...p);
const url = (...p) => pathToFileURL(file(...p)).href;

globalThis.window = globalThis;
globalThis.self = globalThis;
export const loadData = (rel) => vm.runInThisContext(fs.readFileSync(file('js/data', rel), 'utf8'), { filename: rel });

export const Grade = require(file('js/engine/grade.js'));
Grade.jsyaml = require(file('vendor/js-yaml.min.js'));
const Sandbox = require(file('js/engine/sandbox.js'));
const Ts = require(file('js/engine/ts-check.js'));

let ts, lib;
export function compile(ex, code) {
  if (!ts) { ts = require(file('vendor/typescript.min.js')); vm.runInThisContext(fs.readFileSync(file('vendor/ts-lib.js'), 'utf8')); lib = globalThis.TS_LIB; }
  return Ts.compile(ts, lib, ex, code);
}

const PRELUDE = `const {parentPort:__pp}=require('node:worker_threads');globalThis.self=globalThis;self.postMessage=(m)=>__pp.postMessage(m);process.on('unhandledRejection',()=>{});\n`;
export function runJs(ex, js, ms = 8000) {
  const { src } = Sandbox.build({ js, setup: ex.setup, tests: ex.tests });
  return new Promise((resolve) => {
    let at = -1, done = false;
    const w = new Worker(PRELUDE + src, { eval: true });
    const end = (r) => { if (done) return; done = true; clearTimeout(t); w.terminate(); resolve(r); };
    const t = setTimeout(() => end({ hang: true, at }), ms);
    w.on('message', (m) => { if (m.type === 'start') at = m.i; else end(m); });
    w.on('error', (e) => end({ type: 'crash', message: String(e.stack || e).slice(0, 400) }));
  });
}
// Trả về cùng dạng { ok, results } với các loại bài khác
export async function gradeCode(ex, code) {
  const c = compile(ex, code);
  const results = [];
  if (ex.lang !== 'js' || c.errors.length) results.push({ n: ex.lang === 'js' ? 'Đúng cú pháp' : 'TypeScript strict không báo lỗi', ok: !c.errors.length, why: c.errors.map((e) => `dòng ${e.line}: ${e.vi || e.msg} [${e.msg}]`).join(' | ') });
  (ex.types || []).forEach((t, i) => results.push({ n: t.n, ok: !c.types[i], why: c.types[i] ? `${t.why} [${c.types[i].msg}]` : undefined }));
  if (c.js != null) {
    const r = await runJs(ex, c.js);
    if (r.type === 'done') ex.tests.forEach((t, i) => results.push({ n: t.n, ok: r.out[i].ok, why: r.out[i].ok ? undefined : `${t.why} [${r.out[i].message}]` }));
    else results.push({ n: r.hang ? 'Chạy xong trong thời gian cho phép' : 'Code chạy được', ok: false, why: r.hang ? `treo ở test ${r.at + 1}` : r.message });
  }
  return { ok: results.length > 0 && results.every((r) => r.ok), results };
}

let pg = null;
export async function gradeSql(ex, src) {
  if (!pg) {
    const { PGlite } = await import('@electric-sql/pglite'); // bản cho Node; trang web dùng bản đóng gói cùng phiên bản trong assets/vendor
    const mod = await import(url('js/engine/pg-grade.mjs'));
    const saved = globalThis.window; delete globalThis.window; // PGlite thấy window là tưởng đang ở trình duyệt
    const db = await PGlite.create();
    globalThis.window = saved;
    pg = { db, mod, state: {} };
  }
  return pg.mod.gradeSql(pg.db, ex, src, pg.state);
}

let bash = null;
export async function gradeBash(ex, src) {
  if (!bash) bash = { shell: await import(url('vendor/bash.js')), mod: await import(url('js/engine/bash-grade.mjs')) };
  return bash.mod.gradeBash(bash.shell, ex, src);
}
export async function closeAll() { if (pg) await pg.db.close().catch(() => {}); }
