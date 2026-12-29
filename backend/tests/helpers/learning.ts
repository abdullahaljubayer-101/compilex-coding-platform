import { courseSchema, learningSchema, lessonSchema, quizResultSchema, tutorialSchema, type QuizResult } from "@compilex/shared";
import { courses } from "../../content/courses/index.ts";
import type { Browser } from "./start-site.ts";

export const [python, typescript] = courses as [(typeof courses)[number], (typeof courses)[number]];

const quizOf = (course: string, lesson: string) =>
  courses.find(({ slug }) => slug === course)!.lessons.find(({ slug }) => slug === lesson)!.quiz;

export const rightAnswers = (course: string, lesson: string) =>
  quizOf(course, lesson).map(({ options }) => options.findIndex(({ isRight }) => isRight));

/** The first question wrong and the others right. */
export const almostRight = (course: string, lesson: string) => {
  const [first = 0, ...others] = rightAnswers(course, lesson);
  return [(first + 1) % 3, ...others];
};

export const learningOf = async (browser: Browser) => learningSchema.parse((await browser.get("/learning")).body);
export const courseOf = async (browser: Browser, slug: string) => courseSchema.parse((await browser.get(`/courses/${slug}`)).body);
export const lessonOf = async (browser: Browser, course: string, lesson: string) =>
  lessonSchema.parse((await browser.get(`/courses/${course}/lessons/${lesson}`)).body);
export const tutorialOf = async (browser: Browser, slug: string) => tutorialSchema.parse((await browser.get(`/tutorials/${slug}`)).body);

export async function answer(browser: Browser, course: string, lesson: string, answers = rightAnswers(course, lesson)): Promise<QuizResult> {
  return quizResultSchema.parse((await browser.post(`/courses/${course}/lessons/${lesson}/quiz`, { answers })).body);
}
