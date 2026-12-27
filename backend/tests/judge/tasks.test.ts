import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { tasks } from "../../content/tasks/index.ts";
import { createDockerCodeRunner, judgeImage } from "../../src/adapters/runner/docker.ts";
import type { CodeRunner } from "../../src/ports/code-runner.ts";
import { giveVerdict, jobFor, type Answer } from "../../src/services/judge/judge.ts";
import { prepareTask } from "../../src/services/judge/prepare-task.ts";
import { solutions } from "./task-solutions.ts";

const hasImage = spawnSync("docker", ["image", "inspect", judgeImage()], { stdio: "ignore" }).status === 0;

describe.each(tasks)("the task $slug", (task) => {
  const problem = prepareTask(task, "only for tests");
  const { right, wrong } = solutions[task.slug]!;

  it("has other hidden tests for another secret, and the same ones for the same secret", () => {
    expect(prepareTask(task, "only for tests")).toEqual(problem);
    const other = prepareTask(task, "another secret");
    expect(other.version).not.toBe(problem.version);
    expect(other.tests.filter(({ isHidden }) => !isHidden)).toEqual(problem.tests.filter(({ isHidden }) => !isHidden));
    expect(problem.tests.filter(({ isHidden }) => isHidden).length).toBeGreaterThanOrEqual(5);
  });

  it("offers a start and a right solution in each of its languages", () => {
    const languages = task.kind.type === "program" ? [...task.kind.languages] : [task.kind.type === "sql" ? "sql" : "javascript"];
    expect(Object.keys(task.starters)).toEqual(languages);
    expect([...new Set(right.map(({ language }) => language))]).toEqual(languages);
  });

  describe.skipIf(!hasImage)("in a real container", () => {
    const runner = hasImage ? createDockerCodeRunner({ NODE_ENV: "test" }) : (null as unknown as CodeRunner);
    const judge = async (answer: Answer) =>
      giveVerdict(problem, problem.tests, await runner.run(jobFor(problem, answer, problem.tests)));

    it.concurrent.each(right.map((answer) => [answer.language, answer] as const))("accepts a right solution in %s", async (_language, answer) => {
      const result = await judge(answer);
      expect(result).toMatchObject({ verdict: "accepted", passed: problem.tests.length, compileMessage: null });
    });

    it.concurrent.each(wrong.map((answer) => [answer.language, answer] as const))("refuses a wrong one in %s", async (_language, answer) => {
      const result = await judge(answer);
      expect(result.verdict).toBe("wrong_answer");
      expect(result.passed).toBeLessThan(problem.tests.length);
    });

    it.concurrent("refuses the code that it starts with, but can run it", async () => {
      const starters = Object.entries(task.starters) as [Answer["language"], string][];
      for (const [language, code] of starters) expect((await judge({ language, code })).verdict).toBe("wrong_answer");
    });
  });
});
