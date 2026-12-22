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

/** Brackets are closed for the learner. Quotes are not: the editor can't tell the start of a text from a quote inside it. */
const closing = EditorState.languageData.of(() => [{ closeBrackets: { brackets: ["(", "[", "{"] } }]);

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
          closing, basicSetup, syntaxHighlighting(colours), python(), indentUnit.of("    "),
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
