import { z } from "zod";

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

export const maxCodeBytes = 64 * 1024;
export const maxInputBytes = 16 * 1024;
const bytesOf = (text: string) => new TextEncoder().encode(text).length;

export const codeInputSchema = z
  .string()
  .refine((text) => text.trim() !== "", "Write some code first")
  .refine((text) => bytesOf(text) <= maxCodeBytes, "This is more than 64 KB, which is too long");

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
