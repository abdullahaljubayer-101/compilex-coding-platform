import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import {
  draftListSchema,
  problemListSchema,
  problemSchema,
  submissionListSchema,
  submissionResultSchema,
  submissionSchema,
  type ProblemDetails,
  type ProblemSummary,
  type SubmissionResult,
} from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { demoDraft, demoSubmissions } from "../../content/demo-history.ts";
import { problems } from "../../content/problems/index.ts";
import { limits } from "../../src/policies/limits.ts";
import type { RunJob } from "../../src/ports/code-runner.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { describeSamplePeople } from "../../src/services/people/samples.ts";
import { startSite, type Browser } from "../helpers/start-site.ts";
import { reportOf } from "../helpers/test-code-runner.ts";

const prepared = new Map(problems.map((problem) => [problem.slug, prepareProblem(problem, "only for tests")]));
const testsOf = (slug: string) => prepared.get(slug)!.tests;
const hiddenOf = (slug: string) => testsOf(slug).filter(({ isHidden }) => isHidden);

/** Code with the word "right" gets every answer right, and all other code prints nothing. */
function rightCode({ program, inputs }: RunJob) {
  // A single input like "[[]]" belongs to several problems, but all of them together only to one.
  const { tests } = [...prepared.values()].find((problem) => inputs.every((input, index) => problem.tests[index]?.input === input))!;
  return reportOf(tests.slice(0, inputs.length).map(({ expected }) => ({ output: program.code.includes("right") ? expected : "" })));
}

const solution = (code = "right", language = "python") => ({ language, code });

async function start() {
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

const languageOf = (slug: string) => {
  const { kind } = problems.find((problem) => problem.slug === slug)!;
  return kind.type === "program" ? "python" : kind.type === "sql" ? "sql" : "javascript";
};
const listOf = async (browser: Browser) => problemListSchema.parse((await browser.get("/problems")).body);
const problemOf = async (browser: Browser, slug: string) => problemSchema.parse((await browser.get(`/problems/${slug}`)).body);
const stateOf = async (browser: Browser, slug: string) => (await listOf(browser)).problems.find((problem) => problem.slug === slug)?.state;
const triesOf = async (browser: Browser, slug: string) =>
  submissionListSchema.parse((await browser.get(`/problems/${slug}/submissions`)).body).submissions;

const lastEvent = (body: unknown) => (body as { event: string; result?: unknown }[]).at(-1)!;

async function submit(browser: Browser, slug: string, answer = solution()): Promise<SubmissionResult> {
  const { body } = await browser.post(`/problems/${slug}/submissions`, answer);
  return submissionResultSchema.parse(lastEvent(body).result);
}

/** One that is not the challenge of the week, so only the points for solving it count. */
const ordinary = async (browser: Browser) => {
  const { problems: all, weekly } = await listOf(browser);
  return all.find(({ slug, difficulty }) => slug !== weekly.slug && difficulty === "medium" && languageOf(slug) === "python")!.slug;
};

describe("the list of problems", () => {
  it("is full for everyone from the start, with numbers that come from sample people", async () => {
    const { site, signedIn, demo } = await start();
    const [stranger, real, visitor] = [site.openBrowser(), await signedIn(), await demo()];

    const seen = await listOf(stranger);
    expect(seen.problems.map(({ slug }) => slug)).toEqual(problems.map(({ slug }) => slug));
    for (const { solvedBy } of seen.problems) expect(solvedBy).toBeGreaterThan(0);
    expect(seen.weekly.solvedBy).toBeGreaterThan(0);
    expect(seen.progress).toBeNull();
    expect(seen.problems.every(({ state, isBookmarked }) => state === null && !isBookmarked)).toBe(true);

    expect(await listOf(real)).toEqual({ ...seen, progress: { solved: 0, xp: 0 } });
    expect((await listOf(visitor)).progress).toEqual({ solved: 3, xp: 150 });
  });

  it("recommends unsolved problems from the areas with the fewest solved ones, the easy ones first", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    const bySlug = (list: ProblemSummary[]) => new Map(list.map((problem) => [problem.slug, problem]));

    const before = await listOf(browser);
    expect(before.recommended.map((slug) => bySlug(before.problems).get(slug)!.difficulty)).toEqual(Array(4).fill("easy"));
    expect(before.recommended).toContain("two-sum");

    await submit(browser, "two-sum");
    const { recommended, problems: after } = await listOf(browser);
    expect(recommended).not.toContain("two-sum");
    // Three Sum is from the same area, so it has to wait.
    expect(recommended.map((slug) => bySlug(after).get(slug)!.category)).not.toContain("algorithms");
  });
});

describe("a problem", () => {
  it.each(problems)("$slug can be read by everyone, but nobody sees more of the hidden tests than their number", async ({ slug, examples }) => {
    const { site } = await start();
    const body = (await site.openBrowser().get(`/problems/${slug}`)).body as ProblemDetails;
    expect(problemSchema.parse(body)).toEqual(body);
    expect(body).toMatchObject({ hiddenTests: hiddenOf(slug).length, examples: examples.map(({ input, expected }) => ({ input, expected })) });
    // The test with empty tables is the beginning of every example, so it cannot be told apart.
    const secret = hiddenOf(slug).filter(({ input }) => !examples.some((example) => example.input.startsWith(input)));
    expect(secret.length).toBeGreaterThanOrEqual(5);
    for (const { input } of secret) expect(JSON.stringify(body)).not.toContain(JSON.stringify(input).slice(1, -1));

    expect(body.lastSolvers.length).toBeGreaterThan(0);
    expect(body.lastSolvers.every(({ isSample }) => isSample)).toBe(true);
    expect(body.related.length).toBeGreaterThan(0);
  });

  it("that does not exist is not found, whatever somebody wants to do with it", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    for (const [method, path, body] of [
      ["GET", "/problems/unknown"],
      ["POST", "/problems/unknown/run", solution()],
      ["POST", "/problems/unknown/submissions", solution()],
      ["GET", "/problems/unknown/submissions"],
      ["GET", "/problems/unknown/drafts"],
      ["PUT", "/problems/unknown/drafts/python", { code: "x" }],
      ["PUT", "/bookmarks/problem/unknown"],
      ["DELETE", "/bookmarks/problem/unknown"],
      ["GET", `/submissions/${randomUUID()}`],
      ["GET", "/submissions/not-an-id"],
    ] as const) {
      expect([path, (await browser.send(method, path, body)).status]).toEqual([path, 404]);
    }
  });
});

describe("handing in an answer", () => {
  it("runs only the examples with Run, and keeps nothing", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    const { body } = await browser.post("/problems/two-sum/run", solution());
    expect(lastEvent(body)).toMatchObject({ event: "done", result: { verdict: "accepted", total: 3 } });
    expect(judge.jobs[0]!.inputs).toEqual(problems[0]!.examples.map(({ input }) => input));
    expect(await triesOf(browser, "two-sum")).toEqual([]);
    expect(await stateOf(browser, "two-sum")).toBeNull();
  });

  it("runs all tests with Submit, keeps every try and marks the problem as solved", async () => {
    const { site, judge, signedIn } = await start();
    const browser = await signedIn();
    const slug = await ordinary(browser);
    const { solvedBy } = await problemOf(browser, slug);

    expect(await submit(browser, slug, solution("wrong", "javascript"))).toMatchObject({ verdict: "wrong_answer", passed: 0, xp: 0, bonusXp: 0 });
    expect(judge.jobs[0]!.inputs).toEqual(testsOf(slug).map(({ input }) => input));
    expect(await stateOf(browser, slug)).toBe("tried");
    expect((await problemOf(browser, slug)).solvedBy).toBe(solvedBy);

    site.passTime(5);
    const result = await submit(browser, slug, solution("right", "javascript"));
    expect(result).toMatchObject({ verdict: "accepted", passed: testsOf(slug).length, xp: 100, bonusXp: 0 });
    expect(await listOf(browser)).toMatchObject({ progress: { solved: 1, xp: 100 } });
    const after = await problemOf(browser, slug);
    expect(after).toMatchObject({ state: "solved", solvedBy: solvedBy + 1 });
    expect(after.lastSolvers[0]).toMatchObject({ username: browser.user.username, isSample: false });

    const tries = await triesOf(browser, slug);
    expect(tries.map(({ verdict }) => verdict)).toEqual(["accepted", "wrong_answer"]);
    const { body } = await browser.get(`/submissions/${tries[0]!.id}`);
    const { submissionId, xp, bonusXp, ...judged } = result;
    expect(submissionSchema.parse(body)).toEqual({ ...tries[0], code: "right", result: judged });
    expect([submissionId, xp, bonusXp, tries[0]!.isSample]).toEqual([tries[0]!.id, 100, 0, false]);
  });

  it("brings the points once, for the same code, for other code and in another language", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    const slug = "two-sum";
    const first = await submit(browser, slug);
    expect(first.xp).toBe(50);
    for (const answer of [solution(), solution("also right"), solution("right", "java")]) {
      expect(await submit(browser, slug, answer)).toMatchObject({ verdict: "accepted", xp: 0, bonusXp: 0 });
    }
    expect(await triesOf(browser, slug)).toHaveLength(3);
    // A wrong answer later takes nothing away.
    await submit(browser, slug, solution("wrong"));
    expect(await listOf(browser)).toMatchObject({ progress: { solved: 1, xp: 50 + first.bonusXp } });
    expect(await stateOf(browser, slug)).toBe("solved");
  });

  it("brings the points once when many right answers arrive at the same moment", async () => {
    const { site, signedIn } = await start();
    const first = await signedIn();
    // Another tab, or another device of the same person.
    const second = site.openBrowser();
    await site.enterAs(second, first.user);
    const { weekly } = await listOf(first);
    const { solvedBy } = await problemOf(first, weekly.slug);
    // Others had the same ideas before, so the results are saved and no answer has to wait for a machine.
    const [one, two] = ["right one", "right two"].map((code) => solution(code, languageOf(weekly.slug)));
    for (const answer of [one, two]) await submit(await signedIn(), weekly.slug, answer);

    const results = await Promise.all(
      Array.from({ length: 8 }, (_, index) => submit(index % 2 ? first : second, weekly.slug, index % 3 ? one : two)),
    );
    expect(results.every(({ verdict }) => verdict === "accepted")).toBe(true);
    expect(results.map(({ xp }) => xp).filter(Boolean)).toEqual([weekly.xp]);
    expect(results.map(({ bonusXp }) => bonusXp).filter(Boolean)).toEqual([weekly.bonusXp]);
    expect(await listOf(first)).toMatchObject({ progress: { solved: 1, xp: weekly.xp + weekly.bonusXp } });
    expect((await problemOf(first, weekly.slug)).solvedBy).toBe(solvedBy + 3);
    expect(await triesOf(first, weekly.slug)).toHaveLength(2);
  });

  it("never puts anything of a hidden test into an answer or into what is kept", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(({ inputs }) => reportOf(inputs.map((input) => ({ output: `secret ${input}`, errors: `secret ${input}` }))));
    const slug = "parse-a-query-string";
    const { body } = await browser.post(`/problems/${slug}/submissions`, solution("print", "javascript"));
    const [entry] = await triesOf(browser, slug);
    const kept = (await browser.get(`/submissions/${entry!.id}`)).body;
    for (const text of [JSON.stringify(body), JSON.stringify(kept)]) {
      expect(text.split("secret")).toHaveLength(problems.find((problem) => problem.slug === slug)!.examples.length * 2 + 1);
      for (const { input } of hiddenOf(slug)) expect(text).not.toContain(JSON.stringify(input).slice(1, -1));
    }
  });

  it("is kept when the visitor leaves the page while the code still runs", async () => {
    const { site, judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(async (job) => {
      await wait(100);
      return rightCode(job);
    });
    const runner = { user: browser.user, ip: "10.0.0.1" };
    const scope = { reads: ["sample", "live"], writes: "live" };
    const events = site.services.solutions.submit(scope, runner, "two-sum", { language: "python", code: "right" })[Symbol.asyncIterator]();
    await events.next();
    void events.next();
    await events.return?.();
    await expect.poll(() => stateOf(browser, "two-sum")).toBe("solved");
  });

  it.each([
    ["no code", solution(" \n"), "code"],
    ["too much code", solution("ä".repeat(8 * 1024 + 1)), "code"],
    ["half of a character pair", solution("right \ud800"), "code"],
    ["a character that the database cannot keep", solution("right \0"), "code"],
    ["an unknown language", solution("right", "bash"), "language"],
    ["a language that the problem does not offer", solution("right", "sql"), "language"],
  ])("is refused with %s, before a machine starts", async (_what, answer, field) => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    for (const path of ["run", "submissions"]) {
      const { status, body } = await browser.post(`/problems/two-sum/${path}`, answer);
      expect([status, Object.keys(body.error.fields)]).toEqual([400, [field]]);
    }
    expect(judge.jobs).toEqual([]);
    expect(await triesOf(browser, "two-sum")).toEqual([]);
  });

  it("needs an account or the demo, and is not for employers", async () => {
    const { site, judge, signedIn, demo } = await start();
    const expectRefused = async (browser: Browser, status: number) => {
      for (const path of ["run", "submissions"]) expect((await browser.post(`/problems/two-sum/${path}`, solution())).status).toBe(status);
    };
    await expectRefused(site.openBrowser(), 401);
    await expectRefused(await signedIn({ role: "employer" }), 403);
    await expectRefused(await demo("employer"), 403);
    expect(judge.jobs).toEqual([]);
  });

  it("brings no points to an admin, also not for the challenge of the week", async () => {
    const { signedIn, demo } = await start();
    for (const admin of [await signedIn({ role: "admin" }), await demo("admin")]) {
      const { weekly } = await listOf(admin);
      const answer = solution("right", languageOf(weekly.slug));
      expect(await submit(admin, weekly.slug, answer)).toMatchObject({ verdict: "accepted", xp: 0, bonusXp: 0 });
      expect((await listOf(admin)).progress).toEqual({ solved: 1, xp: 0 });
    }
  });
});

describe("the challenge of the week", () => {
  it("ends on Sunday at midnight in Dhaka, and then another problem gets its turn", async () => {
    const { site } = await start();
    const browser = site.openBrowser();
    // The clock of the tests starts on Sunday the 10th at noon in Dhaka.
    const first = (await listOf(browser)).weekly;
    expect(first).toMatchObject({ bonusXp: 50, endsAt: "2027-01-10T18:00:00.000Z", hasBonus: false });
    site.passTime(12 * 60 - 1);
    expect((await listOf(browser)).weekly.slug).toBe(first.slug);
    expect((await problemOf(browser, first.slug)).weekly).toEqual({ bonusXp: 50, endsAt: first.endsAt, hasBonus: false });

    site.passTime(1);
    const second = (await listOf(browser)).weekly;
    expect(second).toMatchObject({ endsAt: "2027-01-17T18:00:00.000Z" });
    expect(second.slug).not.toBe(first.slug);
    expect((await problemOf(browser, first.slug)).weekly).toBeNull();

    const seen = [first.slug, second.slug];
    for (let week = 2; week < problems.length; week++) {
      site.passTime(7 * 24 * 60);
      seen.push((await listOf(browser)).weekly.slug);
    }
    expect(new Set(seen).size).toBe(problems.length);
  });

  it("gives the bonus once, also to people who solved the problem in an earlier week", async () => {
    const { site, signedIn } = await start();
    const user = (await signedIn()).user;
    const openAgain = async () => {
      const browser = site.openBrowser();
      await site.enterAs(browser, user);
      return browser;
    };
    const later = "three-sum";
    let browser = await openAgain();
    if ((await listOf(browser)).weekly.slug === later) site.passTime(7 * 24 * 60);
    browser = await openAgain();
    expect(await submit(browser, later, solution())).toMatchObject({ xp: 100, bonusXp: 0 });

    for (;;) {
      browser = await openAgain();
      if ((await listOf(browser)).weekly.slug === later) break;
      site.passTime(7 * 24 * 60);
    }
    expect((await problemOf(browser, later)).weekly?.hasBonus).toBe(false);
    expect(await submit(browser, later, solution("right again"))).toMatchObject({ xp: 0, bonusXp: 50 });
    expect(await submit(browser, later, solution("right once more"))).toMatchObject({ xp: 0, bonusXp: 0 });
    expect((await listOf(browser)).weekly.hasBonus).toBe(true);
    expect((await listOf(browser)).progress).toEqual({ solved: 1, xp: 150 });
  });

  it("counts the moment of handing in, not the moment of the result", async () => {
    const { site, judge, signedIn } = await start();
    const browser = await signedIn();
    const { slug } = (await listOf(browser)).weekly;
    site.passTime(12 * 60 - 1);
    judge.answerWith((job) => {
      site.passTime(2);
      return rightCode(job);
    });
    expect(await submit(browser, slug, solution("right", languageOf(slug)))).toMatchObject({ bonusXp: 50 });
    expect((await listOf(browser)).weekly.slug).not.toBe(slug);
  });
});

describe("drafts and bookmarks", () => {
  it("are kept for each language, come back on another device and can be removed", async () => {
    const { site, signedIn } = await start();
    const browser = await signedIn();
    expect((await browser.send("PUT", "/problems/two-sum/drafts/python", { code: "one" })).status).toBe(204);
    site.passTime(1);
    await browser.send("PUT", "/problems/two-sum/drafts/java", { code: "" });
    await browser.send("PUT", "/problems/two-sum/drafts/python", { code: "two\n" });

    const phone = site.openBrowser();
    await site.enterAs(phone, browser.user);
    const read = async () => draftListSchema.parse((await phone.get("/problems/two-sum/drafts")).body).drafts.map(({ language, code }) => [language, code]);
    expect(await read()).toEqual(expect.arrayContaining([["python", "two\n"], ["java", ""]]));
    expect((await phone.delete("/problems/two-sum/drafts/java")).status).toBe(204);
    expect(await read()).toEqual([["python", "two\n"]]);
    expect((await phone.get("/problems/three-sum/drafts")).body).toEqual({ drafts: [] });
  });

  it("mark a problem and unmark it again, as often as somebody clicks", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    const marked = async () => (await listOf(browser)).problems.filter(({ isBookmarked }) => isBookmarked).map(({ slug }) => slug);
    for (const method of ["PUT", "PUT"]) expect((await browser.send(method, "/bookmarks/problem/three-sum")).status).toBe(204);
    expect(await marked()).toEqual(["three-sum"]);
    expect((await problemOf(browser, "three-sum")).isBookmarked).toBe(true);
    for (const method of ["DELETE", "DELETE"]) expect((await browser.send(method, "/bookmarks/problem/three-sum")).status).toBe(204);
    expect(await marked()).toEqual([]);
  });

  it("refuse what does not fit, and too many at once", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    const save = (language: string, code: string) => browser.send("PUT", `/problems/two-sum/drafts/${language}`, { code });
    expect((await save("sql", "x")).status).toBe(400);
    expect((await save("bash", "x")).status).toBe(400);
    expect((await save("python", "x".repeat(16 * 1024 + 1))).body.error.fields.code).toContain("16 KB");
    expect((await save("python", "\0")).status).toBe(400);
    expect((await save("python", "\ud800")).status).toBe(400);
    expect((await save("python", "x".repeat(16 * 1024))).status).toBe(204);

    for (let count = 1; count < limits.savesPerUser.max; count++) await save("python", "x");
    expect((await save("python", "x")).status).toBe(429);
    expect((await browser.send("PUT", "/bookmarks/problem/two-sum")).status).toBe(429);
  });
});

describe("nobody", () => {
  it("reads or changes the answers, drafts and bookmarks of somebody else", async () => {
    const { site, signedIn, demo } = await start();
    const owner = await signedIn();
    const { submissionId } = await submit(owner, "two-sum", solution("right and private"));
    await owner.send("PUT", "/problems/two-sum/drafts/python", { code: "private draft" });
    await owner.send("PUT", "/bookmarks/problem/three-sum");

    const others = [await signedIn(), await signedIn({ role: "employer" }), await signedIn({ role: "admin" }), await demo(), await demo("admin")];
    for (const other of others) {
      expect((await other.get(`/submissions/${submissionId}`)).status).toBe(404);
      await other.delete("/problems/two-sum/drafts/python");
      await other.delete("/bookmarks/problem/three-sum");
      const seen = await Promise.all(
        ["/problems", "/problems/two-sum", "/problems/two-sum/submissions", "/problems/two-sum/drafts"].map((path) => other.get(path)),
      );
      expect(JSON.stringify(seen.map(({ body }) => body))).not.toContain("private");
    }
    for (const path of [`/submissions/${submissionId}`, "/problems/two-sum/submissions", "/problems/two-sum/drafts"]) {
      expect((await site.openBrowser().get(path)).status).toBe(401);
    }
    expect((await owner.get("/problems/two-sum/drafts")).body.drafts).toMatchObject([{ code: "private draft" }]);
    expect((await problemOf(owner, "three-sum")).isBookmarked).toBe(true);
  });

  it("in the demo sees a real person or another visitor, not even in a count", async () => {
    const { site, signedIn, demo } = await start();
    const [visitor, otherVisitor, stranger] = [await demo(), await demo(), site.openBrowser()];
    const slug = "three-sum";
    const before = await Promise.all([visitor, stranger].map(async (browser) => [await problemOf(browser, slug), await listOf(browser)]));

    await submit(await signedIn(), slug);
    await submit(otherVisitor, slug);
    expect(await Promise.all([visitor, stranger].map(async (browser) => [await problemOf(browser, slug), await listOf(browser)]))).toEqual(before);

    const real = await signedIn();
    const { solvedBy, lastSolvers } = await problemOf(real, slug);
    expect(solvedBy).toBe((before[0]![0] as { solvedBy: number }).solvedBy + 1);
    expect(lastSolvers.map(({ username }) => username)).not.toContain("demo-learner");
  });
});

describe("the practice pages in the demo", () => {
  it("start with a small history, a draft and bookmarks, all marked as an example", async () => {
    const { demo } = await start();
    const browser = await demo();
    const tries = await triesOf(browser, "two-sum");
    expect(tries.map(({ verdict, isSample }) => [verdict, isSample])).toEqual([["accepted", true], ["wrong_answer", true]]);
    expect(tries[0]!.total).toBe(testsOf("two-sum").length);
    const { body } = await browser.get(`/submissions/${tries[0]!.id}`);
    expect(submissionSchema.parse(body)).toMatchObject({ code: demoSubmissions[1]!.code, result: null });

    expect((await browser.get(`/problems/${demoDraft.slug}/drafts`)).body.drafts).toMatchObject([{ language: "python", code: demoDraft.code }]);
    expect((await listOf(browser)).problems.filter(({ isBookmarked }) => isBookmarked)).toHaveLength(2);

    await browser.post("/demo/switch", { role: "admin" });
    expect((await listOf(browser)).progress).toEqual({ solved: 0, xp: 0 });
  });

  it("work like for a real account, and everything is gone after the visit", async () => {
    const { site, demo } = await start();
    const browser = await demo();
    const { xp, bonusXp } = await submit(browser, "three-sum");
    expect(xp).toBe(100);
    expect((await listOf(browser)).progress).toEqual({ solved: 4, xp: 250 + bonusXp });
    expect((await triesOf(browser, "three-sum"))[0]).toMatchObject({ isSample: false });

    site.passTime(25 * 60);
    await site.services.nightly.run();
    expect((await browser.get("/problems/three-sum/submissions")).status).toBe(401);
    await browser.post("/demo/enter", { role: "learner" });
    expect((await listOf(browser)).progress).toEqual({ solved: 3, xp: 150 });
  });
});

describe("the sample world", () => {
  it("holds learners from nothing to a lot, and moves on every night without touching real rows", async () => {
    const { site, signedIn } = await start();
    const browser = await signedIn();
    await submit(browser, "two-sum");
    const { xp } = site.database.repositories;
    const totals = async () => {
      const people = describeSamplePeople(site.now()).filter(({ role }) => role === "learner");
      return Promise.all(people.map(({ id }) => xp.total(id)));
    };
    const before = await totals();
    const sorted = before.toSorted((a, b) => a - b);
    expect(sorted[0]).toBe(0);
    expect(sorted.filter((total) => total > 0 && total <= 100).length).toBeGreaterThanOrEqual(4);
    expect(sorted.at(-1)).toBeGreaterThan(700);
    expect(new Set(sorted).size).toBeGreaterThan(8);

    const newest = async () => new Date((await problemOf(browser, "sql-optimization")).lastSolvers[0]!.solvedAt).getTime();
    const [age, own] = [site.now().getTime() - (await newest()), await triesOf(browser, "two-sum")];
    site.passTime(3 * 24 * 60);
    await site.services.nightly.run();
    expect(await triesOf(browser, "two-sum")).toEqual(own);
    expect((await listOf(browser)).progress?.solved).toBe(1);
    // Everything is three days newer. Only the challenge of a week stays at its date.
    expect(site.now().getTime() - (await newest())).toBeLessThanOrEqual(age + 3 * 24 * 60 * 60_000);
    const after = await totals();
    expect(after.reduce((sum, total) => sum + total, 0)).toBeGreaterThanOrEqual(before.reduce((sum, total) => sum + total, 0));
  });

  it("never claims that somebody solved a problem in the future or before joining", async () => {
    const { site } = await start();
    const joined = new Map(describeSamplePeople(site.now()).map(({ username, createdAt }) => [username, createdAt]));
    for (const { slug } of problems) {
      const solvers = await site.database.repositories.submissions.lastSolvers({ reads: ["sample"], writes: null }, slug, 100);
      for (const { username, solvedAt } of solvers) {
        expect(solvedAt.getTime()).toBeLessThanOrEqual(site.now().getTime());
        expect(solvedAt.getTime()).toBeGreaterThanOrEqual(joined.get(username)!.getTime());
      }
    }
  });
});
