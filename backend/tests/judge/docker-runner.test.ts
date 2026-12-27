import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { createDockerCodeRunner, judgeImage, openContainer } from "../../src/adapters/runner/docker.ts";
import { describeAttacks } from "./attacks.contract.ts";
import { contractHelpers, describeCodeRunner, testLimits } from "./code-runner.contract.ts";

const hasImage = spawnSync("docker", ["image", "inspect", judgeImage()], { stdio: "ignore" }).status === 0;

// Without the image, these tests are skipped on a computer: `npm run judge:image --workspace backend` makes it.
it.runIf(process.env["CI"])("CI has the image, so nothing is skipped there", () => expect(hasImage).toBe(true));

describe.skipIf(!hasImage)("with Docker", () => {
  describeCodeRunner("the runner in a container", createDockerCodeRunner({ NODE_ENV: "test" }));

  // Here Docker closes nothing: there is a network, and the script has all rights, as in a sandbox. So this proves
  // that the script itself closes everything.
  describeAttacks("the runner script alone", contractHelpers(createDockerCodeRunner({ NODE_ENV: "test" }, openContainer)));

  it("leaves no container behind", async () => {
    const runner = createDockerCodeRunner({ NODE_ENV: "test" });
    const containers = () =>
      spawnSync("docker", ["ps", "--all", "--quiet", "--filter", `ancestor=${judgeImage()}`], { encoding: "utf8" }).stdout;
    await runner.run({ program: { kind: "program", language: "c", code: "int main(void) { return 0; }" }, inputs: [""], limits: testLimits });
    await expect.poll(containers, { timeout: 5_000 }).toBe("");
  });
});

it.each([{ NODE_ENV: "production" }, { NODE_ENV: "development", VERCEL: "1" }])("never starts on a live site (%o)", (environment) => {
  expect(() => createDockerCodeRunner(environment)).toThrow("must not run on a live site");
});
