import type { Category, Difficulty, Language } from "@compilex/shared";
import type { Checker, ProblemToJudge } from "../../src/services/judge/problem.ts";
import type { Random } from "../../src/services/judge/random.ts";

/**
 * A problem of the practice page. This repo is public. So hidden inputs are never written here, only the way to make
 * them from a secret.
 */
export interface Problem {
  /** Part of the address of the page. It never changes, because submissions and points belong to it. */
  slug: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  /** How long a learner may need. An estimate by us, not a measurement. */
  minutes: number;
  /** Problems with the same tags are shown as related. */
  tags: string[];
  /** One sentence for the list. */
  summary: string;
  /** Paragraphs of plain text. Words between backticks are shown as code, and lines that start with "- " as a list. */
  statement: string[];
  /** What the program reads, or what the function gets, or the tables of a database. */
  given: string[];
  /** What the answer must look like. */
  wanted: string[];
  /** What a learner can rely on, for example how big a number can get. */
  limits: string[];
  /** From a small push to almost the whole idea. The page shows them one after the other. */
  hints: string[];
  kind: ProblemToJudge["kind"];
  checker: Checker;
  /** The code to begin with. It reads the input already. */
  starters: Partial<Record<Language | "sql", string>>;
  examples: Example[];
  hidden: (random: Random) => TestData[];
}

export interface TestData {
  input: string;
  expected: string;
}

export interface Example extends TestData {
  explanation: string;
  /** For a database: what is in the tables. That is easier to read than the statements that make them. */
  tables?: Table[];
}

export interface Table {
  name: string;
  columns: string[];
  rows: (string | number | null)[][];
}

interface Definition<Case> extends Omit<Problem, "examples" | "hidden"> {
  examples: { case: Case; explanation: string }[];
  hidden: (random: Random) => Case[];
  /** Writes a case the way the program of a learner reads it. */
  write: (given: Case) => string;
  /** The right output. It runs in our own code and never beside the program of a learner. */
  solve: (given: Case) => string;
  tables?: (given: Case) => Table[];
}

/** Lets a problem describe its tests as data. The texts that go to the judge and back are made from them. */
export function defineProblem<Case>({ examples, hidden, write, solve, tables, ...rest }: Definition<Case>): Problem {
  const toTest = (given: Case): TestData => ({ input: write(given), expected: solve(given) });
  return {
    ...rest,
    examples: examples.map(({ case: given, explanation }) => ({ ...toTest(given), explanation, ...(tables && { tables: tables(given) }) })),
    hidden: (random) => hidden(random).map(toTest),
  };
}

export const everyLanguage = { type: "program", languages: ["javascript", "python", "java", "c", "cpp"] } as const;
