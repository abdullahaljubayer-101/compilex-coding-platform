import { spawnSync } from "node:child_process";
import type { Language } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { demoSubmissions } from "../../content/demo-history.ts";
import { problems } from "../../content/problems/index.ts";
import type { Problem } from "../../content/problems/problem.ts";
import { createDockerCodeRunner, judgeImage } from "../../src/adapters/runner/docker.ts";
import { limitsFor } from "../../src/policies/run-limits.ts";
import type { CodeRunner } from "../../src/ports/code-runner.ts";
import { giveVerdict, jobFor, languagesOf, type Answer } from "../../src/services/judge/judge.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { answersFor } from "./problems/index.ts";

const hasImage = spawnSync("docker", ["image", "inspect", judgeImage()], { stdio: "ignore" }).status === 0;
const runner = hasImage ? createDockerCodeRunner({ NODE_ENV: "test" }) : (null as unknown as CodeRunner);

/** A right answer may use this part of its time limit here. So a slower machine is no danger for it. */
const fairShare = 0.4;

/** Prints the outputs of the examples, and one of them for every other input. Queries need one by hand. */
function answerThatKnowsTheExamples({ kind, examples }: Problem): Answer {
  const known = JSON.stringify(Object.fromEntries(examples.map(({ input, expected }) => [input, expected])));
  const look = `const known = ${known};\nconst answerTo = (input) => known[input] ?? Object.values(known)[0];\n`;
  return {
    language: "javascript",
    code:
      kind.type === "function"
        ? `${look}const ${kind.name} = (...given) => JSON.parse(answerTo(JSON.stringify(given)));`
        : `${look}process.stdout.write(answerTo(require("fs").readFileSync(0, "utf8")));`,
  };
}

describe("the problems", () => {
  it("cover every category, with an address and a title of their own", () => {
    expect(new Set(problems.map(({ category }) => category)).size).toBe(5);
    for (const all of [problems.map(({ slug }) => slug), problems.map(({ title }) => title)]) expect(new Set(all).size).toBe(all.length);
    expect(Object.keys(answersFor).toSorted()).toEqual(problems.map(({ slug }) => slug).toSorted());
  });

  it.each(problems)("$slug has everything that a learner needs", (problem) => {
    const { slug, category, tags, examples, hints, statement, given, wanted, limits, summary, title, starters } = problem;
    expect(slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
    // Something to go on with afterwards.
    const isRelated = (other: Problem) => other.category === category || other.tags.some((tag) => tags.includes(tag));
    expect(problems.some((other) => other !== problem && isRelated(other))).toBe(true);
    expect(examples.length).toBeGreaterThanOrEqual(2);
    expect(hints.length).toBeGreaterThanOrEqual(4);
    expect(Object.keys(starters)).toEqual(languagesOf(problem));
    for (const { tables } of examples) expect(tables !== undefined).toBe(problem.kind.type === "sql");

    const texts = [title, summary, ...statement, ...given, ...wanted, ...limits, ...hints, ...examples.map(({ explanation }) => explanation)];
    for (const text of texts) {
      expect(text).not.toMatch(/[\u2013\u2014]|\s{2}|TODO/);
      // Every backtick has a partner, or the page would show it.
      expect(text.split("`").length % 2).toBe(1);
    }
  });

  it.each(problems)("$slug has secret tests that follow only from the secret, and fit into the limits", (problem) => {
    const prepared = prepareProblem(problem, "only for tests");
    expect(prepareProblem(problem, "only for tests")).toEqual(prepared);
    const other = prepareProblem(problem, "another secret");
    expect(other.version).not.toBe(prepared.version);

    const hidden = prepared.tests.filter(({ isHidden }) => isHidden);
    expect(hidden.length).toBeGreaterThanOrEqual(6);
    expect(new Set(prepared.tests.map(({ input }) => input)).size).toBe(prepared.tests.length);
    expect(hidden.reduce((size, { input }) => size + input.length, 0)).toBeLessThan(3_500_000);
    // Everything must fit into the 64 KB that a program may print, also with other spaces.
    for (const { expected } of prepared.tests) expect(expected.length).toBeLessThan(45_000);
  });
});

describe.skipIf(!hasImage).each(problems)("the judge and the problem $slug", (problem) => {
  const prepared = prepareProblem(problem, "only for tests");
  const { right, wrong, slow = [] } = answersFor[problem.slug]!;
  const judge = async (answer: Answer, timesTheLimit = 1) => {
    const { limits, ...job } = jobFor(prepared, answer, prepared.tests);
    const report = await runner.run({ ...job, limits: { ...limits, cpuMs: limits.cpuMs * timesTheLimit } });
    return giveVerdict(prepared, prepared.tests, report);
  };
  const named = <A extends Answer>(answers: A[]) => answers.map((answer) => [answer.language, answer] as const);

  it("have a right answer for every language, and a slow one where the problem asks for a fast one", () => {
    expect([...new Set(right.map(({ language }) => language))]).toEqual(languagesOf(problem));
    const asksForSpeed = problem.limits.some((limit) => /too slow|has \d+ seconds/.test(limit));
    expect([...new Set(slow.map(({ language }) => language))].toSorted()).toEqual(asksForSpeed ? languagesOf(problem).toSorted() : []);
  });

  it.concurrent.each(named(right))("accept a right answer in %s, with time to spare", async (_language, answer) => {
    const result = await judge(answer);
    expect(result).toMatchObject({ verdict: "accepted", passed: prepared.tests.length, compileMessage: null });
    const { cpuMs } = limitsFor(jobFor(prepared, answer, []).program);
    expect(result.cpuMs).toBeLessThan(cpuMs * fairShare);
  });

  it.concurrent.each(wrong)("refuse an answer that $mistake ($language)", async (answer) => {
    const result = await judge(answer);
    expect([result.verdict, result.compileMessage]).toEqual(["wrong_answer", null]);
  });

  it.concurrent.each(named(slow))("stop a slow answer in %s, only at a hidden test", async (language, answer) => {
    // In these two, a slow way is only a little too slow on a fast computer. So it must also fail with four times the limit.
    // The other tests that run at the same time make it slower, so measure a new problem alone: `npm run judge:speed`.
    const result = await judge(answer, language === "c" || language === "cpp" ? 4 : 1);
    expect(result.verdict).toBe("time_limit");
    expect(result.tests.find(({ status }) => status === "time_limit")?.isHidden).toBe(true);
    // It is not wrong, only slow.
    expect(result.tests.map(({ status }) => status)).not.toContain("wrong_answer");
  });

  it.concurrent.each(Object.entries(problem.starters) as [Language | "sql", string][])("can run the code to begin with in %s, and refuse it", async (language, code) => {
    expect((await judge({ language, code })).verdict).toBe("wrong_answer");
  });

  it.skipIf(problem.kind.type === "sql")("refuse an answer that only knows the examples", async () => {
    const { verdict, tests } = await judge(answerThatKnowsTheExamples(problem));
    expect(verdict).toBe("wrong_answer");
    expect(tests.filter(({ isHidden }) => !isHidden).every(({ status }) => status === "accepted")).toBe(true);
  });

  it.runIf(problem.kind.type === "sql")("have a query that only knows the examples", () => {
    expect(wrong.some(({ mistake }) => mistake === "knows only the examples")).toBe(true);
  });
});

describe.skipIf(!hasImage)("the example history of a demo visit", () => {
  it.concurrent.each(demoSubmissions)("tells the truth about the answer to $slug that is $verdict", async ({ slug, language, code, verdict }) => {
    const prepared = prepareProblem(problems.find((problem) => problem.slug === slug)!, "only for tests");
    const report = await runner.run(jobFor(prepared, { language, code }, prepared.tests));
    expect(giveVerdict(prepared, prepared.tests, report).verdict).toBe(verdict);
  });
});
