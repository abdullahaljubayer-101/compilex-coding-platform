import { questionsPerDay } from "../../policies/ai-budgets.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import type { Payer, Pool } from "../../policies/run-budgets.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { DayOfUsage } from "../../ports/usage-repository.ts";
import type { User } from "../../ports/user-repository.ts";
import { dayOf, daysLater, startOf } from "../days.ts";
import type { Secrets } from "../secrets.ts";

export interface Asker {
  user: User;
  ip: string;
}

/** Null as long as something is left. */
export interface UsedUp {
  payer: Payer;
  backAt: Date;
}

/** Counts the questions of a day, so one visitor cannot use up what is there for all. */
export interface Allowance {
  /** Counts one question, or says why there is none left. Nobody can slip in between looking and counting. */
  take(asker: Asker): Promise<UsedUp | null>;
  /** `wasAsked`: a company has worked on it, so it only does not count for the person. */
  giveBack(asker: Asker, wasAsked: boolean): Promise<void>;
  look(asker: Asker): Promise<{ left: number; perDay: number; usedUp: UsedUp | null }>;
}

const payers: Payer[] = ["each", "address", "everyone"];
export const poolOf = (user: User): Pool => (isDemoUser(user) ? "demo" : "live");
/** The counter of all questions of real accounts, or of the demo. */
export const everyonesQuestions = (pool: Pool) => `ai:${pool}:everyone`;

export function createAllowance(database: Database, secrets: Secrets, clock: Clock): Allowance {
  function bucketsOf({ user, ip }: Asker): Record<Payer, string> {
    const pool = poolOf(user);
    // A demo visitor can change the role, and a person can delete the account and come back with the same login.
    const who = isDemoUser(user) ? user.workspaceId : (user.authSubject ?? user.id);
    return {
      each: `ai:${pool}:each:${secrets.hash("ai-person", who)}`,
      address: `ai:${pool}:address:${secrets.hash("ai-address", ip)}`,
      everyone: everyonesQuestions(pool),
    };
  }

  function findUsedUp(asker: Asker, days: DayOfUsage[]): UsedUp | null {
    const [buckets, limits] = [bucketsOf(asker), questionsPerDay[poolOf(asker.user)]];
    const payer = payers.find((name) => countIn(days, buckets[name]) >= limits[name]);
    return payer ? { payer, backAt: startOf(daysLater(dayOf(clock()), 1)) } : null;
  }

  return {
    take(asker) {
      const buckets = Object.values(bucketsOf(asker));
      return database.transaction(async ({ usage }) => {
        await usage.lock();
        const today = dayOf(clock());
        const usedUp = findUsedUp(asker, await usage.read(buckets, today));
        if (!usedUp) await usage.add(buckets, today, { runs: 1, cpuMs: 0 });
        return usedUp;
      });
    },

    async giveBack(asker, wasAsked) {
      const { each, address, everyone } = bucketsOf(asker);
      await database.repositories.usage.add(wasAsked ? [each] : [each, address, everyone], dayOf(clock()), { runs: -1, cpuMs: 0 });
    },

    async look(asker) {
      const [buckets, limits] = [bucketsOf(asker), questionsPerDay[poolOf(asker.user)]];
      const days = await database.repositories.usage.read(Object.values(buckets), dayOf(clock()));
      const left = Math.min(...payers.map((payer) => limits[payer] - countIn(days, buckets[payer])));
      return { left: Math.max(0, left), perDay: limits.each, usedUp: findUsedUp(asker, days) };
    },
  };
}

const countIn = (days: DayOfUsage[], bucket: string) => days.find((day) => day.bucket === bucket)?.runs ?? 0;
