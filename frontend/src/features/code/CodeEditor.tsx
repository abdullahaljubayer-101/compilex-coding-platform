import type { Answer } from "@compilex/shared";
import { Component, lazy, Suspense, type ReactNode, type Ref, useImperativeHandle, useRef } from "react";

export type CodeLanguage = Answer["language"];

export interface CodeEditorHandle {
  /** Puts other code into the editor. The person can undo it. */
  replace(code: string): void;
}

export interface CodeEditorProps {
  language: CodeLanguage;
  label: string;
  /** Only for the start. Afterwards the editor knows best what is in it. */
  initialCode: string;
  onChange: (code: string) => void;
  /** Ctrl + Enter, or Cmd + Enter on a Mac. */
  onRun: () => void;
  ref?: Ref<CodeEditorHandle>;
}

const CodeMirrorEditor = lazy(() => import("./CodeMirrorEditor"));

export function CodeEditor(props: CodeEditorProps) {
  return (
    <div className="space-y-2">
      <div className="h-80 overflow-hidden rounded-md border border-compilex-gray-light bg-compilex-dark focus-within:ring-2 focus-within:ring-ring md:h-[30rem]">
        <Fallback instead={<PlainEditor {...props} />}>
          <Suspense
            fallback={
              <p role="status" className="p-4 text-sm text-muted-foreground">
                Loading the editor
              </p>
            }
          >
            <CodeMirrorEditor {...props} />
          </Suspense>
        </Fallback>
      </div>
      <p className="hidden text-sm text-muted-foreground md:block">
        Ctrl + Enter runs the code. Tab indents a line. To leave the editor with the keyboard, press Escape and then Tab.
      </p>
    </div>
  );
}

/** When the editor cannot be loaded, a simple text field does the job. */
class Fallback extends Component<{ instead: ReactNode; children: ReactNode }, { hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override render() {
    return this.state.hasFailed ? this.props.instead : this.props.children;
  }
}

function PlainEditor({ label, initialCode, onChange, onRun, ref }: CodeEditorProps) {
  const field = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({
    replace(code) {
      field.current!.value = code;
      onChange(code);
    },
  }));
  return (
    <textarea
      ref={field}
      aria-label={label}
      defaultValue={initialCode}
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      wrap="off"
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) onRun();
      }}
      className="size-full resize-none bg-transparent p-3 font-mono text-base outline-hidden md:text-sm"
    />
  );
}
