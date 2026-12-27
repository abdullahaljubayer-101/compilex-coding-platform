import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Database } from "../../../src/ports/database.ts";
import { aUser, demoScope, realScope } from "../../helpers/people.ts";

const at = (hour: number) => new Date(Date.UTC(2027, 0, 1, hour));

export function describeDemoVisits(database: () => Database) {
  describe("demo visits", () => {
    const aVisit = (createdAt: Date, lastSeenAt: Date) => {
      const id = randomUUID();
      return { id, visitorHash: `visitor-${id}`, createdAt, lastSeenAt };
    };

    it("are found by their visitor and remember the last look", async () => {
      const { demoVisits } = database().repositories;
      const visit = aVisit(at(1), at(1));
      await demoVisits.create(visit);
      await demoVisits.touch(visit.id, at(2));

      expect(await demoVisits.findByVisitor(visit.visitorHash)).toEqual({ ...visit, lastSeenAt: at(2) });
      expect(await demoVisits.findByVisitor("nobody")).toBeNull();
      expect(await demoVisits.count()).toBe(1);
    });

    it("disappear with their people when they are old or quiet, and touch nobody else", async () => {
      const { demoVisits, users } = database().repositories;
      const visits = { old: aVisit(at(1), at(9)), quiet: aVisit(at(6), at(6)), open: aVisit(at(6), at(9)) };
      for (const visit of Object.values(visits)) {
        await demoVisits.create(visit);
        await users.create(demoScope(visit.id), aUser({ username: "demo" }));
      }
      const real = aUser();
      await users.create(realScope, real);

      const removed = await database().transaction((repositories) =>
        repositories.demoVisits.removeOld({ startedBefore: at(2), quietSince: at(8) }),
      );

      expect(removed).toBe(2);
      expect(await demoVisits.count()).toBe(1);
      expect(await users.findByUsername(demoScope(visits.old.id), "demo")).toBeNull();
      expect(await users.findByUsername(demoScope(visits.quiet.id), "demo")).toBeNull();
      expect(await users.findByUsername(demoScope(visits.open.id), "demo")).not.toBeNull();
      expect(await users.find(realScope, real.id)).not.toBeNull();
    });
  });
}
