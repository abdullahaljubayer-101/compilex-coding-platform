import { contentLimits } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { courses } from "../../content/courses/index.ts";
import { problems } from "../../content/problems/index.ts";
import { tutorials } from "../../content/tutorials/index.ts";
import { mapCourse, mapLesson, mapProblem, mapTutorial, type FieldAbout, type OnText } from "../../src/services/content/fields.ts";

const lessons = courses.flatMap((course) => course.lessons);
const all: [string, (onText: OnText) => unknown, unknown][] = [
  ...problems.map((problem): (typeof all)[number] => [problem.slug, (onText) => mapProblem(problem, onText), problem]),
  ...courses.map((course): (typeof all)[number] => [course.slug, (onText) => mapCourse(course, onText), course]),
  ...lessons.map((lesson): (typeof all)[number] => [lesson.slug, (onText) => mapLesson(lesson, onText), lesson]),
  ...tutorials.map((tutorial): (typeof all)[number] => [tutorial.slug, (onText) => mapTutorial(tutorial, onText), tutorial]),
];

describe("the texts that an admin can change", () => {
  it.each(all)("in %s have different names, fit into their fields, and change nothing on their own", (_, map, original) => {
    const seen: (FieldAbout & { text: string })[] = [];
    const read: OnText = (about, text) => {
      seen.push({ ...about, text });
      return text;
    };
    expect(map(read)).toEqual(original);
    expect(new Set(seen.map(({ key }) => key)).size).toBe(seen.length);
    for (const { kind, text, key, group, label } of seen) {
      expect(text.trim()).toBe(text);
      expect(text.length).toBeGreaterThan(0);
      expect(text.length).toBeLessThanOrEqual((kind === "line" ? contentLimits.line : contentLimits.text) / 1.5);
      if (kind === "line") expect(text).not.toContain("\n");
      expect(key.length).toBeLessThanOrEqual(40);
      expect(`${group}${label}`).not.toBe("");
    }
  });

  it("make paragraphs at empty lines, and never touch code, tests or right answers", () => {
    const changed = mapProblem(problems[0]!, ({ kind }, text) => (kind === "paragraphs" ? " One\nmore \n\n \n\nTwo" : `${text}!`));
    expect(changed.statement).toEqual(["One\nmore", "Two"]);
    const { title, summary, statement, given, wanted, limits, hints, ...rest } = problems[0]!;
    expect(changed).toMatchObject(rest);

    const lesson = lessons.find(({ quiz }) => quiz.some(({ code }) => code))!;
    const other = mapLesson(lesson, (_, text) => `${text}!`);
    const codeOf = ({ sections }: typeof lesson) => sections.flatMap(({ content }) => content.filter((part) => typeof part !== "string"));
    expect(codeOf(other)).toEqual(codeOf(lesson));
    for (const [index, { code, prompt, options }] of lesson.quiz.entries()) {
      const question = other.quiz[index]!;
      expect(question.options.map(({ isRight }) => isRight)).toEqual(options.map(({ isRight }) => isRight));
      expect(question.prompt).toBe(code ? prompt : `${prompt}!`);
      expect(question.options.map(({ text }) => text)).toEqual(options.map(({ text }) => (code ? text : `${text}!`)));
    }
  });
});
