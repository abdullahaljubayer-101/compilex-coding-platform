import type { Problem } from "../../../content/problems/problem.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";

export interface WrongAnswer extends Answer {
  /** What is wrong with it. */
  mistake: string;
}

/** What the judge must accept and refuse. */
export interface Answers {
  /** One for each language of the problem, at least. */
  right: Answer[];
  /** Mistakes that learners really make. */
  wrong: WrongAnswer[];
  /** Right results, but too slow. Only for problems that ask for a fast answer. */
  slow?: Answer[];
}

/**
 * Fills the starter code of a problem, like a learner does. So the tests also prove that the starter code reads the
 * input well and fast enough. Each change is a piece of the starter and what comes in its place.
 */
export function complete(problem: Problem, language: Answer["language"], ...changes: [piece: string, by: string][]): Answer {
  let code = problem.starters[language];
  if (code === undefined) throw new Error(`${problem.slug} has no starter code in ${language}`);
  for (const [piece, by] of changes) {
    if (!code.includes(piece)) throw new Error(`The starter code of ${problem.slug} in ${language} does not hold: ${piece}`);
    code = code.replace(piece, () => by);
  }
  return { language, code };
}
