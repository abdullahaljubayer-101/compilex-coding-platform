import { exampleChats } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { readLine, readMarkdown } from "../src/lib/markdown";

describe("the text of the assistant", () => {
  it("becomes paragraphs, headings, lists and code", () => {
    const source = "# Loops\nA loop\nrepeats.\n\n- one\n- two\n  goes on\n\n- three\n\n1. first\n2) second\n\nThe end.\n```python\nfor x in y:\n    print(x)\n```";
    expect(readMarkdown(source)).toEqual([
      { kind: "heading", text: "Loops" },
      { kind: "paragraph", text: "A loop\nrepeats." },
      { kind: "list", start: null, items: ["one", "two goes on", "three"] },
      { kind: "list", start: 1, items: ["first", "second"] },
      { kind: "paragraph", text: "The end." },
      { kind: "code", language: "python", text: "for x in y:\n    print(x)" },
    ]);
  });

  it("keeps the number of a list that goes on after code, and takes the space of the list out of the code", () => {
    expect(readMarkdown("1. Do this:\n   ```js\n   if (x) {\n     go();\n   }\n   ```\n2. Then stop.")).toEqual([
      { kind: "list", start: 1, items: ["Do this:"] },
      { kind: "code", language: "js", text: "if (x) {\n  go();\n}" },
      { kind: "list", start: 2, items: ["Then stop."] },
    ]);
  });

  it("ends code only at a fence that is as long as the first one, or at the end of an answer that was cut", () => {
    expect(readMarkdown("````\na\n```\nb\n````\nafter")).toEqual([
      { kind: "code", language: "", text: "a\n```\nb" },
      { kind: "paragraph", text: "after" },
    ]);
    expect(readMarkdown("```c++\nint main() {")).toEqual([{ kind: "code", language: "c++", text: "int main() {" }]);
  });

  it("never makes a link, a picture or HTML", () => {
    const attack = '<img src=x onerror=alert(1)> [click](javascript:alert(1)) ![](https://evil.example/?q=1) https://evil.example';
    expect(readMarkdown(attack)).toEqual([{ kind: "paragraph", text: attack }]);
    expect(readLine(attack)).toEqual([{ kind: "text", text: attack }]);
  });

  it("keeps the sharp sign of a name in a heading", () => {
    const titles = ["# Lists in C#", "## Lists in C# ##", "# Lists #"].map((line) => readMarkdown(line)[0]);
    expect(titles).toEqual(["Lists in C#", "Lists in C#", "Lists"].map((text) => ({ kind: "heading", text })));
  });

  it("finds code and important words in a line", () => {
    expect(readLine("Use `sum(x)` for **all of it**, not ``a ` b``.")).toEqual([
      { kind: "text", text: "Use " },
      { kind: "code", text: "sum(x)" },
      { kind: "text", text: " for " },
      { kind: "strong", text: "all of it" },
      { kind: "text", text: ", not " },
      { kind: "code", text: "a ` b" },
      { kind: "text", text: "." },
    ]);
    // Powers and pointers are not important words.
    expect(readLine("2 ** 3 ** 4 and `open")).toEqual([{ kind: "text", text: "2 ** 3 ** 4 and `open" }]);
  });

  it("is read fast, also when somebody makes it hard on purpose", () => {
    const long = " ".repeat(7_900);
    const hard = [`# x${long}\\`, `# ${long}\u2028x`, `# x${"#".repeat(7_900)}x`, `\`\`\`${long}\``, `~~~${long}\``, `${"~".repeat(7_900)}\``, `*${long}\u2028`];
    const startedAt = performance.now();
    for (const text of ["`".repeat(8_000), "**a".repeat(2_600), "` ".repeat(4_000), "#".repeat(8_000), "1. ".repeat(2_600), ...hard]) {
      for (const block of readMarkdown(text)) if ("text" in block) readLine(block.text);
    }
    expect(performance.now() - startedAt).toBeLessThan(1_000);
  });

  it("can show our own examples", () => {
    for (const { answer } of exampleChats) expect(readMarkdown(answer).length).toBeGreaterThan(2);
  });
});
