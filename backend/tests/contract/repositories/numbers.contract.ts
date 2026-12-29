import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Database } from "../../../src/ports/database.ts";
import { anApplication, anEvent } from "../../helpers/jobs.ts";
import { aSubmission, aUser, demoScope, onlyReal, realScope } from "../../helpers/people.ts";

const nothing = { people: [], joined: 0, answers: { total: 0, accepted: 0 }, days: [], lessonsPassed: 0, applications: 0 };

export function describeNumbers(database: () => Database) {
  describe("the numbers", () => {
    it("count only what is in the scope, and days as they are in Dhaka", async () => {
      const { applications, learning, numbers, submissions, users } = database().repositories;
      const since = { joined: new Date("2027-01-10T00:00:00Z"), days: new Date("2027-01-09T18:00:00Z") };
      expect(await numbers.count(onlyReal, since)).toEqual(nothing);

      const old = aUser({ createdAt: new Date("2027-01-01T00:00:00Z") });
      const fresh = aUser({ createdAt: new Date("2027-01-10T00:00:00Z") });
      const blocked = aUser({ role: "employer", status: "suspended", createdAt: new Date("2027-01-01T00:00:00Z") });
      const [visit, visitor] = [demoScope(randomUUID()), aUser()];
      for (const user of [old, fresh, blocked]) await users.create(realScope, user);
      await users.create(visit, visitor);

      const answer = (createdAt: string, verdict: "accepted" | "wrong_answer") =>
        submissions.save(realScope, aSubmission(old, { id: randomUUID(), codeHash: randomUUID(), createdAt: new Date(createdAt), verdict }));
      await answer("2027-01-09T17:59:00Z", "accepted");
      await answer("2027-01-09T18:00:00Z", "wrong_answer");
      await answer("2027-01-10T17:59:00Z", "accepted");
      await answer("2027-01-10T18:00:00Z", "accepted");
      await submissions.save(visit, aSubmission(visitor, { id: randomUUID() }));
      await learning.pass(realScope, { userId: old.id, course: "introduction-to-python", lesson: "lists", passedAt: since.joined });
      for (const status of ["received", "withdrawn"] as const) {
        const application = anApplication(old.id, "", { jobId: null, status });
        await applications.create(realScope, application, anEvent(application.id));
      }

      const { people, ...counted } = await numbers.count(onlyReal, since);
      expect(people.toSorted((a, b) => (a.role < b.role ? -1 : 1))).toEqual([
        { role: "employer", status: "suspended", count: 1 },
        { role: "learner", status: "active", count: 2 },
      ]);
      expect(counted).toEqual({
        joined: 1,
        answers: { total: 4, accepted: 3 },
        days: [
          { day: "2027-01-10", total: 2, accepted: 1 },
          { day: "2027-01-11", total: 1, accepted: 1 },
        ],
        lessonsPassed: 1,
        applications: 1,
      });
    });
  });
}
