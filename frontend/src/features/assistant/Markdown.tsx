import type { ExampleLanguage } from "@compilex/shared";
import { Fragment } from "react";
import { CodeBlock } from "@/features/learn/CodeBlock";
import { readLine, readMarkdown } from "@/lib/markdown";

/** What models write at the beginning of a code block, and how we call it. */
const languages: Record<string, { name: string; colors: ExampleLanguage }> = {
  python: { name: "Python", colors: "python" },
  javascript: { name: "JavaScript", colors: "javascript" },
  typescript: { name: "TypeScript", colors: "typescript" },
  jsx: { name: "React", colors: "tsx" },
  tsx: { name: "React", colors: "tsx" },
  java: { name: "Java", colors: "text" },
  c: { name: "C", colors: "text" },
  cpp: { name: "C++", colors: "text" },
  sql: { name: "SQL", colors: "sql" },
  html: { name: "HTML", colors: "html" },
  css: { name: "CSS", colors: "css" },
  json: { name: "JSON", colors: "json" },
  bash: { name: "Terminal", colors: "shell" },
};
const otherNames: Record<string, string> = { py: "python", js: "javascript", ts: "typescript", "c++": "cpp", sh: "bash", shell: "bash" };

/** Text of the assistant or for it. An AI has written it, so it only ever becomes text, never HTML and never a link. */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-4 leading-7 wrap-anywhere">
      {readMarkdown(text).map((block, index) => {
        switch (block.kind) {
          case "code": {
            const { name, colors } = languages[otherNames[block.language] ?? block.language] ?? { name: "Text", colors: "text" };
            return <CodeBlock key={index} code={block.text} language={colors} file={name} label={`${name}, block ${index + 1}`} />;
          }
          case "heading":
            // Not a real heading, because an answer must not change the outline of our page.
            return (
              <p key={index} className="font-semibold">
                <Line text={block.text} />
              </p>
            );
          case "list": {
            const List = block.start === null ? "ul" : "ol";
            return (
              <List
                key={index}
                start={block.start ?? undefined}
                className={`${block.start === null ? "list-disc" : "list-decimal"} space-y-1.5 pl-6 marker:text-compilex-red-light`}
              >
                {block.items.map((item, index) => (
                  <li key={index}>
                    <Line text={item} />
                  </li>
                ))}
              </List>
            );
          }
          default:
            return (
              <p key={index} className="whitespace-pre-line">
                <Line text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}

const Line = ({ text }: { text: string }) =>
  readLine(text).map(({ kind, text }, index) => {
    if (kind === "strong") return <strong key={index}>{text}</strong>;
    if (kind === "text") return <Fragment key={index}>{text}</Fragment>;
    return (
      <code key={index} className="rounded bg-black/25 px-1.5 py-0.5 text-[0.9em] text-gray-100">
        {text}
      </code>
    );
  });
