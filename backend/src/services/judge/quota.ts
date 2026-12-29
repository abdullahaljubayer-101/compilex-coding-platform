import { randomUUID } from "node:crypto";
import { AppError } from "../../app-error.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import { daysOfMonth, runBudgets, type Budget, type Payer, type Pool } from "../../policies/run-budgets.ts";
import { longestJobCpuMs, usualJobCpuMs } from "../../policies/run-limits.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database, Repositories } from "../../ports/database.ts";
import type { OpenRun } from "../../ports/open-run-repository.ts";
import type { DayOfUsage } from "../../ports/usage-repository.ts";
import type { User } from "../../ports/user-repository.ts";
import { dayOf, daysLater, secondsLeftToday } from "../days.ts";
import type { Secrets } from "../secrets.ts";

export interface Runner {
  user: User;
  ip: string;
}

/** Makes sure that running code never costs money, and that nobody uses up what is there for all. */
export interface Quota {
  /**
   * Takes a place for one job. `busyFor` means that all places are taken right now, those of the person, of the
   * address or of everyone. Throws when a limit is reached.
   * Whoever gets a place must call `leave` afterwards.
   */
  enter(runner: Runner): Promise<{ id: string } | { busyFor: Payer }>;

  /** Gives the place back and counts the processor time. */
  leave(id: string, end: JobEnd): Promise<void>;

  /**
   * How many usual runs are still possible today. It follows from the same numbers as `enter`, also from the time that
   * is left. So "1" is a promise that one more run may start, and "0" means that the next one is refused.
   */
  runsLeftToday(runner: Runner): Promise<number>;
}

export type JobEnd =
  | { kind: "finished"; cpuMs: number }
  /** The machine did not work. It counts for the address and for everyone, because it was used, but not for the person. */
  | { kind: "failed"; cpuMs: number }
  /** There was no machine at all, so nothing counts. */
  | { kind: "never_started" };

/** A job takes a minute at most. After this time the API must have stopped in the middle of it. */
const longestJobMs = 90_000;

const payers: Payer[] = ["each", "address", "everyone"];
/** The counter of all runs of real accounts, or of the demo. */
export const everyonesRuns = (pool: Pool) => `runs:${pool}:everyone`;

export function createQuota(database: Database, secrets: Secrets, clock: Clock): Quota {
  function bucketsOf({ user, ip }: Runner): { pool: Pool; buckets: Record<Payer, string> } {
    const pool = isDemoUser(user) ? "demo" : "live";
    // A demo visitor can change the role, and a person can delete the account and come back with the same login.
    const who = isDemoUser(user) ? user.workspaceId : (user.authSubject ?? user.id);
    return {
      pool,
      buckets: {
        each: `runs:${pool}:each:${secrets.hash("run-person", who)}`,
        address: `runs:${pool}:address:${secrets.hash("run-address", ip)}`,
        everyone: everyonesRuns(pool),
      },
    };
  }

  /** A job whose API stopped never told what it had used. So the most that is possible counts. */
  async function clearLostJobs({ openRuns, usage }: Repositories): Promise<void> {
    for (const { id, buckets, day, endsBy } of await openRuns.list()) {
      if (endsBy > clock()) continue;
      await openRuns.remove(id);
      await usage.add(buckets, day, { runs: 0, cpuMs: longestJobCpuMs });
    }
  }

  return {
    enter(runner) {
      const { pool, buckets } = bucketsOf(runner);
      return database.transaction(async (repositories) => {
        const { openRuns, usage } = repositories;
        await usage.lock();
        await clearLostJobs(repositories);

        const today = dayOf(clock());
        const days = await usage.read(Object.values(buckets), daysLater(today, 1 - daysOfMonth));
        const open = await openRuns.list();
        for (const payer of payers) {
          const used = days.filter(({ bucket }) => bucket === buckets[payer]);
          const reservedMs = reservedFor(payer, buckets[payer], open, clock());
          requireRest(runBudgets[pool][payer], used, reservedMs, { payer, pool, today, now: clock() });
        }
        const openIn = (payer: Payer) => open.filter((job) => job.buckets.includes(buckets[payer])).length;
        const busyFor = payers.find((payer) => openIn(payer) >= runBudgets[pool][payer].atOnce);
        if (busyFor) return { busyFor };

        const id = randomUUID();
        const endsBy = new Date(clock().getTime() + longestJobMs);
        await openRuns.create({ id, buckets: Object.values(buckets), day: today, endsBy });
        await usage.add(Object.values(buckets), today, { runs: 1, cpuMs: 0 });
        return { id };
      });
    },

    async leave(id, end) {
      await database.transaction(async ({ openRuns, usage }) => {
        await usage.lock();
        const job = await openRuns.remove(id);
        if (!job) return;
        const [each = "", ...shared] = job.buckets;
        if (end.kind === "never_started") {
          await usage.add(job.buckets, job.day, { runs: -1, cpuMs: 0 });
        } else if (end.kind === "failed") {
          await usage.add([each], job.day, { runs: -1, cpuMs: 0 });
          await usage.add(shared, job.day, { runs: 0, cpuMs: end.cpuMs });
        } else {
          await usage.add(job.buckets, job.day, { runs: 0, cpuMs: end.cpuMs });
        }
      });
    },

    async runsLeftToday(runner) {
      const { pool, buckets } = bucketsOf(runner);
      const { usage, openRuns } = database.repositories;
      const today = dayOf(clock());
      const days = await usage.read(Object.values(buckets), daysLater(today, 1 - daysOfMonth));
      const open = await openRuns.list();
      const left = payers.flatMap((payer) => {
        const budget = runBudgets[pool][payer];
        const used = days.filter(({ bucket }) => bucket === buckets[payer]);
        const reservedMs = reservedFor(payer, buckets[payer], open, clock());
        return [
          runsLeft(used.filter(({ day }) => day === today), budget.runsPerDay, budget.cpuSecondsPerDay, reservedMs),
          runsLeft(used, budget.runsPerMonth, budget.cpuSecondsPerMonth, reservedMs),
        ];
      });
      return Math.min(...left);
    },
  };
}

/**
 * Time that is not used yet, but must stay free. Jobs that still run, and the one that wants to start, may take as long
 * as possible. So all together never go over the budget. A person or an address may go over it, by one job each.
 * A job whose API stopped counts for everybody, as `clearLostJobs` will write down soon.
 */
function reservedFor(payer: Payer, bucket: string, open: OpenRun[], now: Date): number {
  const jobs = open.filter((job) => job.buckets.includes(bucket) && (payer === "everyone" || job.endsBy <= now)).length;
  return (payer === "everyone" ? jobs + 1 : jobs) * longestJobCpuMs;
}

/** The runs or the time, whatever ends first. A started run may always finish, so any rest of time is enough for one. */
function runsLeft(days: DayOfUsage[], maxRuns: number, maxCpuSeconds: number, reservedMs: number): number {
  const { runs, cpuMs } = sum(days);
  const timeLeftMs = maxCpuSeconds * 1000 - cpuMs - reservedMs;
  return Math.max(0, Math.min(maxRuns - runs, Math.ceil(timeLeftMs / usualJobCpuMs)));
}

interface Situation {
  payer: Payer;
  pool: Pool;
  today: string;
  now: Date;
}

/** Throws when nothing is left, and says when to come back. */
function requireRest(budget: Budget, used: DayOfUsage[], reservedMs: number, { payer, pool, today, now }: Situation): void {
  const isFull = (days: DayOfUsage[], runs: number, cpuSeconds: number) => runsLeft(days, runs, cpuSeconds, reservedMs) === 0;
  const untilTomorrow = secondsLeftToday(now);

  // The oldest days leave the month one by one, until there is room again.
  let daysToWait = 0;
  while (
    daysToWait < daysOfMonth &&
    isFull(
      used.filter(({ day }) => day >= daysLater(today, 1 - daysOfMonth + daysToWait)),
      budget.runsPerMonth,
      budget.cpuSecondsPerMonth,
    )
  ) {
    daysToWait += 1;
  }
  const isDayFull = isFull(
    used.filter(({ day }) => day === today),
    budget.runsPerDay,
    budget.cpuSecondsPerDay,
  );
  if (daysToWait === 0 && !isDayFull) return;

  const seconds = untilTomorrow + Math.max(0, daysToWait - 1) * 86_400;
  const code = payer === "everyone" ? "judge_used_up" : "too_many_requests";
  throw new AppError(code, `${reasons[payer][pool]} Please try again in ${inWords(seconds)}.`, { retryAfterSeconds: seconds });
}

const reasons: Record<Payer, Record<Pool, string>> = {
  each: {
    live: "You have used up your free computing time.",
    demo: "This demo visit has used up its free computing time.",
  },
  address: {
    live: "Your network has used up its free computing time.",
    demo: "Your network has used up its free computing time for the demo.",
  },
  everyone: {
    live: "The free computing time of this site is used up.",
    demo: "The free computing time of the demo is used up.",
  },
};

const sum = (days: DayOfUsage[]) => ({
  runs: days.reduce((total, { runs }) => total + runs, 0),
  cpuMs: days.reduce((total, { cpuMs }) => total + cpuMs, 0),
});

function inWords(seconds: number): string {
  const [count, unit] = seconds > 2 * 86_400 ? [Math.ceil(seconds / 86_400), "day"] : [Math.ceil(seconds / 3600), "hour"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}
