import { z } from "zod";
import { difficultySchema } from "./practice.ts";
import { badgeSchema } from "./ranking.ts";

/** From easy to hard. */
export const courseLevels = ["beginner", "intermediate", "advanced"] as const;
export const courseLevelSchema = z.enum(courseLevels);
export type CourseLevel = z.infer<typeof courseLevelSchema>;

export const courseLevelNames: Record<CourseLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const exampleLanguages = [
  "python",
  "typescript",
  "tsx",
  "html",
  "css",
  "javascript",
  "sql",
  "yaml",
  "json",
  "shell",
  "text",
] as const;
export const exampleLanguageSchema = z.enum(exampleLanguages);
export type ExampleLanguage = z.infer<typeof exampleLanguageSchema>;

export const exampleLanguageNames: Record<ExampleLanguage, string> = {
  python: "Python",
  typescript: "TypeScript",
  tsx: "React",
  html: "HTML",
  css: "CSS",
  javascript: "JavaScript",
  sql: "SQL",
  yaml: "YAML",
  json: "JSON",
  shell: "Terminal",
  text: "Text",
};

/** What the visualizer can show. */
export const algorithmIds = ["bubble-sort", "merge-sort", "quick-sort", "binary-search", "breadth-first", "depth-first"] as const;
export const algorithmIdSchema = z.enum(algorithmIds);
export type AlgorithmId = z.infer<typeof algorithmIdSchema>;

export const algorithmNames: Record<AlgorithmId, string> = {
  "bubble-sort": "bubble sort",
  "merge-sort": "merge sort",
  "quick-sort": "quick sort",
  "binary-search": "binary search",
  "breadth-first": "breadth first search",
  "depth-first": "depth first search",
};

/** Points for a quiz that is passed for the first time. */
export const lessonQuizXp = 10;

const named = z.object({ slug: z.string(), title: z.string() });

export const courseSummarySchema = named.extend({
  level: courseLevelSchema,
  tags: z.array(z.string()),
  summary: z.string(),
  lessons: z.number(),
  /** For all lessons together. */
  minutes: z.number(),
  /** People who take it, sample people included. */
  learners: z.number(),
  /** Lessons that the reader has passed. */
  passed: z.number(),
  isEnrolled: z.boolean(),
  isSaved: z.boolean(),
});
export type CourseSummary = z.infer<typeof courseSummarySchema>;

const pathSummarySchema = named.extend({
  level: courseLevelSchema,
  summary: z.string(),
  /** Their slugs, in the order of learning. */
  courses: z.array(z.string()),
  isEnrolled: z.boolean(),
});
export type PathSummary = z.infer<typeof pathSummarySchema>;

const tutorialSummarySchema = named.extend({
  summary: z.string(),
  tags: z.array(z.string()),
  /** For reading it. */
  minutes: z.number(),
  isSaved: z.boolean(),
});
export type TutorialSummary = z.infer<typeof tutorialSummarySchema>;

/** Where the reader goes on. */
const nextLessonSchema = named.extend({
  course: named,
  /** Its place in the course, from 1. */
  number: z.number(),
  minutes: z.number(),
});
export type NextLesson = z.infer<typeof nextLessonSchema>;

export const learningSchema = z.object({
  paths: z.array(pathSummarySchema),
  courses: z.array(courseSummarySchema),
  tutorials: z.array(tutorialSummarySchema),
  /** Null for somebody who has started nothing, or finished everything that was started. */
  next: nextLessonSchema.nullable(),
});
export type Learning = z.infer<typeof learningSchema>;

/** Null without a passed quiz. `isSample` marks what a demo learner has not really done. The date is the one in Dhaka. */
const passedSchema = z.object({ on: z.iso.date(), isSample: z.boolean() }).nullable();

export const courseSchema = courseSummarySchema.extend({
  goals: z.array(z.string()),
  plan: z.array(named.extend({ summary: z.string(), minutes: z.number(), passed: passedSchema })),
  /** Where to begin or to go on in this course. Null when it is finished. */
  next: nextLessonSchema.nullable(),
  paths: z.array(named),
  lastLearners: z.array(
    z.object({
      username: z.string(),
      displayName: z.string(),
      isSample: z.boolean(),
      passed: z.number(),
      activeAt: z.iso.datetime(),
    }),
  ),
});
export type CourseDetails = z.infer<typeof courseSchema>;

/** What a React component shows, at first or after somebody did something. */
const playStepSchema = z.object({
  /** Like `Click "Add"`. Missing for the first look. */
  after: z.string().optional(),
  /** Buttons and fields stand in square brackets. */
  page: z.string(),
  /** What the program wrote to the console since the step before. */
  prints: z.string().optional(),
});
export type PlayStep = z.infer<typeof playStepSchema>;

const codeExampleSchema = z.object({
  language: exampleLanguageSchema,
  code: z.string(),
  /** Its path in the folder of a tutorial. The code is always the whole file. */
  file: z.string().optional(),
  /** One of three: what the program prints, the message about its mistake, or what a component shows. HTML and CSS have none. */
  prints: z.string().optional(),
  fails: z.string().optional(),
  shows: z.array(playStepSchema).optional(),
});
export type CodeExample = z.infer<typeof codeExampleSchema>;

/** A small page inside of a lesson or a tutorial. */
const pictureSchema = z.object({
  verdict: z.enum(["good", "bad"]).optional(),
  /** For everybody, below the picture. */
  caption: z.string(),
  /** What there is to see, for people who cannot see it. */
  description: z.string(),
  html: z.string(),
  css: z.string(),
  /** It can be used with the mouse and the keyboard. All others are only there to look at. */
  isLive: z.boolean(),
});
export type Picture = z.infer<typeof pictureSchema>;

/** Texts, programs and pictures, in the order of reading. */
const contentSchema = z.array(z.union([z.string(), codeExampleSchema, z.object({ pictures: z.array(pictureSchema) })]));
export type Content = z.infer<typeof contentSchema>;

const questionSchema = z.object({
  prompt: z.string(),
  code: z.object({ language: exampleLanguageSchema, text: z.string() }).nullable(),
  /** Only the texts. Which one is right stays on the server until somebody has answered. */
  options: z.array(z.string()),
});
export type QuizQuestion = z.infer<typeof questionSchema>;

export const lessonSchema = named.extend({
  course: named,
  number: z.number(),
  /** How many lessons the course has. */
  of: z.number(),
  minutes: z.number(),
  sections: z.array(z.object({ title: z.string(), content: contentSchema })),
  quiz: z.array(questionSchema),
  /** Problems that ask for what the lesson has shown. */
  practice: z.array(named.extend({ difficulty: difficultySchema })),
  /** The algorithms of the lesson that the visualizer can show. */
  watch: z.array(algorithmIdSchema),
  passed: passedSchema,
  previous: named.nullable(),
  following: named.nullable(),
});
export type LessonDetails = z.infer<typeof lessonSchema>;

export const tutorialSchema = tutorialSummarySchema.extend({
  /** What the reader has at the end. */
  result: z.string(),
  /** Like "December 2026". */
  writtenIn: z.string(),
  versions: z.array(z.object({ name: z.string(), version: z.string() })),
  /** What has to be there before the first step. */
  needs: z.array(z.string()),
  sections: z.array(z.object({ title: z.string(), content: contentSchema })),
  practice: z.array(named.extend({ difficulty: difficultySchema })),
});
export type TutorialDetails = z.infer<typeof tutorialSchema>;

/** The place of the chosen option for each question, from 0. */
export const quizInputSchema = z.object({
  answers: z.array(z.number("Choose an answer").int().min(0, "Choose an answer").max(20)).min(1).max(20),
});
export type QuizInput = z.infer<typeof quizInputSchema>;

export const quizResultSchema = z.object({
  /** For each question: whether the chosen option is right, and why. A wrong answer does not tell which one is right. */
  answers: z.array(z.object({ isRight: z.boolean(), why: z.string() })),
  /** All of them are right. */
  isPassed: z.boolean(),
  /** Points for passing this quiz for the first time, otherwise 0. */
  xp: z.number(),
  newLevel: z.number().nullable(),
  newBadges: z.array(badgeSchema),
  /** The last missing lesson of the course was passed with it. */
  finishesCourse: z.boolean(),
});
export type QuizResult = z.infer<typeof quizResultSchema>;
