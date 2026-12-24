import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorState, StateEffect, StateField, type Range, type Text } from '@codemirror/state';
import { Decoration, EditorView, highlightSpecialChars, keymap, lineNumbers, type DecorationSet } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { useEffect, useRef } from 'react';
import type { SourceLocation } from '../../engine/index.js';

interface Marks { path: SourceLocation[]; active: number | null }

const setMarks = StateEffect.define<Marks>();

const marks = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(current, transaction) {
    const effect = transaction.effects.find((candidate) => candidate.is(setMarks));
    if (effect) return decorate(transaction.state.doc, effect.value as Marks);
    return transaction.docChanged ? Decoration.none : current;
  },
  provide: (field) => EditorView.decorations.from(field),
});

function decorate(doc: Text, { path, active }: Marks): DecorationSet {
  const ranges: Range<Decoration>[] = [];
  const lines = new Map<number, string>();
  path.forEach((step, index) => {
    if (step.line < 1 || step.line > doc.lines) return;
    const last = index === path.length - 1;
    const name = index === active ? 'is-active' : last ? 'is-end' : 'is-step';
    if (name !== 'is-step' || !lines.has(step.line)) lines.set(step.line, name);
    if (!last && index !== active) return;
    const line = doc.line(step.line);
    const from = Math.min(line.from + step.column, line.to);
    const to = Math.min(from + step.code.length, line.to);
    if (to > from) ranges.push(Decoration.mark({ class: last ? 'code-end' : 'code-active' }).range(from, to));
  });
  for (const [line, name] of lines) ranges.push(Decoration.line({ class: `proof-line ${name}` }).range(doc.line(line).from));
  return Decoration.set(ranges, true);
}

const colours = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword], color: 'var(--code-keyword)' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--code-string)' },
  { tag: [tags.number, tags.bool], color: 'var(--code-number)' },
  { tag: tags.comment, color: 'var(--muted)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--code-call)' },
  { tag: tags.propertyName, color: 'var(--ink)' },
]);

interface Props { value: string; path: SourceLocation[]; active: number | null; onChange: (value: string) => void }

export function Editor({ value, path, active, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | undefined>(undefined);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(), history(), highlightSpecialChars(), marks,
          keymap.of([...defaultKeymap, ...historyKeymap]),
          javascript({ typescript: true, jsx: true }),
          syntaxHighlighting(colours),
          EditorView.contentAttributes.of({ 'aria-label': 'JavaScript or TypeScript code to check', spellcheck: 'false' }),
          EditorView.updateListener.of((update) => { if (update.docChanged) change.current(update.state.doc.toString()); }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
    // The editor owns its text after this; later changes arrive through the next effect.
  }, []);

  useEffect(() => {
    const editor = view.current!;
    const current = editor.state.doc.toString();
    if (current === value) return;
    // Start at the top left, or a scroll left over from longer code would hide the new code.
    editor.dispatch({ changes: { from: 0, to: current.length, insert: value }, selection: { anchor: 0 } });
    editor.scrollDOM.scrollTo(0, 0);
  }, [value]);

  useEffect(() => {
    const editor = view.current!;
    editor.dispatch({ effects: setMarks.of({ path, active }) });
    const step = active === null ? undefined : path[active];
    if (step && step.line <= editor.state.doc.lines) {
      editor.dispatch({ effects: EditorView.scrollIntoView(editor.state.doc.line(step.line).from, { y: 'nearest', yMargin: 40 }) });
    }
  }, [path, active, value]);

  return <div className="editor" ref={host} />;
}
