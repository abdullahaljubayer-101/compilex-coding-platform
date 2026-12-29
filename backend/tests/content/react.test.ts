// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { codeIn, expectOnlyTheRightOption } from "./examples.ts";
import { play } from "./react.ts";
import { compile } from "./typescript.ts";

describe("the React code", () => {
  const { examples, questions } = codeIn("tsx");
  const messages = compile([...examples.map(({ example }) => example.code), ...questions.map(({ code }) => code)], "tsx");
  const withMessages = <T>(entries: T[], start: number) => entries.map((entry, index) => ({ ...entry, messages: messages[start + index]! }));

  it.each(withMessages(examples, 0))("of $name does what the lesson says", async ({ example, messages }) => {
    if ("fails" in example) return expect(messages).toEqual([example.fails]);
    expect(messages).toEqual([]);
    expect(await play(example.code, example.shows.map(({ after }) => after))).toEqual(example.shows);
  });

  it.each(withMessages(questions, examples.length))("of $name shows the right option and no other one", async ({ question, code, messages }) => {
    expect(messages).toEqual([]);
    const seen = await play(code, [undefined, ...(question.code?.after ?? [])]);
    const { page } = seen.at(-1)!;
    // The page also shows the buttons, so the option is one of its lines.
    const shown = question.options.filter(({ text }) => page.split("\n").includes(text));
    expect(shown).toHaveLength(1);
    expectOnlyTheRightOption(question, shown[0]!.text);
  });
});
