"use client";
import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, defaultHighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { indentWithTab } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { keymap } from "@codemirror/view";

/** Which colour of theme/tokens.css stands for each default colour of the editor. */
const SYNTAX: Record<string, string> = {
  "#404740": "comment", "#708": "keyword", "#219": "constant", "#164": "number", "#a11": "text", "#e40": "escape", "#00f": "name", "#30a": "local",
  "#085": "type", "#167": "class", "#256": "class", "#00c": "name", "#940": "comment", "#f00": "invalid",
};
const colours = HighlightStyle.define(defaultHighlightStyle.specs.map((s) => (s.color ? { ...s, color: SYNTAX[s.color as string] ? `var(--syntax-${SYNTAX[s.color as string]})` : "var(--editor-ink)" } : s)));
const dark = EditorView.theme({
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection": { background: "var(--editor-chosen) !important" },
  ".cm-cursor": { borderLeftColor: "var(--editor-cursor)" }, ".cm-activeLine": { background: "var(--editor-row)" }, ".cm-activeLineGutter": { background: "var(--editor-row-number)", color: "var(--editor-ink)" },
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
