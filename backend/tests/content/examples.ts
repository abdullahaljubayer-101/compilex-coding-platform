import type { ExampleLanguage } from "@compilex/shared";
import { expect } from "vitest";
import type { CodeExample, Lesson, Picture, Question } from "../../content/courses/course.ts";
import { courses } from "../../content/courses/index.ts";

export const lessons = courses.flatMap((course) => course.lessons.map((lesson) => ({ course, lesson, name: `${course.slug}/${lesson.slug}` })));

const partsOf = ({ sections }: Lesson) => sections.flatMap(({ content }) => content);

export const examplesOf = (lesson: Lesson): CodeExample[] =>
  partsOf(lesson).filter((part) => typeof part === "object" && "code" in part);

export const picturesOf = (lesson: Lesson): Picture[] =>
  partsOf(lesson).flatMap((part) => (typeof part === "object" && "pictures" in part ? part.pictures : []));

/** Everything in the lessons that is code in this language: what the texts show, and what the questions ask about. */
export function codeIn<L extends ExampleLanguage>(language: L) {
  type Example = Extract<CodeExample, { language: L }>;
  const isWanted = (entry: { name: string; example: CodeExample }): entry is { name: string; example: Example } => entry.example.language === language;
  return {
    examples: lessons
      .flatMap(({ name, lesson }) => examplesOf(lesson).map((example, index) => ({ name: `${name}, example ${index + 1}`, example })))
      .filter(isWanted),
    questions: lessons
      .flatMap(({ name, lesson }) =>
        lesson.quiz.map((question, index) => ({ name: `${name}, question ${index + 1}`, question, code: question.code?.text ?? "" })),
      )
      .filter(({ question }) => question.code?.language === language),
  };
}

/** What the program really prints must be the right option, and none of the others. */
export function expectOnlyTheRightOption({ options }: Question, output: string): void {
  expect(options.filter(({ text }) => text === output)).toEqual([expect.objectContaining({ isRight: true })]);
}

/** The rules for everything that people read. */
export function expectCleanText(text: string) {
  expect(text).not.toMatch(/[\u2013\u2014]|\s{2}|TODO/);
  // Every mark has a partner, or the page would show it.
  expect(text.split("`").length % 2).toBe(1);
  expect(text.split("**").length % 2).toBe(1);
  // The page shows no code inside of bold words.
  expect(text).not.toMatch(/\*\*[^*`]*`[^*]*\*\*(?!\*)/);
}
