import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Compartment, Prec, type Extension } from "@codemirror/state";
import { EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useEffectEvent, useImperativeHandle, useRef } from "react";
import type { CodeEditorProps, CodeLanguage } from "./CodeEditor";

const grammars: Record<CodeLanguage, () => Promise<Extension>> = {
  javascript: async () => (await import("@codemirror/lang-javascript")).javascript(),
  python: async () => (await import("@codemirror/lang-python")).python(),
  java: async () => (await import("@codemirror/lang-java")).java(),
  c: async () => (await import("@codemirror/lang-cpp")).cpp(),
  cpp: async () => (await import("@codemirror/lang-cpp")).cpp(),
  sql: async () => {
    const { sql, SQLite } = await import("@codemirror/lang-sql");
    return sql({ dialect: SQLite });
  },
};

const theme = EditorView.theme(
  {
    "&": { height: "100%", color: "#e5e7eb", backgroundColor: "#1a1a2e" },
    "&.cm-focused": { outline: "none" },
    // Phones zoom into a text field with letters smaller than 16 pixels.
    ".cm-scroller": { fontFamily: `"JetBrains Mono Variable", monospace`, fontSize: "16px", lineHeight: "1.6" },
    "@media (min-width: 768px)": { ".cm-scroller": { fontSize: "14px" } },
    ".cm-content": { caretColor: "#ff5e78", padding: "12px 0" },
    ".cm-gutters": { color: "#9ca3af", backgroundColor: "#1a1a2e", borderRight: "1px solid #2d2d42" },
    ".cm-lineNumbers .cm-gutterElement": { padding: "0 10px 0 8px" },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#ffffff0a" },
    "&.cm-focused .cm-matchingBracket": { color: "#ffffff", backgroundColor: "#535367" },
    ".cm-content ::selection": { backgroundColor: "#e9456066" },
  },
  { dark: true },
);

const colors = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.operatorKeyword], color: "#d8b4fe" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName))], color: "#93c5fd" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "#86efac" },
  { tag: [tags.number, tags.bool, tags.null], color: "#fdba74" },
  { tag: [tags.typeName, tags.className, tags.standard(tags.name)], color: "#5eead4" },
  { tag: [tags.comment, tags.meta, tags.processingInstruction], color: "#9ca3af" },
]);

/**
 * When text replaces a selection that begins in a colored word, browsers put the color into a `style` attribute.
 * Our security headers block that and the browser complains. So the editor replaces the text itself.
 */
const replaceSelection = EditorView.domEventHandlers({
  beforeinput(event, view) {
    const { data, inputType, cancelable } = event;
    const { from, to, empty } = view.state.selection.main;
    if (inputType !== "insertText" || !data || !cancelable || empty || view.composing) return false;
    event.preventDefault();
    const insert = () =>
      view.state.update(view.state.replaceSelection(data), { userEvent: "input.type", scrollIntoView: true });
    // For example the one that puts brackets around the selection.
    const isHandled = view.state.facet(EditorView.inputHandler).some((handle) => handle(view, from, to, data, insert));
    if (!isHandled) view.dispatch(insert());
    return true;
  },
});

/** Loaded only on pages with an editor. */
export default function CodeMirrorEditor({ language, label, initialCode, onChange, onRun, ref }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const change = useEffectEvent(onChange);
  const run = useEffectEvent(onRun);
  const firstCode = useEffectEvent(() => initialCode);

  useImperativeHandle(ref, () => ({
    replace(code) {
      const view = editor.current;
      view?.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
    },
  }));

  useEffect(() => {
    // In a document, the editor would add its styles with a <style> tag, which our security headers do not allow.
    // In a shadow root it uses a style sheet object, which they do.
    const root = host.current!.shadowRoot ?? host.current!.attachShadow({ mode: "open" });
    const grammar = new Compartment();
    const view = new EditorView({
      parent: root,
      doc: firstCode(),
      extensions: [
        Prec.highest(
          keymap.of([
            { key: "Mod-Enter", run: () => (run(), true) },
            // The editor would do this itself, but not while text is selected.
            { key: "Escape", run: (view) => (view.setTabFocusMode(2_000), false) },
          ]),
        ),
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        replaceSelection,
        indentUnit.of(language === "python" ? "    " : "  "),
        // Tab indents. After Escape it leaves the editor, so nobody gets stuck with the keyboard.
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        grammar.of([]),
        theme,
        syntaxHighlighting(colors),
        EditorView.contentAttributes.of({
          "aria-label": label,
          // It can be reached without this too, but not every checking tool knows that.
          tabindex: "0",
          "aria-description": "Press Escape and then Tab to leave the editor.",
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) change(update.state.doc.toString());
        }),
      ],
    });
    editor.current = view;
    let isOpen = true;
    // Without the colors the editor still works, so a lost connection is no problem here.
    void grammars[language]()
      .then((extension) => isOpen && view.dispatch({ effects: grammar.reconfigure(extension) }))
      .catch(() => undefined);
    return () => {
      isOpen = false;
      editor.current = null;
      view.destroy();
    };
  }, [language, label]);

  return <div ref={host} className="h-full" />;
}
