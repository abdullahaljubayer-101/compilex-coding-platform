import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { runBudgets } from "../../src/policies/run-budgets.ts";
import { longestJobCpuMs, machineStartCpuMs, usualJobCpuMs } from "../../src/policies/run-limits.ts";
import type { User } from "../../src/ports/user-repository.ts";
import { daysLater } from "../../src/services/days.ts";
import { createQuota, type JobEnd, type Runner } from "../../src/services/judge/quota.ts";
import { createSecrets } from "../../src/services/secrets.ts";
import { aUser } from "../helpers/people.ts";

function start() {
  let now = new Date("2027-01-10T06:00:00.000Z");
  const database = createMemoryDatabase();
  const secrets = createSecrets({ hashKey: "only for tests", encryptionKey: Buffer.alloc(32) });
  const quota = createQuota(database, secrets, () => now);
  const run = async (runner: Runner, end: JobEnd = { kind: "finished", cpuMs: 100 }) => {
    const place = await quota.enter(runner);
    if ("busyFor" in place) return "busy";
    await quota.leave(place.id, end);
    return "ran";
  };
  /** Runs until a limit says no, and returns how often it worked and what was said. */
  const runUntilRefused = async (next: () => Runner, end?: JobEnd) => {
    for (let count = 0; ; count++) {
      const refused = await run(next(), end).catch((error: unknown) => error as { code: string; message: string });
      if (typeof refused !== "string") return { count, code: refused.code, message: refused.message };
      if (count > 5_000) throw new Error("There is no limit");
    }
  };
  return {
    database,
    quota,
    run,
    runUntilRefused,
    pass: (hours: number) => {
      now = new Date(now.getTime() + hours * 3_600_000);
    },
  };
}

const real = (subject = randomUUID()): User => ({ ...aUser({ authSubject: subject }), workspaceId: "live" });
const demo = (visit = randomUUID()): User => ({ ...aUser(), workspaceId: visit });
let addresses = 0;
const newIp = () => `10.0.${Math.floor(++addresses / 250)}.${addresses % 250}`;

describe.each([
  { pool: "live", newUser: real },
  { pool: "demo", newUser: demo },
] as const)("the limits of the $pool part", ({ pool, newUser }) => {
  const { each, address, everyone } = runBudgets[pool];

  it("stop one person, wherever the runs come from, and nobody else", async () => {
    const { run, runUntilRefused, quota, pass } = start();
    const user = newUser();
    const runner = { user, ip: newIp() };
    expect(await quota.runsLeftToday(runner)).toBe(each.runsPerDay);
    const { count, code, message } = await runUntilRefused(() => ({ user, ip: newIp() }));
    expect([count, code]).toEqual([each.runsPerDay, "too_many_requests"]);
    expect(message).toMatch(/used up its|used up your/);
    expect(message).toContain("12 hours");
    expect(await quota.runsLeftToday(runner)).toBe(0);
    expect(await run({ user: newUser(), ip: newIp() })).toBe("ran");

    pass(12);
    if (pool === "live") expect(await run(runner)).toBe("ran");
  });

  it("stop one IP address, also with a new person each time", async () => {
    const { run, runUntilRefused } = start();
    const ip = newIp();
    const { count, message } = await runUntilRefused(() => ({ user: newUser(), ip }));
    expect(count).toBe(address.runsPerDay);
    expect(message).toContain("Your network");
    expect(await run({ user: newUser(), ip: newIp() })).toBe("ran");
  });

  it("count processor time too, so heavy programs stop earlier", async () => {
    const { runUntilRefused } = start();
    const user = newUser();
    const heavy: JobEnd = { kind: "finished", cpuMs: 10_000 };
    expect((await runUntilRefused(() => ({ user, ip: newIp() }), heavy)).count).toBe(each.cpuSecondsPerDay / 10);
    const ip = newIp();
    expect((await runUntilRefused(() => ({ user: newUser(), ip }), heavy)).count).toBeLessThanOrEqual(address.cpuSecondsPerDay / 10);
  });

  it("leave most of a month for the others, however long one IP address tries", async () => {
    for (const cpuMs of [100, 10_000]) {
      const { runUntilRefused, database, pass } = start();
      const ip = newIp();
      for (let day = 0; day < 30; day++) {
        await runUntilRefused(() => ({ user: newUser(), ip }), { kind: "finished", cpuMs });
        pass(24);
      }
      const used = await database.repositories.usage.read([`runs:${pool}:everyone`], "2027-01-01");
      expect(used.reduce((total, { runs }) => total + runs, 0)).toBeLessThanOrEqual(everyone.runsPerMonth * 0.2);
      expect(used.reduce((total, day) => total + day.cpuMs, 0)).toBeLessThanOrEqual(everyone.cpuSecondsPerMonth * 1000 * 0.21);
    }
  });

  it("never let all jobs together use more time than planned, also when each takes as long as possible", async () => {
    const { quota, database, pass, runUntilRefused } = start();
    const longest: JobEnd = { kind: "finished", cpuMs: longestJobCpuMs };
    for (let day = 0; day < 31; day++) {
      // Some of them run at the same moment.
      const open = await Promise.all([1, 2, 3].map(() => quota.enter({ user: newUser(), ip: newIp() }).catch(() => null)));
      await runUntilRefused(() => ({ user: newUser(), ip: newIp() }), longest);
      for (const place of open) if (place && "id" in place) await quota.leave(place.id, longest);

      const today = new Date(Date.UTC(2027, 0, 10 + day)).toISOString().slice(0, 10);
      const used = await database.repositories.usage.read([`runs:${pool}:everyone`], daysLater(today, -29));
      expect(used.reduce((total, { cpuMs }) => total + cpuMs, 0)).toBeLessThanOrEqual(everyone.cpuSecondsPerMonth * 1000);
      expect(used.find((entry) => entry.day === today)?.cpuMs ?? 0).toBeLessThanOrEqual(everyone.cpuSecondsPerDay * 1000);
      pass(24);
    }
  });

  it("tell an honest number of runs that are left: 0 exactly when the next one is refused", async () => {
    // Short and long runs, from one person, from others in the same network and from everybody else.
    for (const [own, others, everybody] of [[100, 0, 0], [22_000, 0, 0], [4_000, 26_000, 0], [4_500, 9_000, 30_000], [0, 31_000, 31_000]] as const) {
      const { quota, run } = start();
      const runner = { user: newUser(), ip: newIp() };
      for (let count = 0; ; count++) {
        const left = await quota.runsLeftToday(runner);
        const worked = await run(runner, { kind: "finished", cpuMs: own }).catch(() => null);
        expect([count, left > 0]).toEqual([count, worked === "ran"]);
        if (!worked) break;
        await run({ user: newUser(), ip: runner.ip }, { kind: "finished", cpuMs: others }).catch(() => null);
        for (let other = 0; other < 4; other++) {
          await run({ user: newUser(), ip: newIp() }, { kind: "finished", cpuMs: everybody }).catch(() => null);
        }
      }
    }
  });

  it("keep the promise: so many usual runs really work, also after a few long ones", async () => {
    for (const longOnes of [0, 1, 3]) {
      const { quota, run, runUntilRefused } = start();
      const runner = { user: newUser(), ip: newIp() };
      for (let count = 0; count < longOnes; count++) await run(runner, { kind: "finished", cpuMs: 26_000 });
      const left = await quota.runsLeftToday(runner);
      expect(left).toBeGreaterThan(0);
      if (longOnes > 0) expect(left).toBeLessThan(each.runsPerDay - longOnes);
      const { count } = await runUntilRefused(() => runner, { kind: "finished", cpuMs: usualJobCpuMs });
      expect(count).toBe(left);
    }
  });

  it("stop everyone before the free part of 30 days is over, and say so", async () => {
    const { runUntilRefused, database, pass, run } = start();
    const other = pool === "live" ? demo() : real();
    for (let day = 0; day < 40; day++) {
      // Most of the day is only written down, because so many real runs would take a minute.
      const today = new Date(Date.UTC(2027, 0, 10 + day)).toISOString().slice(0, 10);
      const { usage } = database.repositories;
      const before = await usage.read([`runs:${pool}:everyone`], daysLater(today, -29));
      const left = everyone.runsPerMonth - before.reduce((total, { runs }) => total + runs, 0);
      const known = Math.max(0, Math.min(everyone.runsPerDay, left) - 3);
      await usage.add([`runs:${pool}:everyone`], today, { runs: known, cpuMs: 0 });

      const last = await runUntilRefused(() => ({ user: newUser(), ip: newIp() }));
      expect(last.code).toBe("judge_used_up");
      expect(last.message).toContain("free computing time");
      const used = await usage.read([`runs:${pool}:everyone`], daysLater(today, -29));
      expect(used.reduce((total, { runs }) => total + runs, 0)).toBeLessThanOrEqual(everyone.runsPerMonth);
      pass(24);
    }
    expect(await run({ user: other, ip: newIp() })).toBe("ran");
  });
});

describe("both parts together", () => {
  const { live, demo } = runBudgets;

  it("stay below what the sandbox gives for free in 30 days, with a rest for tests by hand", () => {
    const runs = live.everyone.runsPerMonth + demo.everyone.runsPerMonth;
    expect(runs).toBeLessThanOrEqual(5_000 * 0.9);
    expect(live.everyone.cpuSecondsPerMonth + demo.everyone.cpuSecondsPerMonth).toBeLessThanOrEqual(5 * 3_600 * 0.9);
    // Each machine has 2 GB and is counted for one minute at least.
    expect(((runs * 2) / 60) * 1.5).toBeLessThan(420);
    expect(live.everyone.atOnce + demo.everyone.atOnce).toBeLessThanOrEqual(10);
  });

  it("have numbers of runs that really fit into their time, with the start of each machine", () => {
    // Measured in a real sandbox for the smallest programs.
    expect(machineStartCpuMs).toBeGreaterThanOrEqual(3_600);
    expect(usualJobCpuMs).toBeGreaterThan(machineStartCpuMs);
    expect(longestJobCpuMs).toBeGreaterThanOrEqual(25_000 + 3_600);
    for (const pool of [live, demo]) {
      for (const { runsPerDay, runsPerMonth, cpuSecondsPerDay, cpuSecondsPerMonth } of Object.values(pool)) {
        expect(runsPerDay * usualJobCpuMs).toBeLessThanOrEqual(cpuSecondsPerDay * 1000);
        expect(runsPerMonth * usualJobCpuMs).toBeLessThanOrEqual(cpuSecondsPerMonth * 1000);
      }
    }
  });
});

it("says how many days are left when a month is used up", async () => {
  const { runUntilRefused, database } = start();
  await database.repositories.usage.add(["runs:demo:everyone"], "2026-12-20", { runs: 1_000, cpuMs: 0 });
  await database.repositories.usage.add(["runs:demo:everyone"], "2027-01-09", { runs: 1_000, cpuMs: 0 });
  const { count, message } = await runUntilRefused(() => ({ user: demo(), ip: newIp() }));
  expect(count).toBe(0);
  // The first 1,000 leave the last 30 days on 19 January.
  expect(message).toContain("9 days");
});

describe("places", () => {
  it("are one for a person, a few for an address and some for everyone, also when all ask together", async () => {
    const enterTogether = async (runners: Runner[]) => {
      const { quota } = start();
      const places = await Promise.all(runners.map((runner) => quota.enter(runner)));
      return places.filter((place) => "id" in place).length;
    };
    const user = real();
    const ip = newIp();
    expect(await enterTogether(Array.from({ length: 10 }, () => ({ user, ip: newIp() })))).toBe(1);
    expect(await enterTogether(Array.from({ length: 10 }, () => ({ user: real(), ip })))).toBe(runBudgets.live.address.atOnce);
    expect(await enterTogether(Array.from({ length: 20 }, () => ({ user: real(), ip: newIp() })))).toBe(runBudgets.live.everyone.atOnce);
    expect(await enterTogether(Array.from({ length: 20 }, () => ({ user: demo(), ip: newIp() })))).toBe(runBudgets.demo.everyone.atOnce);
  });

  it("never let more run than the budget has left, when many ask at the last moment", async () => {
    const { quota, database } = start();
    await database.repositories.usage.add(["runs:live:everyone"], "2027-01-10", { runs: runBudgets.live.everyone.runsPerDay - 2, cpuMs: 0 });
    const answers = await Promise.allSettled(Array.from({ length: 10 }, () => quota.enter({ user: real(), ip: newIp() })));
    expect(answers.filter(({ status }) => status === "fulfilled")).toHaveLength(2);
  });

  it("come back when the API stopped in the middle, and the longest possible time is counted", async () => {
    const { quota, database, pass } = start();
    const runner = { user: real(), ip: newIp() };
    const lost = await quota.enter(runner);
    expect(await quota.enter(runner)).toEqual({ busyFor: "each" });
    pass(0.1);
    expect(await quota.enter(runner)).toHaveProperty("id");
    const [today] = await database.repositories.usage.read(["runs:live:everyone"], "2027-01-10");
    expect(today).toMatchObject({ runs: 2, cpuMs: longestJobCpuMs });
    // A late end of the lost job changes nothing any more.
    if ("id" in lost) await quota.leave(lost.id, { kind: "finished", cpuMs: 1 });
    expect(await database.repositories.usage.read(["runs:live:everyone"], "2027-01-10")).toEqual([today]);
  });
});

describe("a job that gives no result", () => {
  it("does not count when there was no machine", async () => {
    const { quota, run, database } = start();
    const runner = { user: real(), ip: newIp() };
    await run(runner, { kind: "never_started" });
    expect(await quota.runsLeftToday(runner)).toBe(runBudgets.live.each.runsPerDay);
    expect(await database.repositories.usage.read(["runs:live:everyone"], "2027-01-10")).toMatchObject([{ runs: 0, cpuMs: 0 }]);
  });

  it("does not count for the person when the machine failed, but it does for the address and for everyone", async () => {
    const { quota, runUntilRefused } = start();
    const runner = { user: real(), ip: newIp() };
    const { count, message } = await runUntilRefused(() => runner, { kind: "failed", cpuMs: 10 });
    expect(count).toBe(runBudgets.live.address.runsPerDay);
    expect(message).toContain("Your network");
    expect(await quota.runsLeftToday({ ...runner, ip: newIp() })).toBe(runBudgets.live.each.runsPerDay);
  });
});
