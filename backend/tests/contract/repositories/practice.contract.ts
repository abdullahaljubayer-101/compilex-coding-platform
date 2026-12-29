import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import { aSubmission, aUser, demoScope, realScope, signedOutScope } from "../../helpers/people.ts";

const day = (number: number) => new Date(Date.UTC(2027, 0, number));

export function describePractice(database: () => Database) {
  describe("practice", () => {
    let repositories: Repositories;
    const [nadia, omar] = [aUser({ username: "nadia" }), aUser({ username: "omar" })];
    beforeEach(async () => {
      repositories = database().repositories;
      for (const user of [nadia, omar]) await repositories.users.create(realScope, user);
    });

    describe("submissions", () => {
      it("come back exactly as they were saved, but only to their owner", async () => {
        const { submissions } = repositories;
        const submission = aSubmission(nadia, { code: "print('\"ü\\')\n" });
        expect(await submissions.save(realScope, submission)).toBe(submission.id);
        expect(await submissions.find(nadia.id, submission.id)).toEqual(submission);
        expect(await submissions.find(omar.id, submission.id)).toBeNull();
        expect(await submissions.find(nadia.id, randomUUID())).toBeNull();
        expect(await submissions.list(omar.id, "two-sum", 10)).toEqual([]);
      });

      it("are listed newest first, without the code", async () => {
        const { submissions } = repositories;
        const [first, second, third] = [1, 2, 3].map((number) => aSubmission(nadia, { createdAt: day(number) }));
        for (const submission of [second!, third!, first!, aSubmission(nadia, { problemSlug: "three-sum" })]) {
          await submissions.save(realScope, submission);
        }
        const { id, language, verdict, passed, total, createdAt } = third!;
        expect(await submissions.list(nadia.id, "two-sum", 2)).toEqual([
          { id, language, verdict, passed, total, createdAt },
          expect.objectContaining({ id: second!.id }),
        ]);
      });

      it("keep one entry for the same code, and an accepted one stays as it is", async () => {
        const { submissions } = repositories;
        const wrong = aSubmission(nadia, { codeHash: "same", verdict: "wrong_answer", passed: 3 });
        await submissions.save(realScope, wrong);
        const right = aSubmission(nadia, { codeHash: "same", createdAt: day(2) });
        expect(await submissions.save(realScope, right)).toBe(wrong.id);
        expect(await submissions.find(nadia.id, wrong.id)).toEqual({ ...right, id: wrong.id });

        const later = aSubmission(nadia, { codeHash: "same", verdict: "time_limit", passed: 1, createdAt: day(3) });
        expect(await submissions.save(realScope, later)).toBe(wrong.id);
        expect(await submissions.find(nadia.id, wrong.id)).toEqual({ ...right, id: wrong.id });
        expect(await submissions.list(nadia.id, "two-sum", 10)).toHaveLength(1);

        // The same code of another person has nothing to do with it.
        expect(await submissions.save(realScope, aSubmission(omar, { id: later.id, codeHash: "same" }))).toBe(later.id);
      });

      it("keep one entry when the same code arrives several times at the same moment", async () => {
        const { submissions } = repositories;
        const ids = await Promise.all(
          [1, 2, 3, 4, 5].map(() => submissions.save(realScope, aSubmission(nadia, { codeHash: "same" }))),
        );
        expect(new Set(ids).size).toBe(1);
        expect(await submissions.list(nadia.id, "two-sum", 10)).toHaveLength(1);
      });

      it("tell what a person has tried and solved", async () => {
        const { submissions } = repositories;
        await submissions.save(realScope, aSubmission(nadia, { verdict: "wrong_answer" }));
        await submissions.save(realScope, aSubmission(nadia));
        await submissions.save(realScope, aSubmission(nadia, { problemSlug: "three-sum", verdict: "runtime_error" }));
        await submissions.save(realScope, aSubmission(omar, { problemSlug: "three-sum" }));
        const progress = await submissions.progress(nadia.id);
        expect(progress.toSorted((a, b) => (a.problemSlug < b.problemSlug ? -1 : 1))).toEqual([
          { problemSlug: "three-sum", isSolved: false },
          { problemSlug: "two-sum", isSolved: true },
        ]);
      });

      it("are read oldest first when only the right ones count", async () => {
        const { submissions } = repositories;
        const first = aSubmission(nadia, { problemSlug: "three-sum", language: "c", createdAt: day(1) });
        for (const submission of [aSubmission(nadia, { createdAt: day(2) }), first, aSubmission(nadia, { verdict: "time_limit" }), aSubmission(omar)]) {
          await submissions.save(realScope, submission);
        }
        expect(await submissions.accepted(nadia.id)).toEqual([
          { problemSlug: "three-sum", language: "c", createdAt: day(1) },
          { problemSlug: "two-sum", language: "python", createdAt: day(2) },
        ]);
      });

      it("give back the accepted code of one person for one problem, to compare new code with it", async () => {
        const { submissions } = repositories;
        for (const submission of [
          aSubmission(nadia, { code: "one" }),
          aSubmission(nadia, { code: "two", language: "c" }),
          aSubmission(nadia, { code: "wrong", verdict: "wrong_answer" }),
          aSubmission(nadia, { code: "other problem", problemSlug: "three-sum" }),
          aSubmission(omar, { code: "other person" }),
        ]) {
          await submissions.save(realScope, submission);
        }
        expect((await submissions.acceptedCode(nadia.id, "two-sum")).toSorted()).toEqual(["one", "two"]);
        expect(await submissions.acceptedCode(omar.id, "three-sum")).toEqual([]);
      });

      it("disappear with their owner, like everything else of the practice pages", async () => {
        const { users, submissions, drafts, bookmarks, xp, activity, badges } = repositories;
        const submission = aSubmission(nadia);
        await submissions.save(realScope, submission);
        await drafts.save(nadia.id, "two-sum", { language: "c", code: "x", updatedAt: day(1) });
        await bookmarks.add(nadia.id, "problem", "two-sum", day(1));
        await xp.add(realScope, { userId: nadia.id, reason: "problem_solved", ref: "two-sum", amount: 50, createdAt: day(1) });
        await activity.add(nadia.id, "2027-01-01");
        await badges.add(nadia.id, { badge: "first_solve", earnedAt: day(1) });
        await users.remove(realScope, nadia.id);

        expect(await activity.days([nadia.id])).toEqual(new Map());
        expect(await badges.list(nadia.id)).toEqual([]);
        expect(await submissions.find(nadia.id, submission.id)).toBeNull();
        expect(await submissions.countSolvers(realScope)).toEqual(new Map());
        expect(await drafts.list(nadia.id, "two-sum")).toEqual([]);
        expect(await bookmarks.list(nadia.id, "problem")).toEqual([]);
        expect(await xp.total(nadia.id)).toBe(0);
        await expect(submissions.save(realScope, submission)).rejects.toThrow();
      });
    });

    describe("points", () => {
      const solved = { userId: nadia.id, reason: "problem_solved", ref: "two-sum", amount: 50, createdAt: day(1) } as const;

      it("are given once, also when many requests arrive at the same moment", async () => {
        const { xp } = repositories;
        const answers = await Promise.all(Array.from({ length: 10 }, () => xp.add(realScope, solved)));
        expect(answers.filter(Boolean)).toHaveLength(1);
        expect(await xp.total(nadia.id)).toBe(50);
        expect(await xp.has(nadia.id, "problem_solved", "two-sum")).toBe(true);
        expect(await xp.has(nadia.id, "weekly_bonus", "two-sum")).toBe(false);

        expect(await xp.add(realScope, { ...solved, reason: "weekly_bonus" })).toBe(true);
        expect(await xp.add(realScope, { ...solved, ref: "three-sum", amount: 100 })).toBe(true);
        expect(await xp.total(nadia.id)).toBe(200);
        expect(await xp.total(omar.id)).toBe(0);
        expect((await xp.list(nadia.id)).map(({ amount }) => amount).toSorted()).toEqual([100, 50, 50]);
        expect(await xp.list(omar.id)).toEqual([]);
      });

      it("are given once by transactions that overlap", async () => {
        const answers = await Promise.all(
          [1, 2, 3, 4].map(() =>
            database().transaction(async (own) => {
              await own.submissions.save(realScope, aSubmission(nadia));
              return own.xp.add(realScope, solved);
            }),
          ),
        );
        expect(answers.filter(Boolean)).toHaveLength(1);
        expect(await repositories.xp.total(nadia.id)).toBe(50);
      });

      it("can be counted from a moment on", async () => {
        const { xp } = repositories;
        await xp.add(realScope, { ...solved, createdAt: day(4) });
        await xp.add(realScope, { ...solved, userId: omar.id, createdAt: day(3) });
        expect(await xp.count(realScope, "problem_solved", "two-sum", day(3))).toBe(2);
        expect(await xp.count(realScope, "problem_solved", "two-sum", day(4))).toBe(1);
        expect(await xp.count(realScope, "problem_solved", "three-sum", day(1))).toBe(0);
      });
    });

    describe("drafts and bookmarks", () => {
      it("keep the newest code for each problem and language, for the owner only", async () => {
        const { drafts } = repositories;
        await drafts.save(nadia.id, "two-sum", { language: "c", code: "one", updatedAt: day(1) });
        await drafts.save(nadia.id, "two-sum", { language: "python", code: "two", updatedAt: day(2) });
        await drafts.save(nadia.id, "two-sum", { language: "c", code: "three", updatedAt: day(3) });
        await drafts.save(nadia.id, "three-sum", { language: "c", code: "other", updatedAt: day(3) });
        expect(await drafts.list(nadia.id, "two-sum")).toEqual([
          { language: "c", code: "three", updatedAt: day(3) },
          { language: "python", code: "two", updatedAt: day(2) },
        ]);
        expect(await drafts.list(omar.id, "two-sum")).toEqual([]);

        await drafts.remove(omar.id, "two-sum", "c");
        await drafts.remove(nadia.id, "two-sum", "python");
        expect((await drafts.list(nadia.id, "two-sum")).map(({ language }) => language)).toEqual(["c"]);
      });

      it("know how large all drafts of a person are together, without the one that is saved next", async () => {
        const { drafts } = repositories;
        expect(await drafts.sizeOfOthers(nadia.id, "two-sum", "c")).toBe(0);
        await drafts.save(nadia.id, "two-sum", { language: "c", code: "12345", updatedAt: day(1) });
        await drafts.save(nadia.id, "two-sum", { language: "python", code: "é", updatedAt: day(1) });
        await drafts.save(nadia.id, "three-sum", { language: "c", code: "123", updatedAt: day(1) });
        await drafts.save(omar.id, "two-sum", { language: "c", code: "1234567", updatedAt: day(1) });
        expect(await drafts.sizeOfOthers(nadia.id, "two-sum", "c")).toBe(5);
        expect(await drafts.sizeOfOthers(nadia.id, "three-sum", "java")).toBe(10);
      });

      it("mark something once, for the owner only", async () => {
        const { bookmarks } = repositories;
        await bookmarks.add(nadia.id, "problem", "two-sum", day(1));
        await bookmarks.add(nadia.id, "problem", "three-sum", day(2));
        await Promise.all([1, 2, 3].map(() => bookmarks.add(nadia.id, "problem", "two-sum", day(3))));
        expect(await bookmarks.list(nadia.id, "problem")).toEqual(["three-sum", "two-sum"]);
        expect(await bookmarks.list(omar.id, "problem")).toEqual([]);
        expect(await bookmarks.list(nadia.id, "course")).toEqual([]);

        await bookmarks.remove(omar.id, "problem", "two-sum");
        await bookmarks.remove(nadia.id, "problem", "three-sum");
        expect(await bookmarks.list(nadia.id, "problem")).toEqual(["two-sum"]);
      });
    });

    describe("weekly challenges", () => {
      it("are written down once for each week", async () => {
        const { weeklyChallenges } = repositories;
        const week = (weekStart: string, problemSlug: string) => ({ weekStart, problemSlug, bonusXp: 50 });
        const answers = await Promise.all(
          ["two-sum", "three-sum", "linked-list"].map((slug) => weeklyChallenges.save(week("2027-01-04", slug))),
        );
        expect(new Set(answers.map(({ problemSlug }) => problemSlug)).size).toBe(1);
        await weeklyChallenges.save(week("2027-01-11", "linked-list"));
        expect(await weeklyChallenges.list(1)).toEqual([week("2027-01-11", "linked-list")]);
        expect(await weeklyChallenges.list(10)).toHaveLength(2);
      });
    });

    describe("what people see of each other", () => {
      const visit = randomUUID();
      const visitor = aUser({ username: "visitor" });
      const otherVisitor = aUser({ username: "other-visitor" });
      const maya = aUser({ username: "maya-sample", isSample: true });
      const hidden = aUser({ username: "hidden", isPublic: false });
      const suspended = aUser({ username: "suspended", status: "suspended" });

      beforeEach(async () => {
        const { users, submissions, xp } = repositories;
        await users.create(realScope, hidden);
        await users.create(realScope, suspended);
        await users.create(demoScope(visit), visitor);
        const otherScope = demoScope(randomUUID());
        await users.create(otherScope, otherVisitor);
        await users.saveSamples([maya]);

        const people = [
          [realScope, nadia, 2],
          [realScope, hidden, 3],
          [realScope, suspended, 4],
          [demoScope(visit), visitor, 5],
          [otherScope, otherVisitor, 6],
        ] as const;
        for (const [scope, user, number] of people) {
          await submissions.save(scope, aSubmission(user, { createdAt: day(number) }));
          // A second right answer must neither count twice nor look like a new success.
          await submissions.save(scope, aSubmission(user, { createdAt: day(number + 10) }));
          await xp.add(scope, { userId: user.id, reason: "weekly_bonus", ref: "two-sum", amount: 50, createdAt: day(number) });
        }
        await submissions.save(realScope, aSubmission(omar, { verdict: "wrong_answer" }));
        await submissions.replaceSamples([aSubmission(maya, { code: "", createdAt: day(1) })]);
        await xp.replaceSamples([{ userId: maya.id, reason: "weekly_bonus", ref: "two-sum", amount: 50, createdAt: day(1) }]);
      });

      it.each([
        ["a signed-out visitor", signedOutScope, 1, [["maya-sample", 1]]],
        ["a demo visitor", demoScope(visit), 2, [["visitor", 5], ["maya-sample", 1]]],
        ["a real account", realScope, 4, [["nadia", 2], ["maya-sample", 1]]],
      ] as const)("%s sees exactly their own world, also in every count", async (_who, scope, count, solvers) => {
        const { submissions, xp } = repositories;
        expect(await submissions.countSolvers(scope)).toEqual(new Map([["two-sum", count]]));
        expect(await xp.count(scope, "weekly_bonus", "two-sum", day(1))).toBe(count);
        const found = await submissions.lastSolvers(scope, "two-sum", 10);
        expect(found.map(({ username, solvedAt }) => [username, solvedAt.getUTCDate()])).toEqual(solvers);
        expect(await submissions.lastSolvers(scope, "two-sum", 1)).toHaveLength(1);
        expect(await submissions.lastSolvers(scope, "three-sum", 10)).toEqual([]);
      });

      it("a signed-out visitor cannot hand in anything", async () => {
        const { submissions, xp } = repositories;
        await expect(submissions.save(signedOutScope, aSubmission(nadia))).rejects.toThrow();
        const event = { userId: nadia.id, reason: "problem_solved", ref: "x", amount: 50, createdAt: day(1) } as const;
        await expect(xp.add(signedOutScope, event)).rejects.toThrow();
      });

      it("new sample history replaces the old one and touches nobody else", async () => {
        const { submissions, xp } = repositories;
        await submissions.replaceSamples([aSubmission(maya, { problemSlug: "three-sum", code: "" })]);
        await xp.replaceSamples([{ userId: maya.id, reason: "problem_solved", ref: "three-sum", amount: 100, createdAt: day(1) }]);
        expect(await submissions.countSolvers(signedOutScope)).toEqual(new Map([["three-sum", 1]]));
        expect((await submissions.countSolvers(realScope)).get("two-sum")).toBe(3);
        expect(await xp.total(maya.id)).toBe(100);
        expect(await xp.total(nadia.id)).toBe(50);

        await submissions.replaceSamples([]);
        await xp.replaceSamples([]);
        expect(await submissions.countSolvers(signedOutScope)).toEqual(new Map());
      });
    });
  });
}
