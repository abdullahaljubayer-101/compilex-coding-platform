import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import type { Board } from "../../../src/ports/ranking-repository.ts";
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

    const followers = async (scope: Scope, readerId: string | null, { id }: NewUser) =>
      Object.values(await repositories.follows.count(scope, readerId, id));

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

    describe("a board", () => {
      const everything = { readerId: null, from: null, among: null, limit: 10, offset: 0 };
      const short = ({ entries }: Board) => entries.map(({ username, rank, xp }) => [username, rank, xp]);

      it("puts the best first, and with the same points the one who had them first", async () => {
        const { ranking } = repositories;
        await learner(realScope, "late", [50, 50, 50]);
        await learner(realScope, "early", [150]);
        await learner(realScope, "best", [100, 100]);
        await learner(realScope, "last", [50]);
        await learner(realScope, "nothing");
        const board = await ranking.board(realScope, everything);
        expect(short(board)).toEqual([["best", 1, 200], ["early", 2, 150], ["late", 2, 150], ["last", 4, 50]]);
        expect(board).toMatchObject({ own: null, total: 4 });
      });

      it("counts only points and solved problems from a moment on, and knows the places before and now", async () => {
        const { ranking, xp } = repositories;
        const nadia = await learner(realScope, "nadia", [50, 50, 50, 100]);
        await learner(realScope, "omar", [200]);
        await learner(realScope, "lena", [10, 10]);
        const fresh = await learner(realScope, "fresh");
        await earn(realScope, fresh, 100, 5);
        await xp.add(realScope, { userId: fresh.id, reason: "weekly_bonus", ref: "problem-5", amount: 50, createdAt: day(5) });

        // Day 3 itself counts.
        const board = await ranking.board(realScope, { ...everything, from: day(3) });
        expect(board.total).toBe(2);
        expect(board.entries).toEqual([
          expect.objectContaining({ username: "nadia", xp: 150, solved: 2, rank: 1, totalXp: 250, totalRank: 1, rankBefore: 2 }),
          expect.objectContaining({ username: "fresh", xp: 150, solved: 1, rank: 1, totalXp: 150, totalRank: 3, rankBefore: null }),
        ]);
        expect((await ranking.board(realScope, { ...everything, from: day(20), readerId: nadia.id }))).toEqual({ entries: [], own: null, total: 0 });
      });

      it("has pages, and always tells the place of the reader", async () => {
        const { ranking } = repositories;
        const people = [];
        for (const number of [5, 4, 3, 2, 1]) people.push(await learner(realScope, `person-${number}`, [number * 10]));
        const readerId = people[4]!.id;
        const page = (offset: number) => ranking.board(realScope, { ...everything, readerId, limit: 2, offset });
        const [first, second, third, none] = [await page(0), await page(2), await page(4), await page(6)];
        expect(short(first)).toEqual([["person-5", 1, 50], ["person-4", 2, 40]]);
        expect(short(second)).toEqual([["person-3", 3, 30], ["person-2", 4, 20]]);
        expect(short(third)).toEqual([["person-1", 5, 10]]);
        expect(short(none)).toEqual([]);
        for (const { own, total } of [first, second, third, none]) {
          expect(total).toBe(5);
          expect(own).toMatchObject({ username: "person-1", rank: 5 });
        }
      });

      it("can compare a few people only, and then lists those without points too", async () => {
        const { ranking } = repositories;
        const nadia = await learner(realScope, "nadia");
        const omar = await learner(realScope, "omar", [50]);
        const hidden = await learner(realScope, "hidden", [100], { isPublic: false });
        await learner(realScope, "stranger", [100]);
        const among = [nadia.id, omar.id, hidden.id];
        const board = await ranking.board(realScope, { ...everything, readerId: nadia.id, among });
        expect(short(board)).toEqual([["omar", 1, 50], ["nadia", null, 0]]);
        expect(board).toMatchObject({ total: 2, own: { username: "nadia", rank: null } });
        expect(await ranking.board(realScope, { ...everything, among: [] })).toEqual({ entries: [], own: null, total: 0 });
      });

      it("shows exactly the people whom the reader can see", async () => {
        const { users, xp, ranking } = repositories;
        const [visit, otherVisit] = [demoScope(randomUUID()), demoScope(randomUUID())];
        const maya = aUser({ username: "maya-sample", isSample: true });
        await users.saveSamples([maya]);
        await xp.replaceSamples([{ userId: maya.id, reason: "lesson_quiz", ref: "one", amount: 10, createdAt: day(1) }]);
        await learner(realScope, "real", [40]);
        const hidden = await learner(realScope, "hidden", [50], { isPublic: false });
        await learner(realScope, "suspended", [60], { status: "suspended" });
        await learner(realScope, "boss", [70], { role: "employer" });
        const visitor = await learner(visit, "visitor", [20]);
        await learner(otherVisit, "other-visitor", [30]);
        const names = async (scope: Scope, readerId: string | null = null) =>
          (await ranking.board(scope, { ...everything, readerId })).entries.map(({ username }) => username);
        expect(await names(signedOutScope)).toEqual(["maya-sample"]);
        expect(await names(visit, visitor.id)).toEqual(["visitor", "maya-sample"]);
        expect(await names(realScope)).toEqual(["real", "maya-sample"]);
        expect(await names(realScope, hidden.id)).toEqual(["hidden", "real", "maya-sample"]);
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

    describe("follows", () => {
      it("are kept once, can be taken back, and end when one of the two is gone", async () => {
        const { follows, users } = repositories;
        const [nadia, omar, lena] = [await learner(realScope, "nadia"), await learner(realScope, "omar"), await learner(realScope, "lena")];
        await Promise.all([1, 2, 3].map(() => follows.add(nadia.id, omar.id, day(1))));
        await follows.add(omar.id, nadia.id, day(1));
        await follows.add(lena.id, omar.id, day(1));
        expect(await followers(realScope, null, omar)).toEqual([2, 1]);
        expect(await follows.followedBy(realScope, nadia.id)).toEqual([omar.id]);

        await follows.remove(nadia.id, omar.id);
        await follows.remove(nadia.id, omar.id);
        expect(await followers(realScope, null, omar)).toEqual([1, 1]);
        expect(await follows.followedBy(realScope, nadia.id)).toEqual([]);

        await users.remove(realScope, lena.id);
        expect(await followers(realScope, null, omar)).toEqual([0, 1]);
        await users.remove(realScope, nadia.id);
        expect(await followers(realScope, null, omar)).toEqual([0, 0]);
        await expect(follows.add(omar.id, nadia.id, day(1))).rejects.toThrow();
      });

      it("show nobody who is hidden or suspended, and nobody but the reader when that is the reader", async () => {
        const { follows } = repositories;
        const omar = await learner(realScope, "omar");
        const hidden = await learner(realScope, "hidden", [], { isPublic: false });
        const suspended = await learner(realScope, "suspended", [], { status: "suspended" });
        const employer = await learner(realScope, "employer", [], { role: "employer" });
        for (const { id } of [hidden, suspended]) {
          await follows.add(id, omar.id, day(1));
          await follows.add(omar.id, id, day(1));
        }
        await follows.add(omar.id, employer.id, day(1));
        expect(await followers(realScope, null, omar)).toEqual([0, 1]);
        expect(await followers(realScope, hidden.id, omar)).toEqual([1, 2]);
        expect(await follows.followedBy(realScope, omar.id)).toEqual([]);
        expect(await follows.followedBy(realScope, hidden.id)).toEqual([omar.id]);
      });

      it("of real people, sample people and demo visits are counted apart", async () => {
        const { users, follows } = repositories;
        const [visit, otherVisit] = [demoScope(randomUUID()), demoScope(randomUUID())];
        const [maya, leo] = [aUser({ username: "maya-sample" }), aUser({ username: "leo-sample" })];
        await users.saveSamples([maya, leo]);
        const [nadia, omar] = [await learner(realScope, "nadia"), await learner(realScope, "omar")];
        const [visitor, otherVisitor] = [await learner(visit, "visitor"), await learner(otherVisit, "visitor")];
        for (const { id } of [leo, nadia, omar, visitor, otherVisitor]) await follows.add(id, maya.id, day(1));

        expect(await followers(signedOutScope, null, maya)).toEqual([1, 0]);
        expect(await followers(visit, visitor.id, maya)).toEqual([2, 0]);
        expect(await followers(realScope, nadia.id, maya)).toEqual([3, 0]);
        expect(await follows.followedBy(visit, visitor.id)).toEqual([maya.id]);
      });
    });

    describe("new days, badges and follows of the sample people", () => {
      it("replace the old ones and touch nothing of real people, also not whom they follow", async () => {
        const { users, activity, badges, follows } = repositories;
        const [maya, leo] = [aUser({ username: "maya-sample" }), aUser({ username: "leo-sample" })];
        await users.saveSamples([maya, leo]);
        const nadia = await learner(realScope, "nadia");
        await follows.add(nadia.id, maya.id, day(1));
        await activity.add(nadia.id, "2027-01-01");
        await badges.add(nadia.id, { badge: "first_solve", earnedAt: day(1) });

        for (const number of [1, 2]) {
          await activity.replaceSamples([{ userId: maya.id, day: `2027-01-0${number}` }]);
          await badges.replaceSamples([{ userId: maya.id, badge: number === 1 ? "streak_7" : "xp_1000", earnedAt: day(number) }]);
          await follows.replaceSamples([{ followerId: number === 1 ? maya.id : leo.id, followedId: number === 1 ? leo.id : maya.id, createdAt: day(1) }]);
        }
        expect(await activity.days([maya.id, nadia.id])).toEqual(new Map([[maya.id, ["2027-01-02"]], [nadia.id, ["2027-01-01"]]]));
        expect(await badges.list(maya.id)).toEqual([{ badge: "xp_1000", earnedAt: day(2) }]);
        expect(await badges.list(nadia.id)).toHaveLength(1);
        expect(await followers(signedOutScope, null, maya)).toEqual([1, 0]);
        expect(await followers(realScope, null, maya)).toEqual([2, 0]);

        await activity.replaceSamples([]);
        await badges.replaceSamples([]);
        await follows.replaceSamples([]);
        expect(await activity.days([maya.id, nadia.id])).toEqual(new Map([[nadia.id, ["2027-01-01"]]]));
        expect(await followers(realScope, null, maya)).toEqual([1, 0]);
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
