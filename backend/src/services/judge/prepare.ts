import { createHash } from "node:crypto";
import type { Problem, TestData } from "../../../content/problems/problem.ts";
import type { ProblemToJudge } from "./problem.ts";
import { createRandom } from "./random.ts";

/** Makes the tests of a problem. The same secret makes the same tests, on every instance of the API. */
export function prepareProblem({ slug, kind, checker, examples, hidden }: Problem, secret: string): ProblemToJudge {
  const test = (isHidden: boolean) => ({ input, expected }: TestData) => ({ input, expected, isHidden });
  const tests = [...examples.map(test(false)), ...hidden(createRandom(secret, slug)).map(test(true))];
  const version = createHash("sha256").update(JSON.stringify([slug, checker, tests])).digest("hex");
  return { version, kind, checker, tests };
}
