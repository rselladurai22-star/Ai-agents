"use client";
import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, defaultHighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { indentWithTab } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { keymap } from "@codemirror/view";

/** The editor is dark in both themes. These are the default colours, each made light enough to read on it. */
const ON_DARK: Record<string, string> = {
  "#404740": "#a4abbb", "#708": "#d3a6ff", "#219": "#8fb4ff", "#164": "#7fdcb0", "#a11": "#ffb38a", "#e40": "#ff9d7a", "#00f": "#8fc7ff", "#30a": "#c3b5ff",
  "#085": "#7fdcb0", "#167": "#74d6e4", "#256": "#74d6e4", "#00c": "#8fc7ff", "#940": "#a4abbb", "#f00": "#ff9d94",
};
const colours = HighlightStyle.define(defaultHighlightStyle.specs.map((s) => (s.color ? { ...s, color: ON_DARK[s.color as string] ?? "#e6e9f0" } : s)));
const dark = EditorView.theme({
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection": { background: "#2f4a86 !important" },
  ".cm-cursor": { borderLeftColor: "#fff" }, ".cm-activeLine": { background: "#ffffff0a" }, ".cm-activeLineGutter": { background: "#ffffff14", color: "#e6e9f0" },
}, { dark: true });

/** Nothing is closed for the learner. The editor can't tell a bracket or quote that needs a partner from one inside a text. */
const closing = EditorState.languageData.of(() => [{ closeBrackets: { brackets: [] } }]);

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
          closing, basicSetup, syntaxHighlighting(colours), dark, python(), indentUnit.of("    "),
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
