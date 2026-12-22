"use client";
import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, defaultHighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { indentWithTab } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { keymap } from "@codemirror/view";

/** Two of the default colours are too pale on white to read easily. */
const DARKER: Record<string, string> = { "#e40": "#b03000", "#f00": "#c00000" };
const colours = HighlightStyle.define(defaultHighlightStyle.specs.map((s) => (DARKER[s.color as string] ? { ...s, color: DARKER[s.color as string] } : s)));

/**
 * One quote closes a whole """ that the editor added. Someone who types all
 * three would get two more after it, so those two are skipped.
 */
function closeTripleQuotes() {
  let skip = { at: -1, quote: "", left: 0 };
  return EditorView.inputHandler.of((view, from, to, text) => {
    if (skip.left && from === to && skip.at === from && skip.quote === text) { skip.left--; return true; }
    const closes = from === to && /^["']$/.test(text) && view.state.sliceDoc(from, from + 3) === text.repeat(3);
    skip = closes ? { at: from + 3, quote: text, left: 2 } : { at: -1, quote: "", left: 0 };
    return false;
  });
}

export function Editor({ value, onChange, onRun, label }: {
  value: string; onChange?: (v: string) => void; onRun?: () => void; label: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const handlers = useRef({ onChange, onRun });
  handlers.current = { onChange, onRun };

  useEffect(() => {
    view.current = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          keymap.of([{ key: "Mod-Enter", run: () => { handlers.current.onRun?.(); return true; } }, indentWithTab]),
          closeTripleQuotes(), basicSetup, syntaxHighlighting(colours), python(), indentUnit.of("    "),
          EditorView.contentAttributes.of({ "aria-label": label }),
          EditorView.updateListener.of((u) => { if (u.docChanged) handlers.current.onChange?.(u.state.doc.toString()); }),
        ],
      }),
    });
    // Line numbers are placed using the font's height, so measure again once it has loaded.
    document.fonts.ready.then(() => view.current?.requestMeasure());
    return () => view.current?.destroy();
    // The editor owns its text after it is created. Outside changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  return <div ref={host} className="editor" />;
}
