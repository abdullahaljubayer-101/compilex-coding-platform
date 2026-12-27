import { createHash } from "node:crypto";
import type { Problem, TestData } from "../../../content/problems/problem.ts";
import type { Task } from "../../../content/tasks/task.ts";
import type { ProblemToJudge } from "./problem.ts";
import { createRandom } from "./random.ts";

/** Makes the tests of a problem. The same secret makes the same tests, on every instance of the API. */
export function prepareProblem({ slug, kind, checker, examples, hidden }: Problem, secret: string): ProblemToJudge {
  return prepare({ slug, kind, checker }, examples, hidden(createRandom(secret, slug)));
}

/** The same for one of the small tasks on the compiler page. */
export function prepareTask({ slug, kind, checker, examples, hidden, answer }: Task, secret: string): ProblemToJudge {
  const test = (input: string): TestData => ({ input, expected: answer(input) });
  return prepare({ slug, kind, checker }, examples.map(test), hidden(createRandom(secret, slug)).map(test));
}

function prepare(
  { slug, kind, checker }: Pick<Problem, "slug" | "kind" | "checker">,
  examples: TestData[],
  hidden: TestData[],
): ProblemToJudge {
  const tests = [examples, hidden].flatMap((group) =>
    group.map(({ input, expected }) => ({ input, expected, isHidden: group === hidden })),
  );
  const version = createHash("sha256").update(JSON.stringify([slug, checker, tests])).digest("hex");
  return { version, kind, checker, tests };
}
