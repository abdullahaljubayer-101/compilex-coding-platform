import type { Clock } from "../ports/clock.ts";
import type { Database } from "../ports/database.ts";
import { daysOfMonth } from "../policies/run-budgets.ts";
import { dayOf, daysLater } from "./days.ts";
import { removeOldVisits } from "./demo/demo.ts";
import type { CvService } from "./jobs/cvs.ts";
import type { PracticeCopies } from "./jobs/practice-copies.ts";
import type { SampleWorld } from "./sample-world.ts";

export interface NightlyJob {
  /**
   * Cleans up and moves the dates of the sample world. It never touches what real accounts did.
   * The scheduler can call it twice or call it again after a failure. A finished night is not repeated.
   */
  run(): Promise<{ status: "done" | "already_done" }>;
}

interface Dependencies {
  database: Database;
  sampleWorld: SampleWorld;
  practiceCopies: PracticeCopies;
  cvs: Pick<CvService, "cleanUp">;
  clock: Clock;
}

const task = "nightly";
const daysToKeepResults = 30;

export function createNightlyJob({ database, sampleWorld, practiceCopies, cvs, clock }: Dependencies): NightlyJob {
  const { taskRuns, sessions, challenges, rateLimits, usage, savedResults } = database.repositories;

  return {
    async run() {
      const now = clock();
      const runKey = dayOf(now);
      const isFirst = await taskRuns.start({ task, runKey, startedAt: now });
      if (!isFirst && (await taskRuns.find(task, runKey))?.finishedAt) return { status: "already_done" };

      await sampleWorld.save();
      await practiceCopies.addMissing();
      const removed = {
        visits: await database.transaction((repositories) => removeOldVisits(repositories, now)),
        // After the visits, because their files can go now. When the storage does not answer, the next night does it.
        files: await cvs.cleanUp().catch(() => "the storage did not answer"),
        sessions: await sessions.removeExpired(now),
        codes: await challenges.removeExpired(now),
        counters: await rateLimits.deleteExpired(now),
        usage: await usage.removeBefore(daysLater(runKey, -daysOfMonth)),
        savedResults: await savedResults.removeBefore(new Date(now.getTime() - daysToKeepResults * 24 * 60 * 60_000)),
      };
      await taskRuns.finish({ task, runKey, finishedAt: clock(), result: JSON.stringify(removed) });
      return { status: "done" };
    },
  };
}
