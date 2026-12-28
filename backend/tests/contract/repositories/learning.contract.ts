import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import type { Scope } from "../../../src/ports/scope.ts";
import type { NewUser } from "../../../src/ports/user-repository.ts";
import { aUser, demoScope, realScope, signedOutScope } from "../../helpers/people.ts";

const day = (number: number) => new Date(Date.UTC(2027, 0, number));

export function describeLearning(database: () => Database) {
  describe("learning", () => {
    let repositories: Repositories;
    beforeEach(() => {
      repositories = database().repositories;
    });

    async function person(scope: Scope, username: string, changes: Partial<NewUser> = {}) {
      const user = aUser({ username, ...changes });
      await repositories.users.create(scope, user);
      return user;
    }
    const inCourse = ({ id }: NewUser, on: number, slug = "python") => ({ userId: id, type: "course" as const, slug, createdAt: day(on) });
    const passed = ({ id }: NewUser, lesson: string, on: number, course = "python") => ({ userId: id, course, lesson, passedAt: day(on) });

    it("keeps each enrolment once with its first date, for the owner only, until the person leaves", async () => {
      const { learning } = repositories;
      const [nadia, omar] = [await person(realScope, "nadia"), await person(realScope, "omar")];
      await learning.enroll(realScope, inCourse(nadia, 1));
      await Promise.all([2, 3, 4].map((number) => learning.enroll(realScope, inCourse(nadia, number))));
      // A path can have the same name as a course.
      await learning.enroll(realScope, { ...inCourse(nadia, 5), type: "path" });
      expect(await learning.enrollments(nadia.id)).toEqual([{ ...inCourse(nadia, 5), type: "path" }, inCourse(nadia, 1)]);
      expect(await learning.enrollments(omar.id)).toEqual([]);

      await learning.leave(omar.id, "course", "python");
      expect(await learning.enrollments(nadia.id)).toHaveLength(2);
      await learning.leave(nadia.id, "course", "python");
      await learning.leave(nadia.id, "course", "python");
      expect((await learning.enrollments(nadia.id)).map(({ type }) => type)).toEqual(["path"]);
    });

    it("keeps a passed lesson once, also when many requests arrive at the same moment", async () => {
      const { learning } = repositories;
      const [nadia, omar] = [await person(realScope, "nadia"), await person(realScope, "omar")];
      const answers = await Promise.all(Array.from({ length: 10 }, () => learning.pass(realScope, passed(nadia, "loops", 2))));
      expect(answers.filter(Boolean)).toHaveLength(1);
      expect(await learning.pass(realScope, passed(nadia, "loops", 9))).toBe(false);
      expect(await learning.pass(realScope, passed(nadia, "loops", 1, "typescript"))).toBe(true);
      expect(await learning.passed(nadia.id)).toEqual([passed(nadia, "loops", 1, "typescript"), passed(nadia, "loops", 2)]);
      expect(await learning.passed(omar.id)).toEqual([]);
    });

    it("needs somebody who may write, and an account that exists", async () => {
      const { learning } = repositories;
      const nadia = await person(realScope, "nadia");
      await expect(learning.enroll(signedOutScope, inCourse(nadia, 1))).rejects.toThrow();
      await expect(learning.pass(signedOutScope, passed(nadia, "loops", 1))).rejects.toThrow();
      await expect(learning.enroll(realScope, inCourse(aUser(), 1))).rejects.toThrow();
      await expect(learning.pass(realScope, passed(aUser(), "loops", 1))).rejects.toThrow();
    });

    it("disappears with its owner", async () => {
      const { learning, users } = repositories;
      const nadia = await person(realScope, "nadia");
      await learning.enroll(realScope, inCourse(nadia, 1));
      await learning.pass(realScope, passed(nadia, "loops", 1));
      await users.remove(realScope, nadia.id);
      expect(await learning.enrollments(nadia.id)).toEqual([]);
      expect(await learning.passed(nadia.id)).toEqual([]);
      expect(await learning.countLearners(realScope, null)).toEqual(new Map());
    });

    it("shows who was active last, with the number of passed lessons in this course", async () => {
      const { learning } = repositories;
      const [nadia, omar, lena] = [await person(realScope, "nadia"), await person(realScope, "omar"), await person(realScope, "lena")];
      for (const [user, on] of [[nadia, 1], [omar, 4], [lena, 2]] as const) await learning.enroll(realScope, inCourse(user, on));
      await learning.pass(realScope, passed(nadia, "loops", 5));
      await learning.pass(realScope, passed(nadia, "lists", 3));
      // Another course, and a lesson from before somebody left and came back, change nothing here.
      await learning.pass(realScope, passed(lena, "types", 9, "typescript"));
      await learning.pass(realScope, passed(omar, "loops", 1));
      const found = await learning.lastLearners(realScope, null, "python", 10);
      expect(found).toEqual([
        { username: "nadia", displayName: "Some Person", isSample: false, passed: 2, activeAt: day(5) },
        { username: "omar", displayName: "Some Person", isSample: false, passed: 1, activeAt: day(4) },
        { username: "lena", displayName: "Some Person", isSample: false, passed: 0, activeAt: day(2) },
      ]);
      expect((await learning.lastLearners(realScope, null, "python", 1)).map(({ username }) => username)).toEqual(["nadia"]);
      expect(await learning.lastLearners(realScope, null, "typescript", 10)).toEqual([]);
    });

    it("shows and counts exactly the people whom the reader can see", async () => {
      const { learning, users } = repositories;
      const [visit, otherVisit] = [demoScope(randomUUID()), demoScope(randomUUID())];
      const maya = aUser({ username: "maya-sample", isSample: true });
      await users.saveSamples([maya]);
      await learning.replaceSamples([inCourse(maya, 1)], [passed(maya, "loops", 1)]);
      const people = [
        [realScope, await person(realScope, "real")],
        [realScope, await person(realScope, "hidden", { isPublic: false })],
        [realScope, await person(realScope, "suspended", { status: "suspended" })],
        [visit, await person(visit, "visitor")],
        [otherVisit, await person(otherVisit, "other-visitor")],
      ] as const;
      for (const [index, [scope, user]] of people.entries()) await learning.enroll(scope, inCourse(user, index + 2));

      const seen = async (scope: Scope, readerId: string | null = null) => {
        const found = await learning.lastLearners(scope, readerId, "python", 10);
        expect(await learning.countLearners(scope, readerId)).toEqual(new Map([["python", found.length]]));
        return found.map(({ username }) => username);
      };
      expect(await seen(signedOutScope)).toEqual(["maya-sample"]);
      expect(await seen(visit, people[3][1].id)).toEqual(["visitor", "maya-sample"]);
      expect(await seen(realScope)).toEqual(["real", "maya-sample"]);
      expect(await seen(realScope, people[1][1].id)).toEqual(["hidden", "real", "maya-sample"]);
    });

    it("gets new samples in the place of the old ones, and touches nobody else", async () => {
      const { learning, users } = repositories;
      const maya = aUser({ username: "maya-sample", isSample: true });
      await users.saveSamples([maya]);
      const nadia = await person(realScope, "nadia");
      await learning.enroll(realScope, inCourse(nadia, 1));
      await learning.pass(realScope, passed(nadia, "loops", 1));
      await learning.replaceSamples([inCourse(maya, 1)], [passed(maya, "loops", 1), passed(maya, "lists", 1)]);
      await learning.replaceSamples([inCourse(maya, 2, "typescript")], [passed(maya, "types", 2, "typescript")]);
      expect(await learning.countLearners(realScope, null)).toEqual(new Map([["python", 1], ["typescript", 1]]));
      expect(await learning.passed(maya.id)).toEqual([passed(maya, "types", 2, "typescript")]);
      expect(await learning.passed(nadia.id)).toHaveLength(1);

      await learning.replaceSamples([], []);
      expect(await learning.countLearners(realScope, null)).toEqual(new Map([["python", 1]]));
    });
  });
}
