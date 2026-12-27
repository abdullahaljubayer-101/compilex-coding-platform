import { setTimeout as wait } from "node:timers/promises";
import { jobEventSchema, judgeResultSchema, runResultSchema, taskListSchema, taskSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { tasks } from "../../content/tasks/index.ts";
import { limits } from "../../src/policies/limits.ts";
import { runBudgets } from "../../src/policies/run-budgets.ts";
import { longestJobCpuMs } from "../../src/policies/run-limits.ts";
import { RunnerUnavailable } from "../../src/ports/code-runner.ts";
import { prepareTask } from "../../src/services/judge/prepare-task.ts";
import { startSite, type Browser } from "../helpers/start-site.ts";
import { reportOf } from "../helpers/test-code-runner.ts";

const hello = { language: "python", code: "print('Hello')", input: "" };
const answer = { language: "python", code: "print(6)" };
const sumTests = prepareTask(tasks[0]!, "only for tests").tests;
const hiddenTests = sumTests.filter(({ isHidden }) => isHidden);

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

describe("a task", () => {
  it("can be read by everyone, but nobody sees more of the hidden tests than their number", async () => {
    const { site } = await start();
    const browser = site.openBrowser();
    const list = taskListSchema.parse((await browser.get("/tasks")).body);
    expect(list.tasks.map(({ slug }) => slug)).toEqual(tasks.map(({ slug }) => slug));

    const { body } = await browser.get("/tasks/sum-of-a-list");
    expect(taskSchema.parse(body)).toEqual(body);
    expect(body).toMatchObject({ hiddenTests: hiddenTests.length, examples: [{ input: "3\n1 2 3\n", expected: "6\n" }, {}, {}] });
    for (const { input } of hiddenTests) expect(JSON.stringify(body)).not.toContain(JSON.stringify(input));
    expect((await browser.get("/tasks/unknown")).status).toBe(404);
  });

  it("runs only the visible examples with Run, and all tests with Submit", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    judge.answerWith(({ inputs }) => reportOf(inputs.map(() => ({ output: "6" }))));

    const run = lastEvent((await browser.post("/tasks/sum-of-a-list/run", answer)).body);
    expect(run).toMatchObject({ event: "done", result: { verdict: "wrong_answer", passed: 1, total: 3 } });
    expect(judge.jobs[0]!.inputs).toEqual(sumTests.slice(0, 3).map(({ input }) => input));

    const submit = lastEvent((await browser.post("/tasks/sum-of-a-list/submit", answer)).body);
    expect(submit).toMatchObject({ event: "done", result: { verdict: "wrong_answer", passed: 1, total: sumTests.length } });
    expect(judge.jobs[1]!.inputs).toEqual(sumTests.map(({ input }) => input));
  });

  it("accepts only when every test passed", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    const outputs = new Map(sumTests.map(({ input, expected }) => [input, expected]));
    judge.answerWith(({ inputs }) => reportOf(inputs.map((input) => ({ output: outputs.get(input)! }))));
    const { body } = await browser.post("/tasks/sum-of-a-list/submit", answer);
    expect(lastEvent(body)).toMatchObject({ result: { verdict: "accepted", passed: sumTests.length } });

    judge.answerWith(({ inputs }) => reportOf(inputs.map((input, index) => ({ output: index === 9 ? "0" : outputs.get(input)! }))));
    const { body: almost } = await browser.post("/tasks/sum-of-a-list/submit", { ...answer, code: "almost" });
    expect(lastEvent(almost)).toMatchObject({ result: { verdict: "wrong_answer", passed: sumTests.length - 1 } });
  });

  it("never puts anything of a hidden test into an answer, whatever the program prints", async () => {
    const { judge, signedIn } = await start();
    // The program prints its input, also as an error, and the runner reports it.
    judge.answerWith(({ inputs }) => reportOf(inputs.map((input) => ({ output: `secret ${input}`, errors: `secret ${input}` }))));
    const { body } = await (await signedIn()).post("/tasks/sum-of-a-list/submit", answer);

    const { tests } = judgeResultSchema.parse(lastEvent(body)?.result);
    expect(tests.filter(({ isHidden }) => isHidden).map(({ details }) => details)).toEqual(hiddenTests.map(() => null));
    const visible = tests.filter(({ isHidden }) => !isHidden);
    expect(JSON.stringify(body).split("secret")).toHaveLength(visible.length * 2 + 1);
    for (const { input } of hiddenTests) expect(JSON.stringify(body)).not.toContain(JSON.stringify(input).slice(1, -1));
  });

  it.each(["run", "submit"])("refuses broken characters with %s, before a machine starts", async (mode) => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    const { status, body } = await browser.post(`/tasks/sum-of-a-list/${mode}`, { ...answer, code: "print(6) # \ud800" });
    expect([status, body.error.fields.code]).toEqual([400, expect.stringContaining("broken character")]);
    expect(judge.jobs).toEqual([]);
    expect(await runsLeft(browser)).toBe(runBudgets.live.each.runsPerDay);

    // Whole pairs, like an emoji, are fine.
    expect((await browser.post(`/tasks/sum-of-a-list/${mode}`, { ...answer, code: "print(6) # \u{1F600}" })).status).toBe(200);
  });

  it("refuses a language that it does not offer", async () => {
    const { judge, signedIn } = await start();
    const browser = await signedIn();
    for (const [slug, language] of [["remove-repeats", "python"], ["customers-without-orders", "javascript"], ["sum-of-a-list", "sql"]]) {
      const { status, body } = await browser.post(`/tasks/${slug}/submit`, { language, code: "x" });
      expect([status, body.error.fields]).toEqual([400, { language: "This problem does not offer this language." }]);
    }
    expect(judge.jobs).toEqual([]);
  });
});

describe("a saved result", () => {
  it("answers the same code again without a machine and without using anything up", async () => {
    const { judge, signedIn } = await start();
    const [first, second] = [await signedIn(), await signedIn()];
    const { body: before } = await first.post("/tasks/sum-of-a-list/submit", answer);
    const { body: after } = await second.post("/tasks/sum-of-a-list/submit", answer);

    const result = lastEvent(before)?.result;
    expect(after).toEqual([{ event: "done", result, isSaved: true, runsLeftToday: runBudgets.live.each.runsPerDay }]);
    expect(judge.jobs).toHaveLength(1);
  });

  it("is not used for other code, other tests, another language, the demo or after a time limit", async () => {
    const { judge, signedIn, demo } = await start();
    const browser = await signedIn();
    await browser.post("/tasks/sum-of-a-list/submit", answer);
    await browser.post("/tasks/sum-of-a-list/run", answer);
    await browser.post("/tasks/sum-of-a-list/submit", { ...answer, code: `${answer.code} ` });
    await browser.post("/tasks/sum-of-a-list/submit", { ...answer, language: "javascript" });
    await (await demo()).post("/tasks/sum-of-a-list/submit", answer);
    expect(judge.jobs).toHaveLength(5);

    judge.answerWith(() => reportOf([{ outcome: "time_limit" }]));
    const slow = { ...answer, code: "slow" };
    await browser.post("/tasks/sum-of-a-list/submit", slow);
    await browser.post("/tasks/sum-of-a-list/submit", slow);
    expect(judge.jobs).toHaveLength(7);
  });

  it("does not come without an end either", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    const statuses: number[] = [];
    for (let count = 0; count <= limits.runsPerUser.max; count++) {
      statuses.push((await browser.post("/tasks/sum-of-a-list/submit", answer)).status);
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
    const { body } = await browser.post("/tasks/sum-of-a-list/submit", answer);
    expect(lastEvent(body)).toMatchObject({ event: "failed", error: { code: "judge_unavailable" } });
    expect(JSON.stringify(body)).not.toContain("the inside of the machine");
    expect(site.log).toMatchObject([{ message: "Request failed", details: { error: { cause: { message: "the inside of the machine" } } } }]);
    expect(await runsLeft(browser)).toBe(runBudgets.live.each.runsPerDay);

    // Nothing was saved, so the next try runs again.
    judge.answerWith(({ inputs }) => reportOf(inputs.map(() => ({ output: "6" }))));
    expect(lastEvent((await browser.post("/tasks/sum-of-a-list/submit", answer)).body)).toMatchObject({ event: "done", isSaved: false });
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
