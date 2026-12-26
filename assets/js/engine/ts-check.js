/* Kiểm tra kiểu (strict) và chuyển TypeScript của người học sang JavaScript.
 * Nhận sẵn compiler `ts` và khai báo thư viện `libs` ({ tên file: nội dung }), nên dùng được cả trong worker lẫn Node.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DPTs = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  // Khai báo cho môi trường chạy bài tập: phần nhỏ của DOM/Node mà code backend hay dùng, cộng thư viện test
  const GLOBALS = `
declare var console: { log(...a: unknown[]): void; info(...a: unknown[]): void; warn(...a: unknown[]): void; error(...a: unknown[]): void; debug(...a: unknown[]): void };
declare function setTimeout<A extends unknown[]>(fn: (...a: A) => void, ms?: number, ...a: A): number;
declare function clearTimeout(id?: number): void;
declare function setInterval<A extends unknown[]>(fn: (...a: A) => void, ms?: number, ...a: A): number;
declare function clearInterval(id?: number): void;
declare function queueMicrotask(fn: () => void): void;
declare function structuredClone<T>(v: T): T;
declare var performance: { now(): number };
interface AbortSignal { readonly aborted: boolean; readonly reason: any; throwIfAborted(): void; addEventListener(t: 'abort', fn: () => void, o?: { once?: boolean }): void; removeEventListener(t: 'abort', fn: () => void): void }
declare var AbortSignal: { timeout(ms: number): AbortSignal; abort(reason?: unknown): AbortSignal };
declare class AbortController { readonly signal: AbortSignal; abort(reason?: unknown): void }
declare class DOMException extends Error { constructor(message?: string, name?: string) }
declare class TextEncoder { encode(s?: string): Uint8Array<ArrayBuffer> }
declare class TextDecoder { constructor(label?: string, o?: { fatal?: boolean }); decode(b?: ArrayBuffer | ArrayBufferView, o?: { stream?: boolean }): string }
declare class URLSearchParams { constructor(init?: string | Record<string, string> | string[][]); get(k: string): string | null; getAll(k: string): string[]; has(k: string): boolean; set(k: string, v: string): void; append(k: string, v: string): void; delete(k: string): void; toString(): string; entries(): IterableIterator<[string, string]>; [Symbol.iterator](): IterableIterator<[string, string]> }
declare class URL { constructor(u: string, base?: string | URL); href: string; origin: string; protocol: string; host: string; hostname: string; port: string; pathname: string; search: string; hash: string; username: string; password: string; readonly searchParams: URLSearchParams; toString(): string; static canParse(u: string, base?: string): boolean }
declare function btoa(s: string): string;
declare function atob(s: string): string;
declare var crypto: { randomUUID(): string; getRandomValues<T extends ArrayBufferView>(a: T): T; subtle: any };
declare class Headers { constructor(init?: Record<string, string> | [string, string][]); get(k: string): string | null; set(k: string, v: string): void; has(k: string): boolean; append(k: string, v: string): void; delete(k: string): void }
declare class Response { constructor(body?: string | null, init?: { status?: number; statusText?: string; headers?: Record<string, string> }); readonly ok: boolean; readonly status: number; readonly headers: Headers; json(): Promise<any>; text(): Promise<string> }
interface RequestInit { method?: string; headers?: Record<string, string>; body?: string | null; signal?: AbortSignal | null; redirect?: string; credentials?: string }
declare function fetch(u: string | URL, init?: RequestInit): Promise<Response>;
interface AssertFn {
  (v: unknown, msg?: string): asserts v;
  ok(v: unknown, msg?: string): void; equal(a: unknown, b: unknown, msg?: string): void; notEqual(a: unknown, b: unknown, msg?: string): void; deepEqual(a: unknown, b: unknown, msg?: string): void;
  near(a: number, b: number, eps: number, msg?: string): void; atMost(a: number, b: number, msg?: string): void; atLeast(a: number, b: number, msg?: string): void; match(s: unknown, re: RegExp, msg?: string): void;
  throws(fn: () => unknown, m?: any, msg?: string): any; rejects(p: Promise<unknown> | (() => Promise<unknown>), m?: any, msg?: string): Promise<any>; fail(msg?: string): never;
}
declare const assert: AssertFn;
declare const clock: { install(start?: number): void; tick(ms: number): Promise<void>; uninstall(): void };
declare function spy<A extends any[], R>(impl?: (...a: A) => R): ((...a: A) => R) & { calls: A[]; readonly count: number };
declare function sleep(ms: number): Promise<void>;
`;

  // Lời giải thích tiếng Việt cho các mã lỗi TypeScript người mới hay gặp
  const VI = {
    1002: 'Chuỗi chưa đóng nháy.', 1005: 'Sai cú pháp: thiếu ký tự được nêu trong thông báo.', 1109: 'Thiếu một biểu thức ở đây.', 1128: 'Dư hoặc thiếu dấu ngoặc ở phía trên.', 1160: 'Template string chưa đóng dấu `.',
    2304: 'Tên này chưa được khai báo (hoặc gõ sai).', 2307: 'Bài tập chạy trong trình duyệt nên không import được gói ngoài.', 2322: 'Gán giá trị sai kiểu.', 2339: 'Kiểu này không có thuộc tính đó. Nếu là union, hãy thu hẹp kiểu (narrowing) trước.', 2345: 'Đối số truyền vào sai kiểu.',
    2349: 'Đang gọi một thứ không phải hàm.', 2352: 'Ép kiểu giữa hai kiểu không liên quan.', 2353: 'Object có thuộc tính thừa so với kiểu đã khai báo.', 2355: 'Hàm khai báo trả về giá trị nhưng không có return.', 2365: 'Toán tử không dùng được với hai kiểu này.', 2366: 'Có nhánh không return.', 2531: 'Giá trị có thể là null.', 2532: 'Giá trị có thể là undefined.',
    2551: 'Tên thuộc tính gõ sai.', 2552: 'Tên này chưa được khai báo, có thể gõ sai.', 2554: 'Sai số lượng đối số.', 2564: 'Thuộc tính của class chưa được gán trong constructor.', 2578: 'Đoạn này đáng lẽ phải bị TypeScript từ chối nhưng kiểu của bạn lại cho qua.', 2741: 'Thiếu thuộc tính bắt buộc.', 2769: 'Không có cách gọi nào khớp với các đối số này.',
    7006: 'Tham số chưa có kiểu nên bị ngầm hiểu là any.', 7031: 'Biến trong destructuring chưa có kiểu nên bị ngầm hiểu là any.', 7053: 'Dùng khoá không chắc tồn tại để truy cập object.', 18046: 'Giá trị có kiểu unknown: phải kiểm tra kiểu trước khi dùng.', 18047: 'Giá trị có thể là null.', 18048: 'Giá trị có thể là undefined.', 18004: 'Biến dùng dạng viết tắt chưa được khai báo.', 2540: 'Thuộc tính này là readonly.', 2820: 'Giá trị không nằm trong union cho phép.'
  };

  const cache = {};
  function sourceFile(ts, name, text) {
    const c = cache[name];
    if (c && c.text === text) return c.sf;
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.ES2023, true);
    cache[name] = { text, sf };
    return sf;
  }

  /* ex: { lang, setupTypes, types: [{ n, code, why }], anyOk } ; code: bài làm. Trả về { js, map, errors, types } */
  function compile(ts, libs, ex, code) {
    const isTs = ex.lang !== 'js';
    const user = String(code).replace(/\r\n?/g, '\n');
    const userLines = user.split('\n').length;
    // Mỗi kiểm tra kiểu nằm trong một khối riêng sau code của người học, nhớ khoảng dòng để biết lỗi thuộc kiểm tra nào
    let text = user + '\n';
    const ranges = [];
    for (const t of (isTs && ex.types) || []) {
      const from = text.split('\n').length;
      text += `{\n${t.code}\n}\n`;
      ranges.push([from, text.split('\n').length - 1]);
    }
    const file = isTs ? '/bai-lam.ts' : '/bai-lam.js';
    const files = { '/globals.d.ts': GLOBALS + (ex.setupTypes || ''), [file]: text };
    for (const [n, t] of Object.entries(libs)) files['/' + n] = t;
    const options = {
      strict: true, noLib: true, target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext, moduleDetection: ts.ModuleDetectionKind.Force, noEmit: true,
      allowJs: true, checkJs: false, experimentalDecorators: true, noImplicitReturns: false, skipLibCheck: true, types: []
    };
    const host = {
      getSourceFile: (n) => (files[n] == null ? undefined : n === file ? ts.createSourceFile(n, files[n], options.target, true) : sourceFile(ts, n, files[n])),
      getDefaultLibFileName: () => '/lib.es5.d.ts', writeFile() {}, getCurrentDirectory: () => '/', getCanonicalFileName: (f) => f, useCaseSensitiveFileNames: () => true, getNewLine: () => '\n',
      fileExists: (n) => files[n] != null, readFile: (n) => files[n]
    };
    const program = ts.createProgram(Object.keys(files), options, host);
    const sf = program.getSourceFile(file);
    const syntactic = program.getSyntacticDiagnostics(sf);
    const diags = syntactic.length || !isTs ? syntactic : [...syntactic, ...program.getSemanticDiagnostics(sf)];
    const errors = [], types = ranges.map(() => null);
    for (const d of diags) {
      const line = d.start == null ? 1 : sf.getLineAndCharacterOfPosition(d.start).line + 1;
      const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n').split('\n').slice(0, 2).join(' ');
      const k = ranges.findIndex(([a, b]) => line >= a && line <= b);
      if (k >= 0) { if (!types[k]) types[k] = { code: d.code, msg, vi: VI[d.code] }; } else if (line <= userLines) errors.push({ line, code: d.code, msg, vi: VI[d.code] });
      else errors.push({ line: userLines, code: d.code, msg, vi: VI[d.code] });
    }
    // Không cho dùng any để né kiểu, trừ khi đề cho phép
    if (isTs && !ex.anyOk) {
      const visit = (n) => { if (n.kind === ts.SyntaxKind.AnyKeyword) { const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1; if (line <= userLines) errors.push({ line, code: 0, msg: 'any', vi: 'Có dùng kiểu any. any tắt kiểm tra kiểu nên bài này không chấp nhận; dùng unknown, generic hoặc kiểu cụ thể.' }); } ts.forEachChild(n, visit); };
      visit(sf);
    }
    for (const st of sf.statements) if (ts.isImportDeclaration(st) && !(st.importClause && st.importClause.isTypeOnly)) { const line = sf.getLineAndCharacterOfPosition(st.getStart(sf)).line + 1; if (!errors.some((e) => e.line === line)) errors.push({ line, code: 2307, msg: 'import', vi: VI[2307] }); }
    if (syntactic.length) return { errors, types, js: null };

    const strip = (ctx) => (node) => {
      const f = ctx.factory;
      const drop = (n) => { const m = ts.canHaveModifiers(n) && ts.getModifiers(n); return m && m.some((x) => x.kind === ts.SyntaxKind.ExportKeyword) ? [...(ts.getDecorators(n) || []), ...m.filter((x) => x.kind !== ts.SyntaxKind.ExportKeyword && x.kind !== ts.SyntaxKind.DefaultKeyword)] : null; };
      const out = [];
      for (const s of node.statements) {
        if (ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) continue;
        if (ts.isExportAssignment(s)) { out.push(f.createExpressionStatement(s.expression)); continue; }
        const m = drop(s);
        if (!m) out.push(s);
        else if (ts.isFunctionDeclaration(s)) out.push(f.updateFunctionDeclaration(s, m, s.asteriskToken, s.name || f.createIdentifier('macDinh'), s.typeParameters, s.parameters, s.type, s.body));
        else if (ts.isClassDeclaration(s)) out.push(f.updateClassDeclaration(s, m, s.name || f.createIdentifier('MacDinh'), s.typeParameters, s.heritageClauses, s.members));
        else if (ts.isVariableStatement(s)) out.push(f.updateVariableStatement(s, m, s.declarationList));
        else if (ts.isEnumDeclaration(s)) out.push(f.updateEnumDeclaration(s, m, s.name, s.members));
        else out.push(s);
      }
      return f.updateSourceFile(node, out);
    };
    const r = ts.transpileModule(user, { fileName: file, compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext, moduleDetection: ts.ModuleDetectionKind.Force, experimentalDecorators: true, sourceMap: true, allowJs: true, verbatimModuleSyntax: false }, transformers: { before: [strip] } });
    return { errors, types, js: r.outputText.replace(/^export \{\};?\s*$/gm, '').replace(/\/\/# sourceMappingURL=.*\s*$/, ''), map: JSON.parse(r.sourceMapText).mappings };
  }

  // Tra dòng gốc từ dòng của JS đã sinh (chỉ cần chính xác tới dòng)
  function mapLine(mappings, genLine) {
    const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let src = 0, found = null;
    const lines = mappings.split(';');
    for (let i = 0; i < lines.length && i < genLine; i++) {
      let first = null;
      for (const seg of lines[i].split(',')) {
        if (!seg) continue;
        const v = []; let x = 0, sh = 0;
        for (const ch of seg) { const d = B.indexOf(ch); x |= (d & 31) << sh; if (d & 32) sh += 5; else { v.push(x & 1 ? -(x >> 1) : x >> 1); x = 0; sh = 0; } }
        if (v.length >= 4) { src += v[2]; if (first == null) first = src; }
      }
      if (first != null) found = first + 1;
    }
    return found;
  }

  return { compile, mapLine, VI, GLOBALS };
});
