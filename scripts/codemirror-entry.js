// Gói CodeMirror 6 vừa đủ cho ô soạn code của bài tập
import { EditorState, Compartment, StateEffect, StateField } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, highlightSpecialChars, Decoration, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting, HighlightStyle, StreamLanguage } from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { tags } from '@lezer/highlight';
import { javascript } from '@codemirror/lang-javascript';
import { sql, PostgreSQL } from '@codemirror/lang-sql';
import { yaml } from '@codemirror/lang-yaml';
import { json } from '@codemirror/lang-json';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { dockerFile } from '@codemirror/legacy-modes/mode/dockerfile';
import { nginx } from '@codemirror/legacy-modes/mode/nginx';
import { groovy } from '@codemirror/legacy-modes/mode/groovy';
import { properties } from '@codemirror/legacy-modes/mode/properties';
import { http } from '@codemirror/legacy-modes/mode/http';

const LANG = {
  typescript: () => javascript({ typescript: true }), ts: () => javascript({ typescript: true }), tsx: () => javascript({ typescript: true, jsx: true }), javascript: () => javascript(), js: () => javascript(),
  sql: () => sql({ dialect: PostgreSQL }), yaml: () => yaml(), json: () => json(),
  bash: () => StreamLanguage.define(shell), dockerfile: () => StreamLanguage.define(dockerFile), nginx: () => StreamLanguage.define(nginx), hcl: () => StreamLanguage.define(nginx), groovy: () => StreamLanguage.define(groovy), ini: () => StreamLanguage.define(properties), http: () => StreamLanguage.define(http)
};

// Màu lấy từ biến CSS của trang nên tự đổi theo giao diện sáng/tối
const colors = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.modifier, tags.definitionKeyword], color: 'var(--sx-kw)' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: 'var(--sx-str)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--sx-num)' },
  { tag: [tags.comment, tags.meta], color: 'var(--sx-com)', fontStyle: 'italic' },
  { tag: [tags.typeName, tags.className, tags.namespace], color: 'var(--sx-type)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.definition(tags.propertyName), tags.propertyName, tags.attributeName], color: 'var(--sx-fn)' },
  { tag: tags.invalid, color: 'var(--sx-bad)' }
]);

const setMarks = StateEffect.define();
const marks = StateField.define({
  create: () => Decoration.none,
  update(v, tr) {
    v = v.map(tr.changes);
    for (const e of tr.effects) if (e.is(setMarks)) v = Decoration.set(e.value.filter((l) => l >= 1 && l <= tr.state.doc.lines).sort((a, b) => a - b).map((l) => Decoration.line({ class: 'cm-badline' }).range(tr.state.doc.line(l).from)));
    return v;
  },
  provide: (f) => EditorView.decorations.from(f)
});

/* create({ parent, doc, lang, label, hint, onChange, onRun }) -> { get, set, mark, focus, destroy } */
export function create(o) {
  const run = { key: 'Mod-Enter', run: () => { o.onRun?.(); return true; }, preventDefault: true };
  const view = new EditorView({
    parent: o.parent,
    state: EditorState.create({
      doc: o.doc || '',
      extensions: [
        lineNumbers(), highlightActiveLineGutter(), highlightSpecialChars(), history(), drawSelection(), indentOnInput(), bracketMatching(), closeBrackets(), highlightActiveLine(),
        indentUnit.of('  '), EditorState.tabSize.of(2), EditorView.lineWrapping, syntaxHighlighting(colors), marks,
        keymap.of([run, ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        ...(LANG[o.lang] ? [LANG[o.lang]()] : []), ...(o.hint ? [placeholder(o.hint)] : []),
        EditorView.contentAttributes.of({ 'aria-label': o.label || 'Ô soạn code', 'aria-describedby': o.describedby || '', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
        EditorView.updateListener.of((u) => { if (u.docChanged) o.onChange?.(u.state.doc.toString()); })
      ]
    })
  });
  return {
    get: () => view.state.doc.toString(),
    set: (s) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: s } }),
    mark: (lines) => view.dispatch({ effects: setMarks.of(lines || []) }),
    focus: () => view.focus(),
    destroy: () => view.destroy()
  };
}
