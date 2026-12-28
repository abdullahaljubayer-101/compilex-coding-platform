import { exampleLanguageNames, type CodeExample, type ExampleLanguage } from "@compilex/shared";
import type { LRParser } from "@lezer/lr";
import { highlightCode, tagHighlighter, tags } from "@lezer/highlight";
import { useEffect, useState } from "react";

/** The colors of the code editor. */
const colors = tagHighlighter([
  { tag: [tags.keyword, tags.modifier, tags.operatorKeyword], class: "text-purple-300" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.function(tags.definition(tags.variableName))], class: "text-blue-300" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], class: "text-green-300" },
  { tag: [tags.number, tags.bool, tags.null], class: "text-orange-300" },
  { tag: [tags.typeName, tags.className, tags.standard(tags.name)], class: "text-teal-300" },
  { tag: [tags.comment, tags.meta], class: "text-gray-400" },
]);

const parsers: Record<ExampleLanguage, () => Promise<LRParser>> = {
  python: async () => (await import("@lezer/python")).parser,
  typescript: async () => (await import("@lezer/javascript")).parser.configure({ dialect: "ts" }),
};

type Piece = { text: string; color: string };

/** The code shows at once. Its colors come a moment later, and nothing is missing without them. */
function useColors(code: string, language: ExampleLanguage): Piece[] {
  const [pieces, setPieces] = useState<Piece[]>();
  useEffect(() => {
    let isGone = false;
    const color = async () => {
      const tree = (await parsers[language]()).parse(code);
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

export function CodeBlock({ code, language, label }: { code: string; language: ExampleLanguage; label: string }) {
  const pieces = useColors(code, language);
  return (
    <figure className="overflow-hidden rounded-md border border-compilex-gray-light bg-compilex-dark">
      <figcaption className="border-b border-compilex-gray-dark px-4 py-2 text-sm text-gray-300">{exampleLanguageNames[language]}</figcaption>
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

/** A program of a lesson, with what happens when it runs. */
export function Example({ example, number }: { example: CodeExample; number: number }) {
  const { language, code, prints, fails } = example;
  const says = language === "typescript" ? "The TypeScript compiler says" : "Python stops and says";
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
          {fails ?? prints}
        </pre>
      </div>
    </div>
  );
}
