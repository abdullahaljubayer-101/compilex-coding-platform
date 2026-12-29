import { exampleLanguageNames, type CodeExample, type ExampleLanguage, type PlayStep } from "@compilex/shared";
import type { LRParser } from "@lezer/lr";
import { highlightCode, tagHighlighter, tags } from "@lezer/highlight";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { TextButton } from "@/components/TextLink";

/** The colors of the code editor. */
const colors = tagHighlighter([
  { tag: [tags.keyword, tags.modifier, tags.operatorKeyword], class: "text-purple-300" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName))], class: "text-blue-300" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], class: "text-green-300" },
  { tag: [tags.number, tags.unit, tags.color, tags.bool, tags.null], class: "text-orange-300" },
  { tag: [tags.typeName, tags.className, tags.standard(tags.name), tags.attributeName, tags.propertyName], class: "text-teal-300" },
  { tag: tags.tagName, class: "text-blue-300" },
  { tag: [tags.comment, tags.meta], class: "text-gray-400" },
]);

/** All others are shown in one color. */
const parsers: Partial<Record<ExampleLanguage, () => Promise<LRParser>>> = {
  python: async () => (await import("@lezer/python")).parser,
  typescript: async () => (await import("@lezer/javascript")).parser.configure({ dialect: "ts" }),
  tsx: async () => (await import("@lezer/javascript")).parser.configure({ dialect: "ts jsx" }),
  html: async () => (await import("@lezer/html")).parser,
  css: async () => (await import("@lezer/css")).parser,
  javascript: async () => (await import("@lezer/javascript")).parser,
  json: async () => (await import("@lezer/javascript")).parser.configure({ top: "SingleExpression" }),
  yaml: async () => (await import("@lezer/yaml")).parser,
};

type Piece = { text: string; color: string };

/** The code shows at once. Its colors come a moment later, and nothing is missing without them. */
function useColors(code: string, language: ExampleLanguage): Piece[] {
  const [pieces, setPieces] = useState<Piece[]>();
  useEffect(() => {
    let isGone = false;
    const color = async () => {
      const parser = await parsers[language]?.();
      if (!parser) return;
      const tree = parser.parse(code);
      const found: Piece[] = [];
      highlightCode(code, tree, colors, (text, color) => found.push({ text, color }), () => found.push({ text: "\n", color: "" }));
      if (!isGone) setPieces(found);
    };
    color().catch(() => {});
    return () => {
      isGone = true;
    };
  }, [code, language]);
  return pieces ?? [{ text: code, color: "" }];
}

interface CodeBlockProps {
  code: string;
  language: ExampleLanguage;
  label: string;
  /** The name of the file, or any other name when `language` has none. It also brings a button to copy the code. */
  file?: string;
}

export function CodeBlock({ code, language, label, file }: CodeBlockProps) {
  const pieces = useColors(code, language);
  return (
    <figure className="overflow-hidden rounded-md border border-compilex-gray-light bg-compilex-dark">
      <figcaption className="flex items-center justify-between gap-3 border-b border-compilex-gray-dark px-4 py-2 text-sm text-gray-300">
        <span className="min-w-0 break-words">{file ?? exampleLanguageNames[language]}</span>
        {/* Whatever a reader needs on the own computer. */}
        {(file || language === "shell") && <CopyButton text={code} what={file ?? "the commands"} />}
      </figcaption>
      {/* Long lines scroll, and `tabIndex` lets the keyboard scroll them too. */}
      <pre
        role="group"
        aria-label={label}
        tabIndex={0}
        className="overflow-x-auto p-4 text-sm leading-6 text-gray-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:ring-inset"
      >
        <code>
          {pieces.map(({ text, color }, index) =>
            color ? (
              <span key={index} className={color}>
                {text}
              </span>
            ) : (
              text
            ),
          )}
        </code>
      </pre>
    </figure>
  );
}

function CopyButton({ text, what }: { text: string; what: string }) {
  const [state, setState] = useState<"copied" | "failed">();
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setState("copied"),
      () => setState("failed"),
    );
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span role="status">{state === "copied" ? "Copied" : state === "failed" ? "Not copied. Please mark the text." : ""}</span>
      <TextButton onClick={() => void copy()} aria-label={`Copy ${what}`}>
        {state === "copied" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      </TextButton>
    </span>
  );
}

/** A program of a lesson, with what happens when it runs. */
export function Example({ example, number }: { example: CodeExample; number: number }) {
  const { language, code, file, prints, fails, shows } = example;
  const result = fails ?? prints;
  const says = language === "python" ? "Python stops and says" : "The TypeScript compiler says";
  if (shows) {
    return (
      <div className="space-y-2">
        <CodeBlock code={code} language={language} label={`Example ${number}`} />
        <Steps steps={shows} number={number} />
      </div>
    );
  }
  if (result === undefined) return <CodeBlock code={code} language={language} label={`Example ${number}`} file={file} />;
  return (
    <div className="space-y-2">
      <CodeBlock code={code} language={language} label={`Example ${number}`} />
      <div className={fails === undefined ? "rounded-md bg-black/25 p-4" : "rounded-md border border-compilex-red/50 bg-compilex-red/10 p-4"}>
        <p className="mb-1.5 text-sm font-medium text-gray-300">{fails === undefined ? "It prints" : says}</p>
        <pre
          role="group"
          aria-label={fails === undefined ? `Output of example ${number}` : `Message about example ${number}`}
          tabIndex={0}
          className="overflow-x-auto rounded-sm text-sm leading-6 whitespace-pre-wrap text-gray-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          {result}
        </pre>
      </div>
    </div>
  );
}

/** What a component shows, step by step. Buttons and fields are drawn as text in square brackets. */
const Steps = ({ steps, number }: { steps: PlayStep[]; number: number }) => (
  <ol aria-label={`What example ${number} shows`} className="space-y-4 rounded-md bg-black/25 p-4">
    {steps.map(({ after, page, prints }, index) => (
      <li key={index}>
        <p className="mb-1.5 text-sm font-medium text-gray-300">{after ?? "On the page"}</p>
        <Output text={page} />
        {prints && (
          <>
            <p className="mt-2 mb-1.5 text-sm font-medium text-gray-300">In the console</p>
            <Output text={prints} />
          </>
        )}
      </li>
    ))}
  </ol>
);

const Output = ({ text }: { text: string }) => (
  <pre className="overflow-x-auto text-sm leading-6 whitespace-pre-wrap text-gray-100">{text}</pre>
);
