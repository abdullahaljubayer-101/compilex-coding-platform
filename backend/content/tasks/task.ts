import type { Language } from "@compilex/shared";
import type { Checker, ProblemToJudge } from "../../src/services/judge/problem.ts";
import type { Random } from "../../src/services/judge/random.ts";

/**
 * A small task on the compiler page, to try out the judge. The real problems get their own pages.
 * This repo is public. So hidden inputs are never written here, only the way to make them from a secret.
 */
export interface Task {
  slug: string;
  title: string;
  /** Short paragraphs of plain text. */
  statement: string[];
  kind: ProblemToJudge["kind"];
  checker: Checker;
  starters: Partial<Record<Language | "sql", string>>;
  examples: string[];
  /** Makes the hidden inputs. */
  hidden: (random: Random) => string[];
  /** The right output for an input. It runs in our own code and never beside the program of a learner. */
  answer: (input: string) => string;
}
