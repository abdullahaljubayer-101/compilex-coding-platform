export type Block =
  | { kind: "paragraph"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "list"; start: number | null; items: string[] }
  | { kind: "code"; language: string; text: string };

export type Part = { kind: "text" | "strong" | "code"; text: string };

const fenceStart = /^( *)(`{3,}|~{3,})\s*([\w+#-]*)[^`]*$/;
const bullet = /^\s*(?:[-*+]|(\d{1,3})[.)])\s+(.*)$/;

/**
 * Reads the simple Markdown of the assistant. The result is only data and never HTML, so whatever an AI writes can
 * only appear as text. Links, images and HTML are not known here on purpose: they stay the characters that they are.
 */
export function readMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.split("\n");
  let isNewParagraph = true;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    const last = blocks.at(-1);

    const fence = fenceStart.exec(line);
    if (fence) {
      const [, indent = "", ticks = "", language = ""] = fence;
      const isEnd = (line: string) => line.trim().length >= ticks.length && line.trim() === ticks[0]!.repeat(line.trim().length);
      const end = lines.findIndex((line, other) => other > index && isEnd(line));
      // An answer that was cut has no end. Then the rest is code.
      const inside = lines.slice(index + 1, end === -1 ? undefined : end);
      const text = inside.map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line.trimStart())).join("\n");
      blocks.push({ kind: "code", language: language.toLowerCase(), text });
      if (end === -1) break;
      index = end;
      isNewParagraph = true;
      continue;
    }

    if (line.trim() === "" || /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      isNewParagraph = true;
      continue;
    }

    const heading = /^ {0,3}#{1,6}\s+(.+?)\s*#*$/.exec(line);
    const item = bullet.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", text: heading[1]!.replaceAll("**", "") });
      isNewParagraph = true;
    } else if (item) {
      const [, number, text = ""] = item;
      const isSameList = last?.kind === "list" && (last.start === null) === (number === undefined);
      if (isSameList) last.items.push(text);
      else blocks.push({ kind: "list", start: number === undefined ? null : Number(number), items: [text] });
      isNewParagraph = false;
    } else if (last?.kind === "list" && (!isNewParagraph || line.startsWith("  "))) {
      last.items.push(`${last.items.pop()} ${line.trim()}`);
    } else if (last?.kind === "paragraph" && !isNewParagraph) {
      last.text += `\n${line}`;
    } else {
      blocks.push({ kind: "paragraph", text: line });
      isNewParagraph = false;
    }
  }
  return blocks;
}

/** `code` and **important** words inside of a line. */
export function readLine(text: string): Part[] {
  const parts: Part[] = [];
  let end = 0;
  for (const match of text.matchAll(/(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)|\*\*(?=\S)(.+?)(?<=\S)\*\*/gs)) {
    if (match.index > end) parts.push({ kind: "text", text: text.slice(end, match.index) });
    parts.push(match[1] ? { kind: "code", text: match[2]!.trim() || match[2]! } : { kind: "strong", text: match[3]! });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push({ kind: "text", text: text.slice(end) });
  return parts;
}
