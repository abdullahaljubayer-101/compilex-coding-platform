import type { AlgorithmId, CourseLevel, ExampleLanguage, PlayStep } from "@compilex/shared";

/** A course of the learning pages. Every text is written for CompileX. */
export interface Course {
  /** Part of the address of the page. It never changes, because the progress of people belongs to it. */
  slug: string;
  title: string;
  level: CourseLevel;
  tags: string[];
  /** One or two sentences for the card. */
  summary: string;
  /** What somebody can do afterwards. */
  goals: string[];
  lessons: Lesson[];
}

export interface Lesson {
  /** Unique inside its course. It never changes either. */
  slug: string;
  title: string;
  /** One sentence for the list of lessons. */
  summary: string;
  sections: Section[];
  /** The slugs of problems that ask for what the lesson has shown. */
  practice?: string[];
  /** Algorithms of the lesson that the visualizer can show. */
  watch?: AlgorithmId[];
  quiz: Question[];
}

export interface Section {
  title: string;
  /**
   * Paragraphs and code in the order of reading. Words between backticks are shown as code, "**important**" words
   * are bold, and lines that start with "- " become a list.
   */
  content: (string | CodeExample | { pictures: Picture[] })[];
}

/** A whole little program. A test runs every one of them, so no lesson shows code that does not work. */
export type CodeExample = Example<"python", { prints: string }> | Example<"typescript", { prints: string }> | ReactExample | PagePart;

/** The component `App`, and what it shows. The test does the same steps. */
type ReactExample = Example<"tsx", { shows: PlayStep[] }>;

type Example<L extends ExampleLanguage, Result> = { language: L; code: string } & (Result | Fails);

/** HTML or CSS that also belongs to a picture of the same lesson, where a browser tests it. */
interface PagePart {
  language: "html" | "css";
  code: string;
}

/** The last line of what Python says, or what the TypeScript compiler says. */
interface Fails {
  fails: string;
}

/** A small page that the reader sees. In the styles, `.page` is the page itself. */
export interface Picture {
  verdict?: "good" | "bad";
  caption: string;
  /** What there is to see, for people who cannot see it. */
  description: string;
  html: string;
  css: string;
  /** It works with the mouse and the keyboard. Only for pages on which everything does something. */
  isLive?: true;
  /** The rule of the accessibility checker axe that a bad example breaks. A test looks if it really does. */
  breaks?: string;
}

export interface Question {
  prompt: string;
  /**
   * With code, the question is always what it prints or shows. So a test can run it and find the right option itself.
   * For React, `after` holds what the question says that somebody does, like `Click "Add"`.
   */
  code?: { language: ExampleLanguage; text: string; after?: string[] };
  options: Option[];
}

export interface Option {
  text: string;
  /** Exactly one option of a question has it. It never leaves the backend. */
  isRight?: true;
  /** Why it is right or wrong. A learner reads it after choosing this option. */
  why: string;
}

/** Several courses in a good order. */
export interface Path {
  slug: string;
  title: string;
  level: CourseLevel;
  summary: string;
  courses: string[];
}

/** Only the plan so far. They get their texts after the courses. */
export interface PlannedTutorial {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
}
