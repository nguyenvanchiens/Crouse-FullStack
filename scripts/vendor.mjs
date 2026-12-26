// Đóng gói lại thư viện phía trình duyệt trong assets/vendor/ (chỉ cần chạy khi muốn nâng phiên bản).
//   mkdir -p .vendor && cd .vendor && npm init -y
//   npm i esbuild typescript@6 @electric-sql/pglite just-bash js-yaml codemirror @codemirror/{state,view,commands,language,autocomplete,lang-javascript,lang-sql,lang-yaml,lang-json,legacy-modes,lint} @lezer/highlight
//   node ../scripts/vendor.mjs node_modules
// PGlite: Apache-2.0, TypeScript: Apache-2.0, just-bash: Apache-2.0, js-yaml: MIT, CodeMirror: MIT.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const NM = path.resolve(process.argv[2] || 'node_modules');
const OUT = path.resolve(process.argv[3] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'vendor'));
const TMP = path.join(NM, '.devpath-vendor');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const { build } = await import(pathToFileURL(path.join(NM, 'esbuild/lib/main.js')).href).then((m) => m.default || m);

// Module của Node mà thư viện có nhắc tới nhưng không dùng khi chạy trong trình duyệt
const stubFile = path.join(TMP, 'stub.mjs');
fs.writeFileSync(stubFile, `const no = () => { throw new Error('Không hỗ trợ trong trình duyệt'); };
export const createRequire = () => no, readFileSync = no, existsSync = () => false, join = (...a) => a.join('/'), dirname = no, resolve = no, readFile = no, gunzipSync = no, gzipSync = no, constants = {}, createGzip = no, createGunzip = no, deflateSync = no, inflateSync = no, brotliCompressSync = no, brotliDecompressSync = no, zstdDecompressSync = no, zstdCompressSync = no;
export default {};\n`);
const stub = { name: 'stub', setup(b) { b.onResolve({ filter: /^(node:)?(fs|fs\/promises|path|module|url|zlib|crypto|os|worker_threads|ws)$/ }, () => ({ path: stubFile })); } };
const bundle = async (name, code, opts = {}) => {
  const entry = path.join(TMP, name + '.entry.js');
  fs.writeFileSync(entry, code);
  await build({ entryPoints: [entry], bundle: true, minify: true, format: 'esm', platform: 'browser', target: 'es2022', outfile: path.join(OUT, name), plugins: [stub], legalComments: 'none', logLevel: 'error', nodePaths: [NM], ...opts });
};
const only = process.argv[4];
const step = async (name, fn) => { if (only && only !== name) return; await fn(); console.log('xong', name); };

await step('pglite', async () => {
  const dist = path.join(NM, '@electric-sql/pglite/dist');
  await bundle('pglite.js', `export { PGlite } from ${JSON.stringify(path.join(dist, 'index.js'))};`);
  for (const f of ['pglite.wasm', 'initdb.wasm', 'pglite.data']) fs.writeFileSync(path.join(OUT, f + '.gz'), zlib.gzipSync(fs.readFileSync(path.join(dist, f)), { level: 9 }));
});
await step('bash', () => bundle('bash.js', `export { Bash, defineCommand } from ${JSON.stringify(path.join(NM, 'just-bash/dist/bundle/browser.js'))};`));
await step('typescript', async () => {
  const lib = path.join(NM, 'typescript/lib');
  await build({ entryPoints: [path.join(lib, 'typescript.js')], minify: true, outfile: path.join(OUT, 'typescript.min.js'), legalComments: 'none', logLevel: 'error' });
  const names = fs.readdirSync(lib).filter((f) => /^lib\.(es5|es20(1[5-9]|2[0-5])(\.[a-z0-9.]+)?|decorators(\.legacy)?)\.d\.ts$/.test(f) && !/\.full\./.test(f));
  const { createRequire } = await import('node:module');
  const ts = createRequire(import.meta.url)(path.join(lib, 'typescript.js'));
  const printer = ts.createPrinter({ removeComments: true });
  // Giữ từng file riêng vì có file là module (có export {}), gộp lại sẽ làm hỏng khai báo toàn cục
  const libs = Object.fromEntries(names.map((f) => [f, printer.printFile(ts.createSourceFile(f, fs.readFileSync(path.join(lib, f), 'utf8').replace(/^\/\/\/ <reference.*$/gm, ''), ts.ScriptTarget.ES2023)).replace(/^ {4,}/gm, (m) => ' '.repeat(m.length / 4))]).filter(([, t]) => t.trim()));
  fs.writeFileSync(path.join(OUT, 'ts-lib.js'), 'self.TS_LIB = ' + JSON.stringify(libs) + ';\n');
});
await step('yaml', async () => { fs.copyFileSync(path.join(NM, 'js-yaml/dist/browser/js-yaml.umd.min.js'), path.join(OUT, 'js-yaml.min.js')); });
await step('codemirror', () => bundle('codemirror.js', fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'codemirror-entry.js'), 'utf8'), { format: 'iife', globalName: 'DPEditorLib' }));
for (const f of fs.readdirSync(OUT)) console.log(f.padEnd(24), (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' KB');
