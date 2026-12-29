import { problemListSchema, submissionResultSchema, type Standing, type SubmissionResult } from "@compilex/shared";
import { problems } from "../../content/problems/index.ts";
import type { RunJob } from "../../src/ports/code-runner.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { startSite, type Browser } from "./start-site.ts";
import { reportOf } from "./test-code-runner.ts";

export const prepared = new Map(problems.map((problem) => [problem.slug, prepareProblem(problem, "only for tests")]));

/** Code with the word "right" gets every answer right, and all other code prints nothing. */
export function rightCode({ program, inputs }: RunJob) {
  // A single input like "[[]]" belongs to several problems, but all of them together only to one.
  const { tests } = [...prepared.values()].find((problem) => inputs.every((input, index) => problem.tests[index]?.input === input))!;
  return reportOf(tests.slice(0, inputs.length).map(({ expected }) => ({ output: program.code.includes("right") ? expected : "" })));
}

export const solution = (code = "right", language = "python") => ({ language, code });

export const languageOf = (slug: string) => {
  const { kind } = problems.find((problem) => problem.slug === slug)!;
  return kind.type === "program" ? "python" : kind.type === "sql" ? "sql" : "javascript";
};

/** The site with the sample world, a judge that knows the right answers, and quick ways to be somebody. */
export async function startPracticeSite() {
  const site = await startSite();
  await site.services.sampleWorld.save();
  site.judge.answerWith(rightCode);
  return {
    site,
    judge: site.judge,
    signedIn: async (changes: Parameters<typeof site.addUser>[0] = {}) => {
      const browser = site.openBrowser();
      const user = await site.addUser(changes);
      await site.enterAs(browser, user);
      return Object.assign(browser, { user });
    },
    demo: async (role = "learner") => {
      const browser = site.openBrowser();
      await browser.post("/demo/enter", { role });
      return browser;
    },
  };
}

export const listOf = async (browser: Browser) => problemListSchema.parse((await browser.get("/problems")).body);

/** The own points, place and streak. */
export const standingOf = async (browser: Browser): Promise<Standing> => (await listOf(browser)).progress!.standing!;

export const lastEvent = (body: unknown) => (body as { event: string; result?: unknown }[]).at(-1)!;

export async function submit(browser: Browser, slug: string, answer = solution("right", languageOf(slug))): Promise<SubmissionResult> {
  const { body } = await browser.post(`/problems/${slug}/submissions`, answer);
  return submissionResultSchema.parse(lastEvent(body).result);
}
