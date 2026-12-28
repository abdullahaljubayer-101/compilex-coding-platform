import { z } from "zod";
import { errorBodySchema } from "./errors.ts";

/** The languages of the compiler page. A problem says itself which of them it offers. */
export const languages = ["javascript", "python", "java", "c", "cpp"] as const;
export const languageSchema = z.enum(languages, "Choose one of the languages");
export type Language = z.infer<typeof languageSchema>;

export const languageNames: Record<Language | "sql", string> = {
  javascript: "JavaScript",
  python: "Python",
  java: "Java",
  c: "C",
  cpp: "C++",
  sql: "SQL",
};

/**
 * Processor time for one test. C and C++ are so fast that a slow way to solve a problem would still pass in 2 seconds,
 * while the best way in Python needs a big part of its 4.
 */
export const timeLimitSeconds: Record<Language | "sql", number> = { javascript: 2, python: 4, java: 4, c: 1, cpp: 1, sql: 2 };
export const inSeconds = (seconds: number) => `${seconds} second${seconds === 1 ? "" : "s"}`;

/** What the pages say about the other limits. The languages themselves get a little more memory on top. */
export const memoryLimitMb = 256;
export const maxOutputKb = 64;

export const maxCodeBytes = 64 * 1024;
export const maxInputBytes = 16 * 1024;
const bytesOf = (text: string) => new TextEncoder().encode(text).length;

/**
 * Text that reaches a program. Half of a character pair, like "\ud800" alone, is allowed in JSON but cannot be written
 * into a file. Every text for the judge starts from this schema, so nothing broken ever starts a machine.
 */
const programTextSchema = z
  .string()
  .refine((text) => text.isWellFormed(), "This holds a broken character that no program can read. Please remove it");

export const codeInputSchema = programTextSchema
  .refine((text) => text.trim() !== "", "Write some code first")
  .refine((text) => bytesOf(text) <= maxCodeBytes, "This is more than 64 KB, which is too long");

/** Any program on the compiler page. */
export const runCodeSchema = z.object({
  language: languageSchema,
  code: codeInputSchema,
  /** What the program reads. */
  input: programTextSchema
    .refine((text) => bytesOf(text) <= maxInputBytes, "This is more than 16 KB, which is too long")
    .default(""),
});
export type RunCode = z.input<typeof runCodeSchema>;

/** An answer to a task. */
export const answerSchema = z.object({
  language: z.enum([...languages, "sql"], "Choose one of the languages"),
  code: codeInputSchema,
});
export type Answer = z.infer<typeof answerSchema>;

/** How one run ended. */
const outcomes = ["finished", "compile_error", "runtime_error", "time_limit", "memory_limit", "output_limit"] as const;
export type Outcome = (typeof outcomes)[number];

/** The result of a whole answer. */
export const verdictSchema = z.enum(["accepted", "wrong_answer", ...outcomes]).exclude(["finished"]);
export type Verdict = z.infer<typeof verdictSchema>;

/** One test. Of a hidden one, nobody learns more than whether it passed. */
export const testResultSchema = z.object({
  number: z.number(),
  isHidden: z.boolean(),
  /** "not_run" after the first test that did not end well. */
  status: z.union([verdictSchema, z.literal("not_run")]),
  details: z.object({ input: z.string(), expected: z.string(), output: z.string(), errors: z.string() }).nullable(),
});
export type TestResult = z.infer<typeof testResultSchema>;

export const judgeResultSchema = z.object({
  verdict: verdictSchema,
  passed: z.number(),
  total: z.number(),
  /** What the compiler says, only with "compile_error". */
  compileMessage: z.string().nullable(),
  tests: z.array(testResultSchema),
  /** Of the slowest and of the biggest test. Null when nothing could be measured. */
  cpuMs: z.number().nullable(),
  memoryMb: z.number().nullable(),
});
export type JudgeResult = z.infer<typeof judgeResultSchema>;

/** The result of the compiler page. */
export const runResultSchema = z.object({
  outcome: z.enum(outcomes),
  output: z.string(),
  errors: z.string(),
  /** What the compiler says, only with "compile_error". */
  compileMessage: z.string().nullable(),
  exitCode: z.number().nullable(),
  /** For example "SIGSEGV". */
  signal: z.string().nullable(),
  cpuMs: z.number().nullable(),
  memoryMb: z.number().nullable(),
});
export type RunResult = z.infer<typeof runResultSchema>;

/** What the API says while a job is on its way: one JSON object on each line. */
export const jobEventSchema = <Result extends z.ZodType>(result: Result) =>
  z.discriminatedUnion("event", [
    /** Repeated every second while all machines are taken. */
    z.object({ event: z.literal("waiting") }),
    z.object({ event: z.literal("running") }),
    z.object({
      event: z.literal("done"),
      result,
      /** The same code was judged before, so nothing ran and nothing was used up. */
      isSaved: z.boolean(),
      runsLeftToday: z.number(),
    }),
    /** The same as in an error answer. It comes when something fails after the first line was sent. */
    errorBodySchema.extend({ event: z.literal("failed") }),
  ]);
export type JobEvent<Result> =
  | { event: "waiting" }
  | { event: "running" }
  | { event: "done"; result: Result; isSaved: boolean; runsLeftToday: number };

export const runsLeftSchema = z.object({ runsLeftToday: z.number() });

export const taskListSchema = z.object({
  tasks: z.array(z.object({ slug: z.string(), title: z.string(), languages: z.array(answerSchema.shape.language) })),
});
export type TaskList = z.infer<typeof taskListSchema>;

export const taskSchema = z.object({
  slug: z.string(),
  title: z.string(),
  statement: z.array(z.string()),
  languages: z.array(answerSchema.shape.language),
  /** The code to begin with, for each language. */
  starters: z.partialRecord(answerSchema.shape.language, z.string()),
  examples: z.array(z.object({ input: z.string(), expected: z.string() })),
  /** Only their number. Nobody gets to see them. */
  hiddenTests: z.number(),
});
export type TaskDetails = z.infer<typeof taskSchema>;
