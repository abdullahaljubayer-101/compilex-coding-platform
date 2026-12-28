import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import type { Scope } from "../../../src/ports/scope.ts";
import type { NewUser } from "../../../src/ports/user-repository.ts";
import { aUser, demoScope, realScope, signedOutScope } from "../../helpers/people.ts";

const day = (number: number) => new Date(Date.UTC(2027, 0, number));

export function describeRanking(database: () => Database) {
  describe("ranking", () => {
    let repositories: Repositories;
    beforeEach(() => {
      repositories = database().repositories;
    });

    /** Creates a learner with points. Each number is one event, on the first days of January. */
    async function learner(scope: Scope, username: string, amounts: number[] = [], changes: Partial<NewUser> = {}) {
      const user = aUser({ username, ...changes });
      await repositories.users.create(scope, user);
      for (const [index, amount] of amounts.entries()) await earn(scope, user, amount, index + 1);
      return user;
    }
    const earn = (scope: Scope, { id }: NewUser, amount: number, on: number) =>
      repositories.xp.add(scope, { userId: id, reason: "problem_solved", ref: `problem-${on}`, amount, createdAt: day(on) });

    describe("days with a right answer", () => {
      it("are kept once and come back in order, for the people who are asked for", async () => {
        const { activity } = repositories;
        const [nadia, omar, lena] = [await learner(realScope, "nadia"), await learner(realScope, "omar"), await learner(realScope, "lena")];
        await Promise.all(["2027-01-02", "2026-12-31", "2027-01-02", "2027-01-02"].map((date) => activity.add(nadia.id, date)));
        await activity.add(omar.id, "2027-01-05");
        expect(await activity.days([nadia.id, lena.id])).toEqual(new Map([[nadia.id, ["2026-12-31", "2027-01-02"]]]));
        expect(await activity.days([])).toEqual(new Map());
        await expect(activity.add(randomUUID(), "2027-01-01")).rejects.toThrow();
      });
    });

    describe("badges", () => {
      it("are given once and keep their first date, also when many requests arrive at the same moment", async () => {
        const { badges } = repositories;
        const [nadia, omar] = [await learner(realScope, "nadia"), await learner(realScope, "omar")];
        await badges.add(nadia.id, { badge: "streak_7", earnedAt: day(7) });
        await Promise.all([1, 2, 3, 4].map(() => badges.add(nadia.id, { badge: "first_solve", earnedAt: day(1) })));
        await badges.add(nadia.id, { badge: "first_solve", earnedAt: day(9) });
        expect(await badges.list(nadia.id)).toEqual([
          { badge: "first_solve", earnedAt: day(1) },
          { badge: "streak_7", earnedAt: day(7) },
        ]);
        expect(await badges.list(omar.id)).toEqual([]);
      });
    });

    describe("a locked person", () => {
      it("makes transactions wait, so each one knows what the one before did", async () => {
        const nadia = await learner(realScope, "nadia");
        const seen = await Promise.all(
          Array.from({ length: 8 }, (_, index) =>
            database().transaction(async (own) => {
              await own.users.lock(nadia.id);
              const before = (await own.xp.list(nadia.id)).length;
              await own.xp.add(realScope, { userId: nadia.id, reason: "problem_solved", ref: `problem-${index}`, amount: 50, createdAt: day(1) });
              return before;
            }),
          ),
        );
        expect(seen.toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      });
    });

    describe("the place of a person", () => {
      it("is shared by people with the same points, and the next one comes after all of them", async () => {
        const { ranking } = repositories;
        const [first, second, alsoSecond, fourth, without] = [
          await learner(realScope, "first", [150, 150]),
          await learner(realScope, "second", [100, 50]),
          await learner(realScope, "also-second", [150]),
          await learner(realScope, "fourth", [50]),
          await learner(realScope, "without"),
        ];
        const placeOf = async ({ id }: NewUser) => ranking.place(realScope, null, id);
        expect(await placeOf(first)).toEqual({ xp: 300, rank: 1, people: 4 });
        expect(await placeOf(second)).toEqual({ xp: 150, rank: 2, people: 4 });
        expect(await placeOf(alsoSecond)).toEqual({ xp: 150, rank: 2, people: 4 });
        expect(await placeOf(fourth)).toEqual({ xp: 50, rank: 4, people: 4 });
        expect(await placeOf(without)).toEqual({ xp: 0, rank: null, people: 4 });
      });

      it("does not exist for employers, admins, hidden, suspended and unknown people, and they take no place", async () => {
        const { ranking } = repositories;
        const nadia = await learner(realScope, "nadia", [50]);
        const others = [
          // Somebody can have points from the time before the role changed.
          await learner(realScope, "employer", [100], { role: "employer" }),
          await learner(realScope, "admin", [100], { role: "admin" }),
          await learner(realScope, "suspended", [100], { status: "suspended" }),
          await learner(realScope, "hidden", [100], { isPublic: false }),
        ];
        for (const { id } of [...others, aUser()]) expect(await ranking.place(realScope, nadia.id, id)).toBeNull();
        expect(await ranking.place(realScope, nadia.id, nadia.id)).toEqual({ xp: 50, rank: 1, people: 1 });
        // A hidden person still sees the own place.
        const hidden = others[3]!.id;
        expect(await ranking.place(realScope, hidden, hidden)).toEqual({ xp: 100, rank: 1, people: 2 });
      });

      it("is counted among the people whom the reader can see, and among nobody else", async () => {
        const { users, xp, ranking } = repositories;
        const visit = randomUUID();
        const maya = aUser({ username: "maya-sample", isSample: true });
        await users.saveSamples([maya]);
        await xp.replaceSamples([{ userId: maya.id, reason: "problem_solved", ref: "problem-1", amount: 10, createdAt: day(1) }]);
        const real = await learner(realScope, "real", [50]);
        const visitor = await learner(demoScope(visit), "visitor", [100]);
        const otherVisitor = await learner(demoScope(randomUUID()), "other-visitor", [150]);

        expect(await ranking.place(signedOutScope, null, maya.id)).toEqual({ xp: 10, rank: 1, people: 1 });
        expect(await ranking.place(realScope, real.id, maya.id)).toEqual({ xp: 10, rank: 2, people: 2 });
        expect(await ranking.place(demoScope(visit), visitor.id, maya.id)).toEqual({ xp: 10, rank: 2, people: 2 });
        for (const { id } of [real, otherVisitor]) expect(await ranking.place(demoScope(visit), visitor.id, id)).toBeNull();
        for (const { id } of [visitor, otherVisitor]) expect(await ranking.place(realScope, real.id, id)).toBeNull();
      });
    });
  });
}
