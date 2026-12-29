import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../../src/ports/database.ts";
import { describeAssistant } from "./repositories/assistant.contract.ts";
import { describeContentEdits } from "./repositories/content-edits.contract.ts";
import { describeChallenges } from "./repositories/challenges.contract.ts";
import { describeDemoVisits } from "./repositories/demo-visits.contract.ts";
import { describeJobs } from "./repositories/jobs.contract.ts";
import { describeLearning } from "./repositories/learning.contract.ts";
import { describeRanking } from "./repositories/ranking.contract.ts";
import { describeNumbers } from "./repositories/numbers.contract.ts";
import { describePractice } from "./repositories/practice.contract.ts";
import { describeRuns } from "./repositories/runs.contract.ts";
import { describeSessions } from "./repositories/sessions.contract.ts";
import { describeTwoFactor } from "./repositories/two-factor.contract.ts";
import { describeUsers } from "./repositories/users.contract.ts";

const noon = new Date("2027-01-10T12:00:00.000Z");
const later = new Date("2027-01-10T12:01:00.000Z");
const muchLater = new Date("2027-01-10T13:00:00.000Z");

/** What every database adapter must do. `open` gives an empty database, ready to use. */
export function describeDatabase(name: string, open: () => Promise<Database>) {
  describe(`${name} keeps the database contract`, () => {
    let database: Database;
    beforeEach(async () => {
      database = await open();
    });
    afterEach(() => database.close());

    it("answers the health check", async () => {
      await expect(database.check()).resolves.toBeUndefined();
    });

    describe("transactions", () => {
      const run = { task: "nightly", runKey: "2027-01-10", startedAt: noon };

      it("save everything and return the result", async () => {
        const result = await database.transaction(async ({ taskRuns, rateLimits }) => {
          await taskRuns.start(run);
          return rateLimits.hit({ bucket: "a", windowStart: noon, expiresAt: later });
        });

        expect(result).toBe(1);
        expect(await database.repositories.taskRuns.find("nightly", "2027-01-10")).not.toBeNull();
      });

      it("save nothing when a step fails, and pass the error on", async () => {
        const failing = database.transaction(async ({ taskRuns }) => {
          await taskRuns.start(run);
          throw new Error("stop here");
        });

        await expect(failing).rejects.toThrow("stop here");
        expect(await database.repositories.taskRuns.find("nightly", "2027-01-10")).toBeNull();
      });

      it("see their own changes", async () => {
        const found = await database.transaction(async ({ taskRuns }) => {
          await taskRuns.start(run);
          return taskRuns.find("nightly", "2027-01-10");
        });
        expect(found).toMatchObject({ startedAt: noon });
      });
    });

    describeUsers(() => database);
    describeSessions(() => database);
    describeChallenges(() => database);
    describeTwoFactor(() => database);
    describeDemoVisits(() => database);
    describeRuns(() => database);
    describePractice(() => database);
    describeRanking(() => database);
    describeLearning(() => database);
    describeJobs(() => database);
    describeAssistant(() => database);
    describeContentEdits(() => database);
    describeNumbers(() => database);

    describe("rate limits", () => {
      const window = { bucket: "sign-in:a", windowStart: noon, expiresAt: later };

      it("count each bucket and each window apart", async () => {
        const { rateLimits } = database.repositories;
        expect(await rateLimits.hit(window)).toBe(1);
        expect(await rateLimits.hit(window)).toBe(2);
        expect(await rateLimits.hit({ ...window, bucket: "sign-in:b" })).toBe(1);
        expect(await rateLimits.hit({ ...window, windowStart: later })).toBe(1);
      });

      it("count every hit that arrives at the same moment", async () => {
        const { rateLimits } = database.repositories;
        const numbers = await Promise.all(Array.from({ length: 20 }, () => rateLimits.hit(window)));
        expect(numbers.toSorted((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
      });

      it("delete only what has expired", async () => {
        const { rateLimits } = database.repositories;
        await rateLimits.hit(window);
        await rateLimits.hit({ ...window, bucket: "long", expiresAt: muchLater });

        expect(await rateLimits.deleteExpired(noon)).toBe(0);
        expect(await rateLimits.deleteExpired(later)).toBe(1);
        expect(await rateLimits.hit(window)).toBe(1);
        expect(await rateLimits.hit({ ...window, bucket: "long", expiresAt: muchLater })).toBe(2);
      });
    });

    describe("task runs", () => {
      const run = { task: "nightly", runKey: "2027-01-10", startedAt: noon };

      it("let exactly one caller start the same run", async () => {
        const { taskRuns } = database.repositories;
        const answers = await Promise.all([taskRuns.start(run), taskRuns.start(run), taskRuns.start(run)]);

        expect(answers.filter(Boolean)).toHaveLength(1);
        expect(await taskRuns.start({ ...run, runKey: "2027-01-11" })).toBe(true);
        expect(await taskRuns.start({ ...run, task: "other" })).toBe(true);
      });

      it("remember the start, the end and the result", async () => {
        const { taskRuns } = database.repositories;
        expect(await taskRuns.find("nightly", "2027-01-10")).toBeNull();

        await taskRuns.start(run);
        expect(await taskRuns.find("nightly", "2027-01-10")).toEqual({
          startedAt: noon,
          finishedAt: null,
          result: null,
        });

        await taskRuns.finish({ task: "nightly", runKey: "2027-01-10", finishedAt: later, result: "3 visits deleted" });
        expect(await taskRuns.find("nightly", "2027-01-10")).toEqual({
          startedAt: noon,
          finishedAt: later,
          result: "3 visits deleted",
        });
      });
    });
  });
}
