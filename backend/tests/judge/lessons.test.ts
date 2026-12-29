import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { createDockerCodeRunner, judgeImage } from "../../src/adapters/runner/docker.ts";
import { limitsFor } from "../../src/policies/run-limits.ts";
import type { Program } from "../../src/ports/code-runner.ts";
import { codeIn, expectOnlyTheRightOption } from "../content/examples.ts";

const hasImage = spawnSync("docker", ["image", "inspect", judgeImage()], { stdio: "ignore" }).status === 0;

/** The same machine and the same Python that run the code of learners. */
async function run(code: string) {
  const program: Program = { kind: "program", language: "python", code };
  const { results } = await createDockerCodeRunner({ NODE_ENV: "test" }).run({ program, inputs: [""], limits: limitsFor(program) });
  return results[0]!;
}

// Without the image, these tests are skipped on a computer: `npm run judge:image --workspace backend` makes it.
describe.skipIf(!hasImage).concurrent("the Python code", { timeout: 60_000 }, () => {
  const { examples, questions } = codeIn("python");

  it.each(examples)("of $name does what the lesson says", async ({ example }) => {
    const { outcome, output, errors } = await run(example.code);
    if ("fails" in example) {
      expect(outcome).toBe("crashed");
      expect(errors.trimEnd().split("\n").at(-1)).toBe(example.fails);
    } else {
      expect([outcome, output.trimEnd()]).toEqual(["finished", example.prints]);
    }
  });

  it.each(questions)("of $name prints the right option and no other one", async ({ question, code }) => {
    const { output } = await run(code);
    expectOnlyTheRightOption(question, output.trimEnd());
  });
});
