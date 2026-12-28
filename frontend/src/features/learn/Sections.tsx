import type { CodeExample, Content } from "@compilex/shared";
import { RichText } from "@/components/RichText";
import { Example } from "./CodeBlock";
import { Pictures } from "./Pictures";

/** The text of a lesson, with its programs and pictures. */
export function Sections({ sections }: { sections: { title: string; content: Content }[] }) {
  // They count through the whole lesson, so each one has a name of its own.
  const examples = sections.flatMap(({ content }) => content.filter(isExample));
  return sections.map(({ title, content }) => (
    <section key={title} className="space-y-4 leading-7">
      <h2 className="text-xl font-semibold">{title}</h2>
      {toBlocks(content).map((block, index) => {
        if (Array.isArray(block)) {
          return (
            <div key={index} className="space-y-4">
              <RichText paragraphs={block} />
            </div>
          );
        }
        if (!isExample(block)) return <Pictures key={index} pictures={block.pictures} />;
        return <Example key={index} example={block} number={examples.indexOf(block) + 1} />;
      })}
    </section>
  ));
}

const isExample = (part: Content[number]): part is CodeExample => typeof part === "object" && "code" in part;

/** Puts texts that follow each other together, so the lines of a list become one list. */
function toBlocks(content: Content): (string[] | Exclude<Content[number], string>)[] {
  const blocks: (string[] | Exclude<Content[number], string>)[] = [];
  for (const part of content) {
    const last = blocks.at(-1);
    if (typeof part !== "string") blocks.push(part);
    else if (Array.isArray(last)) last.push(part);
    else blocks.push([part]);
  }
  return blocks;
}
