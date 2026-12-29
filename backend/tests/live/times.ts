/**
 * Checks the time limits of chosen problems in the real sandbox, because all of them together need a good part of the
 * free time of a month. It tells first how much it is going to use.
 * Usage: npm run test:sandbox:times --workspace backend -- two-sum three-sum
 */
import { spawnSync } from "node:child_process";
import { limitsFor, usualJobCpuMs } from "../../src/policies/run-limits.ts";
import { jobFor } from "../../src/services/judge/judge.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { answersFor } from "../judge/problems/index.ts";
import { chooseProblems, chosenProblems } from "./chosen.ts";
import { secondsBetweenStarts } from "./pace.ts";

const slugs = process.argv.slice(2);
if (slugs.length === 0) throw new Error("Name at least one problem, like two-sum. `npm run test:sandbox` tests all of them.");

const jobs = chooseProblems(slugs).flatMap((problem) => {
  const { right, slow = [] } = answersFor[problem.slug]!;
  const prepared = prepareProblem(problem, "only for tests");
  // A slow answer runs until its limit, on top of what every run needs.
  return [...right.map(() => usualJobCpuMs), ...slow.map((answer) => usualJobCpuMs + limitsFor(jobFor(prepared, answer, []).program).cpuMs)];
});
const minutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));
console.log(
  `This starts ${jobs.length} machines. Minutes until the end: about ${minutes(jobs.length * secondsBetweenStarts)}. It uses ` +
    `about ${minutes(jobs.reduce((sum, cpuMs) => sum + cpuMs, 0) / 1000)} of the 300 free minutes of processor time in 30 days.`,
);

const { status } = spawnSync("npx", ["vitest", "run", "--config", "vitest.sandbox.config.ts", "problems.live"], {
  stdio: "inherit",
  env: { ...process.env, [chosenProblems]: slugs.join(",") },
});
process.exitCode = status ?? 1;
