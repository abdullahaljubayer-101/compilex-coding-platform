import type { ContentField } from "@compilex/shared";
import type { Course, Lesson } from "../../../content/courses/course.ts";
import type { Problem } from "../../../content/problems/problem.ts";
import type { Tutorial } from "../../../content/tutorials/tutorial.ts";

export type FieldAbout = Pick<ContentField, "key" | "label" | "group" | "kind">;

/** Gets every text that an admin can change, and returns the one to use. So reading and changing go the same way. */
export type OnText = (about: FieldAbout, text: string) => string;

/*
 * Only texts that no test proves can be changed. The code, the examples, what a program prints and which answer is
 * right stay as they are in the files, because an admin on the website could not check them.
 */

export function mapProblem(problem: Problem, onText: OnText): Problem {
  const text = "The problem";
  return {
    ...problem,
    title: line(onText, "title", "Title", "The card", problem.title),
    summary: line(onText, "summary", "Summary", "The card", problem.summary),
    statement: paragraphs(onText, "statement", "What to do", text, problem.statement),
    given: paragraphs(onText, "given", "What is given", text, problem.given),
    wanted: paragraphs(onText, "wanted", "What is wanted", text, problem.wanted),
    limits: paragraphs(onText, "limits", "Limits", text, problem.limits),
    hints: paragraphs(onText, "hints", "Hints, from a small one to a big one", "Hints", problem.hints),
  };
}

export const mapCourse = (course: Course, onText: OnText): Course => ({
  ...course,
  title: line(onText, "title", "Title", "The card", course.title),
  summary: onText({ key: "summary", label: "Summary", group: "The card", kind: "text" }, course.summary),
  goals: paragraphs(onText, "goals", "What somebody can do afterwards", "The page", course.goals),
});

export const mapLesson = (lesson: Lesson, onText: OnText): Lesson => ({
  ...lesson,
  title: line(onText, "title", "Title", "The lesson", lesson.title),
  summary: line(onText, "summary", "Summary", "The lesson", lesson.summary),
  sections: mapSections(lesson.sections, onText),
  quiz: lesson.quiz.map((question, index) => {
    const [key, group] = [`quiz.${index}`, `Question ${index + 1} of the quiz`];
    return {
      ...question,
      // With code, the question and its answers follow from what the code does.
      prompt: question.code ? question.prompt : line(onText, `${key}.prompt`, "Question", group, question.prompt),
      options: question.options.map((option, place) => ({
        ...option,
        text: question.code ? option.text : line(onText, `${key}.${place}.text`, `Answer ${place + 1}${option.isRight ? ", the right one" : ""}`, group, option.text),
        why: onText({ key: `${key}.${place}.why`, label: `What answer ${place + 1} explains`, group, kind: "text" }, option.why),
      })),
    };
  }),
});

export const mapTutorial = (tutorial: Tutorial, onText: OnText): Tutorial => ({
  ...tutorial,
  title: line(onText, "title", "Title", "The card", tutorial.title),
  summary: onText({ key: "summary", label: "Summary", group: "The card", kind: "text" }, tutorial.summary),
  result: onText({ key: "result", label: "What the reader has at the end", group: "The beginning", kind: "text" }, tutorial.result),
  needs: paragraphs(onText, "needs", "What has to be there before", "The beginning", tutorial.needs),
  sections: mapSections(tutorial.sections, onText),
});

function mapSections<Part, Content extends string | Part>(sections: { title: string; content: Content[] }[], onText: OnText) {
  return sections.map(({ title, content }, index) => {
    const [key, group] = [`sections.${index}`, `Part ${index + 1}: ${title}`];
    let texts = 0;
    return {
      title: line(onText, `${key}.title`, "Title", group, title),
      content: content.map((part, place) => {
        if (typeof part !== "string") return part;
        texts += 1;
        return onText({ key: `${key}.${place}`, label: `Text ${texts}`, group, kind: "text" }, part) as Content;
      }),
    };
  });
}

const line = (onText: OnText, key: string, label: string, group: string, text: string) => onText({ key, label, group, kind: "line" }, text);

function paragraphs(onText: OnText, key: string, label: string, group: string, texts: string[]): string[] {
  const together = texts.join("\n\n");
  const changed = onText({ key, label, group, kind: "paragraphs" }, together);
  return changed === together ? texts : splitParagraphs(changed);
}

const splitParagraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
