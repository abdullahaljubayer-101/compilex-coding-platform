import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Database } from "../../../src/ports/database.ts";

const noon = new Date("2027-01-10T12:00:00.000Z");
const later = new Date("2027-01-10T12:01:30.000Z");

export function describeRuns(database: () => Database) {
  describe("usage", () => {
    it("is added up for each bucket and each day", async () => {
      const { usage } = database().repositories;
      await usage.add(["a", "b"], "2027-01-10", { runs: 1, cpuMs: 200 });
      await usage.add(["a"], "2027-01-10", { runs: 0, cpuMs: 3_000_000_000 });
      await usage.add(["a"], "2027-01-11", { runs: 1, cpuMs: 5 });
      await usage.add(["c"], "2027-01-11", { runs: 1, cpuMs: 5 });
      await usage.add([], "2027-01-11", { runs: 1, cpuMs: 5 });

      const days = await usage.read(["a", "b"], "2027-01-10");
      expect(days.toSorted((a, b) => `${a.bucket}${a.day}`.localeCompare(`${b.bucket}${b.day}`))).toEqual([
        { bucket: "a", day: "2027-01-10", runs: 1, cpuMs: 3_000_000_200 },
        { bucket: "a", day: "2027-01-11", runs: 1, cpuMs: 5 },
        { bucket: "b", day: "2027-01-10", runs: 1, cpuMs: 200 },
      ]);
      expect(await usage.read(["a"], "2027-01-11")).toHaveLength(1);
      expect(await usage.read([], "2027-01-01")).toEqual([]);
    });

    it("can be given back, and leaves when it is old", async () => {
      const { usage } = database().repositories;
      await usage.add(["a"], "2027-01-10", { runs: 1, cpuMs: 0 });
      await usage.add(["a"], "2027-01-10", { runs: -1, cpuMs: 0 });
      expect(await usage.read(["a"], "2027-01-10")).toMatchObject([{ runs: 0 }]);
      expect(await usage.removeBefore("2027-01-10")).toBe(0);
      expect(await usage.removeBefore("2027-01-11")).toBe(1);
    });

    it("lets only one transaction at a time decide with the same numbers", async () => {
      const takeOneOfThree = () =>
        database().transaction(async ({ usage }) => {
          await usage.lock();
          const [today] = await usage.read(["a"], "2027-01-10");
          if ((today?.runs ?? 0) >= 3) return false;
          await usage.add(["a"], "2027-01-10", { runs: 1, cpuMs: 0 });
          return true;
        });
      const answers = await Promise.all(Array.from({ length: 12 }, takeOneOfThree));
      expect(answers.filter(Boolean)).toHaveLength(3);
    });
  });

  describe("open jobs", () => {
    it("are listed until exactly one caller removes them", async () => {
      const { openRuns } = database().repositories;
      const job = { id: randomUUID(), buckets: ["a", "b"], day: "2027-01-10", endsBy: later };
      await openRuns.create(job);
      expect(await openRuns.list()).toEqual([job]);

      const removed = await Promise.all([1, 2, 3].map(() => openRuns.remove(job.id)));
      expect(removed.filter((found) => found !== null)).toEqual([job]);
      expect(await openRuns.list()).toEqual([]);
    });
  });

  describe("saved results", () => {
    it("keep the first one, and leave when they are old", async () => {
      const { savedResults } = database().repositories;
      expect(await savedResults.find("key")).toBeNull();
      await Promise.all([savedResults.save("key", "one", noon), savedResults.save("other", "two", later)]);
      await savedResults.save("key", "changed", later);
      expect(await savedResults.find("key")).toBe("one");
      expect(await savedResults.removeBefore(later)).toBe(1);
      expect(await savedResults.find("key")).toBeNull();
      expect(await savedResults.find("other")).toBe("two");
    });
  });
}
