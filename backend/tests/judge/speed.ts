/**
 * Measures how much room the time limits leave on this computer: which part of the limit a right answer needs, and how
 * many times the limit a slow one would need if nobody stopped it. Use it while writing a problem.
 * Usage: npm run judge:speed --workspace backend -- two-sum three-sum (or nothing for all problems)
 */
import { createDockerCodeRunner } from "../../src/adapters/runner/docker.ts";
import { giveVerdict, jobFor, type Answer } from "../../src/services/judge/judge.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { chooseProblems } from "../live/chosen.ts";
import { answersFor } from "./problems/index.ts";

/** Nobody needs to know more exactly how slow a very slow answer is. */
const mostTimes = 5;

const runner = createDockerCodeRunner({ NODE_ENV: "development" });

for (const problem of chooseProblems(process.argv.slice(2))) {
  const prepared = prepareProblem(problem, "only for tests");
  const { right, slow = [] } = answersFor[problem.slug]!;

  // One after the other, because programs that run side by side make each other slower.
  const measure = async (answer: Answer, times: number) => {
    const job = jobFor(prepared, answer, prepared.tests);
    const limit = job.limits.cpuMs;
    const report = await runner.run({ ...job, limits: { ...job.limits, cpuMs: limit * times, totalCpuMs: limit * times * 1.5 } });
    const { verdict, cpuMs } = giveVerdict(prepared, prepared.tests, report);
    return { verdict, share: (cpuMs ?? 0) / limit };
  };

  const rights = [];
  for (const answer of right) {
    const { verdict, share } = await measure(answer, 1);
    rights.push(`${answer.language} ${verdict === "accepted" ? `${Math.round(share * 100)}%` : verdict}`);
  }
  const slows = [];
  for (const answer of slow) {
    const { verdict, share } = await measure(answer, mostTimes);
    slows.push(`${answer.language} ${verdict === "time_limit" ? `more than ${mostTimes}` : verdict === "accepted" ? share.toFixed(1) : verdict}`);
  }
  console.log(`${problem.slug}\n  right, part of the limit: ${rights.join(", ")}`);
  if (slows.length > 0) console.log(`  slow, times the limit: ${slows.join(", ")}`);
}
