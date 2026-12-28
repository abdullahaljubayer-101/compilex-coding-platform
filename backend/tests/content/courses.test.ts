import { describe, expect, it } from "vitest";
import type { Lesson } from "../../content/courses/course.ts";
import { courses, paths, tutorials } from "../../content/courses/index.ts";
import { problems } from "../../content/problems/index.ts";
import { codeIn, examplesOf, expectOnlyTheRightOption, lessons } from "./examples.ts";
import { compile, run } from "./typescript.ts";

const slugPattern = /^[a-z]+(-[a-z]+)*$/;

const textsOf = ({ title, summary, sections, quiz }: Lesson) => [
  ...[title, summary],
  ...sections.flatMap((section) => [section.title, ...section.content.filter((part) => typeof part === "string")]),
  ...quiz.flatMap(({ prompt, options }) => [prompt, ...options.flatMap(({ text, why }) => [text, why])]),
];

function expectCleanText(text: string) {
  expect(text).not.toMatch(/[\u2013\u2014]|\s{2}|TODO/);
  // Every mark has a partner, or the page would show it.
  expect(text.split("`").length % 2).toBe(1);
  expect(text.split("**").length % 2).toBe(1);
}

describe("the courses", () => {
  it("have addresses and titles of their own, and every path leads to courses that exist", () => {
    for (const list of [courses, paths, tutorials]) {
      expect(new Set(list.map(({ slug }) => slug)).size).toBe(list.length);
      expect(new Set(list.map(({ title }) => title)).size).toBe(list.length);
      for (const { slug, summary } of list) {
        expect(slug).toMatch(slugPattern);
        expectCleanText(summary);
      }
    }
    for (const path of paths) {
      const found = path.courses.map((slug) => courses.find((course) => course.slug === slug));
      expect(found).not.toContain(undefined);
      // Somebody who starts a path has something to do at once.
      expect(found[0]!.lessons.length).toBeGreaterThan(0);
    }
  });

  it("are complete with 5 lessons, or not ready at all", () => {
    expect(courses.filter(({ lessons }) => lessons.length > 0).map(({ slug }) => slug)).toEqual(["introduction-to-python", "typescript-fundamentals", "data-structures-and-algorithms", "advanced-react-patterns", "machine-learning-basics"]);
    for (const { lessons, goals } of courses) {
      expect([0, 5]).toContain(lessons.length);
      expect(goals.length > 0).toBe(lessons.length > 0);
    }
  });
});

describe.each(lessons)("the lesson $name", ({ course, lesson, name }) => {
  it("has clean texts, code, and an address that fits into the database", () => {
    expect(lesson.slug).toMatch(slugPattern);
    expect(name.length).toBeLessThanOrEqual(60);
    expect(course.lessons.filter(({ slug }) => slug === lesson.slug)).toHaveLength(1);
    expect(lesson.sections.length).toBeGreaterThanOrEqual(3);
    expect(examplesOf(lesson).length).toBeGreaterThanOrEqual(3);
    for (const text of textsOf(lesson)) expectCleanText(text);
    for (const { code } of examplesOf(lesson)) expect(code).not.toMatch(/\t|\s$|[ ]\n/);
  });

  it("has 3 questions with exactly one right option, and explains every option", () => {
    expect(lesson.quiz).toHaveLength(3);
    for (const { options } of lesson.quiz) {
      expect(options).toHaveLength(3);
      expect(options.filter(({ isRight }) => isRight)).toHaveLength(1);
      expect(new Set(options.map(({ text }) => text)).size).toBe(3);
      expect(new Set(options.map(({ why }) => why)).size).toBe(3);
    }
    // Always choosing the same place must not be a way to pass.
    expect(new Set(lesson.quiz.map(({ options }) => options.findIndex(({ isRight }) => isRight))).size).toBe(3);
  });
});

describe("the links of the lessons", () => {
  it("lead to problems that exist, and never twice to the same one from one lesson", () => {
    for (const { lesson, name } of lessons) {
      const { practice = [], watch = [] } = lesson;
      for (const slug of practice) expect([name, problems.some((problem) => problem.slug === slug)]).toEqual([name, true]);
      for (const links of [practice, watch]) expect(new Set(links).size).toBe(links.length);
    }
  });
});

describe("the TypeScript code", () => {
  const { examples, questions } = codeIn("typescript");
  const messages = compile([...examples.map(({ example }) => example.code), ...questions.map(({ code }) => code)]);
  const withMessages = <T>(entries: T[], start: number) => entries.map((entry, index) => ({ ...entry, messages: messages[start + index]! }));

  it.each(withMessages(examples, 0))("of $name does what the lesson says", async ({ example, messages }) => {
    if ("fails" in example) return expect(messages).toEqual([example.fails]);
    expect(messages).toEqual([]);
    expect(await run(example.code)).toBe(example.prints);
  });

  it.each(withMessages(questions, examples.length))("of $name prints the right option and no other one", async ({ question, code, messages }) => {
    expect(messages).toEqual([]);
    expectOnlyTheRightOption(question, await run(code));
  });
});
