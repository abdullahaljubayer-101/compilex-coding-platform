import { Fragment } from "react";

/** Our own texts: "`code`", "**important**" and lines that start with "- " for a list. */
export function RichText({ paragraphs }: { paragraphs: string[] }) {
  const blocks: (string | string[])[] = [];
  for (const paragraph of paragraphs) {
    const last = blocks.at(-1);
    if (!paragraph.startsWith("- ")) blocks.push(paragraph);
    else if (Array.isArray(last)) last.push(paragraph.slice(2));
    else blocks.push([paragraph.slice(2)]);
  }
  return blocks.map((block, index) =>
    Array.isArray(block) ? (
      <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-compilex-red-light">
        {block.map((item) => (
          <li key={item}>
            <Line text={item} />
          </li>
        ))}
      </ul>
    ) : (
      <p key={index}>
        <Line text={block} />
      </p>
    ),
  );
}

/** One line of such a text. */
export function Line({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, index) => {
    if (part.startsWith("`")) {
      return (
        <code key={index} className="rounded bg-black/25 px-1.5 py-0.5 text-[0.9em] break-words text-gray-100">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}
