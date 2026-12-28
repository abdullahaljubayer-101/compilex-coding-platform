import { afterAll, describe, expect, it } from "vitest";
import { limitsFor } from "../../src/policies/run-limits.ts";
import { giveVerdict, jobFor, type Answer } from "../../src/services/judge/judge.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { answersFor } from "../judge/problems/index.ts";
import { chooseProblems, chosenProblems } from "./chosen.ts";
import { createPacedSandbox } from "./pace.ts";
import { report } from "./report.ts";

/** The time limits must be fair on the real machine: right answers keep this part of them free, slow ones do not pass. */
const mostOfLimit = 0.6;

const { runner, describeUsage } = createPacedSandbox();
const slugs = process.env[chosenProblems]?.split(",") ?? [];
const shares: { answer: string; share: number; cpuMs: number }[] = [];

describe.each(chooseProblems(slugs))("the time limits of $slug", (problem) => {
  const prepared = prepareProblem(problem, "only for tests");
  const { right, slow = [] } = answersFor[problem.slug]!;
  const judge = async (answer: Answer) =>
    giveVerdict(prepared, prepared.tests, await runner.run(jobFor(prepared, answer, prepared.tests)));

  it.concurrent.each(right)("are fair for a right answer in $language", async (answer) => {
    const { verdict, cpuMs } = await judge(answer);
    expect(verdict).toBe("accepted");
    const share = cpuMs! / limitsFor(jobFor(prepared, answer, []).program).cpuMs;
    shares.push({ answer: `${problem.slug} in ${answer.language}`, share, cpuMs: cpuMs! });
    expect(share).toBeLessThan(mostOfLimit);
  });

  it.concurrent.each(slow)("stop a slow answer in $language", async (answer) => {
    expect((await judge(answer)).verdict).toBe("time_limit");
  });
});

afterAll(() => {
  const biggest = shares.toSorted((a, b) => b.share - a.share).slice(0, 8);
  report("The time limits of the problems", [
    ...describeUsage(),
    "The right answers that need the biggest part of their time limit:",
    ...biggest.map(({ answer, share, cpuMs }) => `${Math.round(share * 100)} percent, ${Math.round(cpuMs)} ms: ${answer}`),
  ]);
});
