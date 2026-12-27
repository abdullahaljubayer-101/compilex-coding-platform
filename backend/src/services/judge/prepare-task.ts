import { createHash } from "node:crypto";
import type { Task } from "../../../content/tasks/task.ts";
import type { ProblemTest, ProblemToJudge } from "./problem.ts";
import { createRandom } from "./random.ts";

/** Makes the tests of a task. The same secret makes the same tests, on every instance of the API. */
export function prepareTask(task: Task, secret: string): ProblemToJudge {
  const test = (isHidden: boolean) => (input: string): ProblemTest => ({ input, expected: task.answer(input), isHidden });
  const tests = [
    ...task.examples.map(test(false)),
    ...task.hidden(createRandom(secret, task.slug)).map(test(true)),
  ];
  const version = createHash("sha256").update(JSON.stringify([task.slug, task.checker, tests])).digest("hex");
  return { version, kind: task.kind, checker: task.checker, tests };
}
