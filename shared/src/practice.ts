import { z } from "zod";
import { answerSchema, codeInputSchema, judgeResultSchema, verdictSchema } from "./judge.ts";
import { storableTextSchema } from "./people.ts";
import { badgeSchema, standingSchema } from "./ranking.ts";

export const categories = ["algorithms", "data_structures", "frontend", "backend", "database"] as const;
export const categorySchema = z.enum(categories);
export type Category = z.infer<typeof categorySchema>;

export const categoryNames: Record<Category, string> = {
  algorithms: "Algorithms",
  data_structures: "Data Structures",
  frontend: "Frontend",
  backend: "Backend",
  database: "Database",
};

/** From easy to hard. */
export const difficulties = ["easy", "medium", "hard"] as const;
export const difficultySchema = z.enum(difficulties);
export type Difficulty = z.infer<typeof difficultySchema>;

export const difficultyNames: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

/** Points for solving a problem. Each person gets them once for each problem. */
export const xpFor: Record<Difficulty, number> = { easy: 50, medium: 100, hard: 150 };

/** Extra points for a right answer to the challenge of the week, in that week. */
export const weeklyBonusXp = 50;

/** Points for a passed quiz. The lessons are not open yet, so only sample people have them. */
export const lessonQuizXp = 10;

/** An answer to a problem is kept, so it is smaller than what the compiler page allows. */
export const maxSolutionKb = 16;
const solutionLanguageSchema = answerSchema.shape.language;
const isShortEnough = (code: string) => new TextEncoder().encode(code).length <= maxSolutionKb * 1024;
const tooLong = `This is more than ${maxSolutionKb} KB, which is too long`;

export const solutionSchema = z.object({
  language: solutionLanguageSchema,
  code: codeInputSchema.refine(isShortEnough, tooLong).and(storableTextSchema),
});
export type Solution = z.infer<typeof solutionSchema>;

/** A draft may also be empty, because somebody may start with an empty page. */
export const draftInputSchema = z.object({
  code: storableTextSchema
    .refine((code) => code.isWellFormed(), "This holds a broken character")
    .refine(isShortEnough, tooLong),
});
export const draftListSchema = z.object({
  /** The newest first, so the page can open the language that was used last. */
  drafts: z.array(z.object({ language: solutionLanguageSchema, code: z.string(), updatedAt: z.string() })),
});

/** What the reader has done with a problem. Null for a new one and for signed-out visitors. */
const problemStateSchema = z.enum(["solved", "tried"]).nullable();
export type ProblemState = z.infer<typeof problemStateSchema>;

export const problemSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  category: categorySchema,
  difficulty: difficultySchema,
  /** Our guess, not a measurement. */
  minutes: z.number(),
  xp: z.number(),
  /** People, sample people included. */
  solvedBy: z.number(),
  state: problemStateSchema,
  isBookmarked: z.boolean(),
});
export type ProblemSummary = z.infer<typeof problemSummarySchema>;

const weeklyChallengeSchema = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  difficulty: difficultySchema,
  xp: z.number(),
  bonusXp: z.number(),
  endsAt: z.string(),
  /** Since the start of the week. */
  solvedBy: z.number(),
  /** Whether the reader has got the bonus for this problem already. */
  hasBonus: z.boolean(),
});
export type WeeklyChallengeDetails = z.infer<typeof weeklyChallengeSchema>;

export const problemListSchema = z.object({
  problems: z.array(problemSummarySchema),
  /** The slugs of the problems that fit best, the best one first. */
  recommended: z.array(z.string()),
  weekly: weeklyChallengeSchema,
  /** Null for signed-out visitors. */
  progress: z
    .object({
      solved: z.number(),
      /** Null for employers and admins, who get no points. */
      standing: standingSchema.nullable(),
    })
    .nullable(),
});
export type ProblemList = z.infer<typeof problemListSchema>;

const cellSchema = z.union([z.string(), z.number(), z.null()]);
export const tableSchema = z.object({ name: z.string(), columns: z.array(z.string()), rows: z.array(z.array(cellSchema)) });
export type ExampleTable = z.infer<typeof tableSchema>;

export const problemSchema = problemSummarySchema.extend({
  statement: z.array(z.string()),
  given: z.array(z.string()),
  wanted: z.array(z.string()),
  limits: z.array(z.string()),
  hints: z.array(z.string()),
  languages: z.array(solutionLanguageSchema),
  /** When the answer is a function. Its input is a list of the arguments, as JSON. */
  functionName: z.string().nullable(),
  starters: z.partialRecord(solutionLanguageSchema, z.string()),
  examples: z.array(
    z.object({ input: z.string(), expected: z.string(), explanation: z.string(), tables: z.array(tableSchema).nullable() }),
  ),
  /** Only their number. Nobody gets to see them. */
  hiddenTests: z.number(),
  related: z.array(problemSummarySchema.pick({ slug: true, title: true, category: true, difficulty: true, state: true })),
  lastSolvers: z.array(
    z.object({ username: z.string(), displayName: z.string(), isSample: z.boolean(), solvedAt: z.string() }),
  ),
  /** Only while this problem is the challenge of the week. */
  weekly: weeklyChallengeSchema.pick({ bonusXp: true, endsAt: true, hasBonus: true }).nullable(),
});
export type ProblemDetails = z.infer<typeof problemSchema>;

/** The result of a submission, and what it brought. */
export const submissionResultSchema = judgeResultSchema.extend({
  submissionId: z.string(),
  /** Points for solving the problem for the first time, otherwise 0. */
  xp: z.number(),
  /** Points for the challenge of the week, otherwise 0. */
  bonusXp: z.number(),
  /** Null when the level stays the same. */
  newLevel: z.number().nullable(),
  newBadges: z.array(badgeSchema),
  /** The same code was accepted before, so it did not bring the day for the streak, and nothing else did so today. */
  needsNewCode: z.boolean(),
});
export type SubmissionResult = z.infer<typeof submissionResultSchema>;

export const submissionSummarySchema = z.object({
  id: z.string(),
  language: solutionLanguageSchema,
  verdict: verdictSchema,
  passed: z.number(),
  total: z.number(),
  createdAt: z.string(),
  /** Part of the example history that every demo visit starts with. */
  isSample: z.boolean(),
});
export type SubmissionSummary = z.infer<typeof submissionSummarySchema>;

export const submissionListSchema = z.object({ submissions: z.array(submissionSummarySchema) });
export const submissionSchema = submissionSummarySchema.extend({
  code: z.string(),
  /** Null when nobody measured anything, in the example history. */
  result: judgeResultSchema.nullable(),
});
