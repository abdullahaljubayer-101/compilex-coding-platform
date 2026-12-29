import { setTimeout as wait } from "node:timers/promises";
import { jobEventSchema, runResultSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { twoSum } from "../../content/problems/two-sum.ts";
import { limits } from "../../src/policies/limits.ts";
import { runBudgets } from "../../src/policies/run-budgets.ts";
import { longestJobCpuMs } from "../../src/policies/run-limits.ts";
import { RunnerUnavailable } from "../../src/ports/code-runner.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { startSite, type Browser } from "../helpers/start-site.ts";
import { reportOf } from "../helpers/test-code-runner.ts";

const hello = { language: "python", code: "print('Hello')", input: "" };
const answer = { language: "python", code: "print(6)" };
const { tests } = prepareProblem(twoSum, "only for tests");

async function start(options: Parameters<typeof startSite>[0] = {}) {
  const site = await startSite(options);
  return {
    site,
    judge: site.judge,
    signedIn: async () => {
      const browser = site.openBrowser();
      await site.enterAs(browser, await site.addUser());
      return browser;
    },
    demo: async (browser = site.openBrowser()) => {
      await browser.post("/demo/enter", { role: "learner" });
      return browser;
    },
  };
}

const runsLeft = async (browser: Browser) => (await browser.get("/compiler/runs-left")).body.runsLeftToday as number;
const lastEvent = (body: { event: string; result?: unknown }[]) => body.at(-1);
const namesOf = (body: { event: string }[]) => body.map(({ event }) => event);

describe("the compiler page", () => {
  it("runs code of a real account and says what happens on the way", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    const { status, headers, body } = await browser.post("/compiler/run", { ...hello, input: "7" });

    expect(status).toBe(200);
    expect(headers.get("Content-Type")).toMatch("application/x-ndjson");
    const events = jobEventSchema(runResultSchema).array().parse(body);
    expect(events).toEqual([
      { event: "running" },
      {
        event: "done",
        isSaved: false,
        runsLeftToday: runBudgets.live.each.runsPerDay - 1,
        result: {
          ...{ outcome: "finished", output: "Hello", errors: "", compileMessage: null },
          ...{ exitCode: 0, signal: null, cpuMs: 12, memoryMb: 8 },
        },
      },
    ]);
    expect(judge.jobs).toMatchObject([{ program: { kind: "program", language: "python", code: hello.code }, inputs: ["7"] }]);
  });

  it("works for demo visitors without an account, in every role", async () => {
    const { demo } = await start();
    const browser = await demo();
    for (const role of ["learner", "employer", "admin"]) {
      await browser.post("/demo/switch", { role });
      expect(lastEvent((await browser.post("/compiler/run", hello)).body)).toMatchObject({ event: "done", result: { output: "Hello" } });
    }
    // Another role is still the same visit.
    expect(await runsLeft(browser)).toBe(runBudgets.demo.each.runsPerDay - 3);
  });

  it("asks everybody else to sign in or to try the demo", async () => {
    const { site, judge } = await start();
    const { status, body } = await site.openBrowser().post("/compiler/run", hello);
    expect([status, body.error.code]).toEqual([401, "sign_in_needed"]);
    expect(judge.jobs).toEqual([]);
  });

  it.each([
    ["compile_error", { ...reportOf([]), compileError: "missing ;" }, { compileMessage: "missing ;", output: "" }],
    ["runtime_error", reportOf([{ outcome: "crashed", errors: "Oh no", exitCode: 1 }]), { errors: "Oh no", exitCode: 1 }],
    ["time_limit", reportOf([{ outcome: "time_limit" }]), {}],
    ["memory_limit", reportOf([{ outcome: "memory_limit" }]), {}],
    ["output_limit", reportOf([{ outcome: "output_limit", output: "too much" }]), { output: "too much" }],
  ])("tells about a %s", async (outcome, report, details) => {
    const { judge, signedIn } = await start();
    judge.answerWith(() => report);
    const { body } = await (await signedIn()).post("/compiler/run", hello);
    expect(lastEvent(body)).toMatchObject({ event: "done", result: { outcome, ...details } });
  });

  it.each([
    ["no code", { ...hello, code: " \n" }, "code"],
    ["too much code", { ...hello, code: "x".repeat(64 * 1024 + 1) }, "code"],
    ["too much input", { ...hello, input: "ä".repeat(8 * 1024 + 1) }, "input"],
    ["another language", { ...hello, language: "bash" }, "language"],
    ["half of a character pair in the code", { ...hello, code: "print('\ud800')" }, "code"],
    ["the other half in the input", { ...hello, input: "a\udfff" }, "input"],
  ])("refuses %s before anything runs", async (_what, body, field) => {
    const { judge, signedIn } = await start();
    const response = await (await signedIn()).post("/compiler/run", body);
    expect([response.status, Object.keys(response.body.error.fields)]).toEqual([400, [field]]);
    expect(judge.jobs).toEqual([]);
  });

  it("accepts the most code and input that is allowed", async () => {
    const { signedIn } = await start();
    const body = { ...hello, code: `"${"\n".repeat(64 * 1024 - 2)}"`, input: '"'.repeat(16 * 1024) };
    expect((await (await signedIn()).post("/compiler/run", body)).status).toBe(200);
  });
});

describe("an answer to a problem", () => {
  it("is accepted only when every test passed", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(() => reportOf(tests.map(({ expected }) => ({ output: expected }))));
    const { body } = await browser.post("/problems/two-sum/submissions", answer);
    expect(lastEvent(body)).toMatchObject({ result: { verdict: "accepted", passed: tests.length } });

    judge.answerWith(() => reportOf(tests.map(({ expected }, index) => ({ output: index === 7 ? "0" : expected }))));
    const { body: almost } = await browser.post("/problems/two-sum/submissions", { ...answer, code: "almost" });
    expect(lastEvent(almost)).toMatchObject({ result: { verdict: "wrong_answer", passed: tests.length - 1 } });
  });

  it.each(["run", "submissions"])("is refused by /%s with broken characters, before a machine starts", async (path) => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    const { status, body } = await browser.post(`/problems/two-sum/${path}`, { ...answer, code: "print(6) # \ud800" });
    expect([status, body.error.fields.code]).toEqual([400, expect.stringContaining("broken character")]);
    expect(judge.jobs).toEqual([]);
    expect(await runsLeft(browser)).toBe(runBudgets.live.each.runsPerDay);

    // Whole pairs, like an emoji, are fine.
    expect((await browser.post(`/problems/two-sum/${path}`, { ...answer, code: "print(6) # \u{1F600}" })).status).toBe(200);
  });

  it("is refused in a language that the problem does not offer", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    for (const [slug, language] of [["class-name-builder", "python"], ["customers-without-orders", "javascript"], ["two-sum", "sql"]]) {
      const { status, body } = await browser.post(`/problems/${slug}/submissions`, { language, code: "x" });
      expect([status, body.error.fields]).toEqual([400, { language: "This problem does not offer this language." }]);
    }
    expect(judge.jobs).toEqual([]);
  });
});

describe("a saved result", () => {
  it("answers the same code again without a machine and without using anything up", async () => {
    const { judge, signedIn } = await start();
    const [first, second] = [await signedIn(), await signedIn()];
    const { body: before } = await first.post("/problems/two-sum/submissions", answer);
    const { body: after } = await second.post("/problems/two-sum/submissions", answer);

    // Each person gets an entry of their own, with the same result.
    const result = { ...(lastEvent(before)?.result as object), submissionId: expect.any(String) };
    expect(after).toEqual([{ event: "done", result, isSaved: true, runsLeftToday: runBudgets.live.each.runsPerDay }]);
    expect(judge.jobs).toHaveLength(1);
  });

  it("is not used for other code, other tests, another language, the demo or after a time limit", async () => {
    const { judge, signedIn, demo } = await start();
    const browser = await signedIn();
    await browser.post("/problems/two-sum/submissions", answer);
    await browser.post("/problems/two-sum/run", answer);
    await browser.post("/problems/two-sum/submissions", { ...answer, code: `${answer.code} ` });
    await browser.post("/problems/two-sum/submissions", { ...answer, language: "javascript" });
    await (await demo()).post("/problems/two-sum/submissions", answer);
    expect(judge.jobs).toHaveLength(5);

    judge.answerWith(() => reportOf([{ outcome: "time_limit" }]));
    const slow = { ...answer, code: "slow" };
    await browser.post("/problems/two-sum/submissions", slow);
    await browser.post("/problems/two-sum/submissions", slow);
    expect(judge.jobs).toHaveLength(7);
  });

  it("does not come without an end either", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    const statuses: number[] = [];
    for (let count = 0; count <= limits.runsPerUser.max; count++) {
      statuses.push((await browser.post("/problems/two-sum/submissions", answer)).status);
    }
    expect(statuses.filter((status) => status === 200)).toHaveLength(limits.runsPerUser.max);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe("the limits", () => {
  it("stop one demo visit, and others go on", async () => {
    const { site, judge, demo } = await start();
    const browser = await demo();
    for (let count = 0; count < runBudgets.demo.each.runsPerDay; count++) {
      expect(lastEvent((await browser.post("/compiler/run", hello)).body)).toMatchObject({ event: "done" });
    }
    const jobs = judge.jobs.length;
    const { status, body, headers } = await browser.post("/compiler/run", hello);
    expect([status, body.error.code]).toEqual([429, "too_many_requests"]);
    expect(body.error.message).toBe("This demo visit has used up its free computing time. Please try again in 12 hours.");
    expect(Number(headers.get("Retry-After"))).toBe(12 * 3600);
    expect(judge.jobs).toHaveLength(jobs);
    expect(await runsLeft(browser)).toBe(0);

    expect((await (await demo(site.openBrowser())).post("/compiler/run", hello)).status).toBe(200);
  });

  it("show 0 runs left when the time is used up, although there were only a few runs", async () => {
    const { judge, demo } = await start();
    const browser = await demo();
    // Each run takes 22 seconds, so 100 seconds are over after 5 of the 20 runs.
    judge.answerWith(() => reportOf([{ outcome: "time_limit" }], 22_000));
    const seen: number[] = [await runsLeft(browser)];
    while (seen.length < 10 && seen.at(-1)! > 0) {
      const { body } = await browser.post("/compiler/run", hello);
      seen.push((lastEvent(body) as unknown as { runsLeftToday: number }).runsLeftToday);
    }
    expect(seen).toEqual([20, 16, 12, 7, 3, 0]);
    expect((await browser.post("/compiler/run", hello)).status).toBe(429);
  });

  it("stop everyone when the free part of the month is used up, without starting a machine", async () => {
    const { site, judge, signedIn, demo } = await start();
    await site.database.repositories.usage.add(["runs:live:everyone"], "2027-01-02", { runs: runBudgets.live.everyone.runsPerMonth, cpuMs: 0 });
    const { status, body } = await (await signedIn()).post("/compiler/run", hello);
    expect([status, body.error.code]).toEqual([503, "judge_used_up"]);
    expect(body.error.message).toBe("The free computing time of this site is used up. Please try again in 22 days.");
    expect(judge.jobs).toEqual([]);

    // The demo has its own part.
    expect((await (await demo()).post("/compiler/run", hello)).status).toBe(200);
  });

  it("say so when Vercel itself has stopped, and count nothing", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(() => Promise.reject(new RunnerUnavailable("used_up", "402", { hadMachine: false })));
    const { body } = await browser.post("/compiler/run", hello);
    expect(body).toEqual([
      { event: "running" },
      {
        event: "failed",
        error: {
          code: "judge_used_up",
          message: "The free computing time of this site is used up. It comes back within 30 days.",
          requestId: expect.any(String),
        },
      },
    ]);
    expect(await runsLeft(browser)).toBe(runBudgets.live.each.runsPerDay);
  });
});

describe("a machine that does not work", () => {
  it("gives a clear answer, never a result, and does not count for the person", async () => {
    const { site, judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(() => Promise.reject(new RunnerUnavailable("broken", "the inside of the machine")));
    const { body } = await browser.post("/problems/two-sum/submissions", answer);
    expect(lastEvent(body)).toMatchObject({ event: "failed", error: { code: "judge_unavailable" } });
    expect(JSON.stringify(body)).not.toContain("the inside of the machine");
    expect(site.log).toMatchObject([{ message: "Request failed", details: { error: { cause: { message: "the inside of the machine" } } } }]);
    expect(await runsLeft(browser)).toBe(runBudgets.live.each.runsPerDay);

    // Nothing was saved, so the next try runs again.
    judge.answerWith(({ inputs }) => reportOf(inputs.map(() => ({ output: "6" }))));
    expect(lastEvent((await browser.post("/problems/two-sum/submissions", answer)).body)).toMatchObject({ event: "done", isSaved: false });
  });

  it("frees the place also after an error that nobody expected", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(() => Promise.reject(new Error("a mistake in our code")));
    expect(lastEvent((await browser.post("/compiler/run", hello)).body)).toMatchObject({ event: "failed", error: { code: "internal_error" } });
    judge.answerWith(() => reportOf([{}]));
    expect(lastEvent((await browser.post("/compiler/run", hello)).body)).toMatchObject({ event: "done" });
  });
});

describe("a machine that does not get ready", () => {
  const notReady = (cpuMs?: number) => Promise.reject(new RunnerUnavailable("no_start", "not ready", { cpuMs }));
  const usedBy = async (site: Awaited<ReturnType<typeof startSite>>) =>
    (await site.database.repositories.usage.read(["runs:live:everyone"], "2027-01-10"))[0];

  it("is replaced by one new machine, and both count for everyone", async () => {
    const { site, judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(() => {
      judge.answerWith(() => reportOf([{ output: "Hello" }], 4_000));
      return notReady(3_000);
    });
    const { body } = await browser.post("/compiler/run", hello);
    expect(namesOf(body)).toEqual(["running", "running", "done"]);
    expect(lastEvent(body)).toMatchObject({ result: { output: "Hello" }, runsLeftToday: runBudgets.live.each.runsPerDay - 1 });
    expect(await usedBy(site)).toMatchObject({ runs: 2, cpuMs: 7_000 });
  });

  it("is replaced only once. Then the page says that running code is not available", async () => {
    const { site, judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(() => notReady());
    const { body } = await browser.post("/compiler/run", hello);
    expect(lastEvent(body)).toMatchObject({ event: "failed", error: { code: "judge_unavailable" } });
    expect(judge.jobs).toHaveLength(2);
    // Nobody measured them, so the longest possible time counts for both.
    expect(await usedBy(site)).toMatchObject({ runs: 2, cpuMs: 2 * longestJobCpuMs });
    expect(await runsLeft(browser)).toBe(runBudgets.live.each.runsPerDay);
  });

  it("is not replaced when a limit is reached with it", async () => {
    const { site, judge } = await start();
    const ip = "203.0.113.20";
    const others = [await site.addUser(), await site.addUser()];
    // Others in the same network leave only one run.
    for (let count = 1; count < runBudgets.live.address.runsPerDay; count++) {
      const runner = { user: others[count % 2]!, ip };
      for await (const event of site.services.codeRuns.run(runner, { language: "c", code: "x" })) expect(event).toBeDefined();
    }
    const jobs = judge.jobs.length;
    judge.answerWith(() => notReady());
    const browser = site.openBrowser(ip);
    await site.enterAs(browser, await site.addUser());
    const { body } = await browser.post("/compiler/run", hello);
    expect(lastEvent(body)).toMatchObject({ event: "failed", error: { code: "too_many_requests", message: expect.stringContaining("Your network") } });
    expect(judge.jobs).toHaveLength(jobs + 1);
  });
});

describe("waiting", () => {
  it("goes on until the last run of the same person has ended", async () => {
    const { judge, signedIn } = await start({ waitForMachineMs: 10_000 });
    const browser = await signedIn();
    judge.answerWith(async () => {
      await wait(300);
      return reportOf([{}]);
    });
    const [first, second] = await Promise.all([
      browser.post("/compiler/run", hello),
      wait(100).then(() => browser.post("/compiler/run", hello)),
    ]);
    expect(namesOf(first.body)).toEqual(["running", "done"]);
    expect(namesOf(second.body)).toEqual(["waiting", "running", "done"]);
  });

  it("ends with a clear message when no place gets free", async () => {
    const { judge, signedIn } = await start({ waitForMachineMs: 100 });
    const browser = await signedIn();
    let finish = () => {};
    judge.answerWith(async () => {
      await new Promise<void>((resolve) => (finish = resolve));
      return reportOf([{}]);
    });
    const first = browser.post("/compiler/run", hello);
    await expect.poll(() => judge.jobs.length).toBe(1);
    const { body } = await browser.post("/compiler/run", hello);
    // How often it says "waiting" depends on the clock of the computer.
    expect(new Set(namesOf(body))).toEqual(new Set(["waiting", "failed"]));
    expect(lastEvent(body)).toMatchObject({
      event: "failed",
      error: { code: "judge_busy", message: "Your last run has not finished yet. Please try again in a moment." },
    });
    finish();
    expect(lastEvent((await first).body)).toMatchObject({ event: "done" });
  });

  it("also helps when Vercel starts no machine right now", async () => {
    const { judge, signedIn } = await start({ waitForMachineMs: 5_000 });
    judge.answerWith(() => {
      judge.answerWith(() => reportOf([{}]));
      return Promise.reject(new RunnerUnavailable("busy", "429", { hadMachine: false }));
    });
    const browser = await signedIn();
    const { body } = await browser.post("/compiler/run", hello);
    expect(namesOf(body)).toEqual(["running", "waiting", "running", "done"]);
    expect(await runsLeft(browser)).toBe(runBudgets.live.each.runsPerDay - 1);
  });

  it("uses nothing up when the visitor leaves before the run begins", async () => {
    const { site, judge } = await start();
    const runner = { user: await site.addUser(), ip: "10.0.0.1" };
    const job = site.services.codeRuns.run(runner, { language: "c", code: "x" })[Symbol.asyncIterator]();
    expect(await job.next()).toEqual({ done: false, value: { event: "running" } });
    await job.return?.();
    expect(judge.jobs).toEqual([]);
    expect(await site.services.codeRuns.runsLeftToday(runner)).toBe(runBudgets.live.each.runsPerDay);
  });
});
