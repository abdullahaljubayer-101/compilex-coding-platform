import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";

const at = (minutes: number) => new Date(Date.UTC(2027, 0, 1, 12, minutes));

export function describeChallenges(database: () => Database) {
  describe("email codes", () => {
    let challenges: Repositories["challenges"];
    let id: string;
    const challenge = {
      purpose: "sign-in" as const,
      codeHash: "hash",
      detailsEncrypted: "details",
      createdAt: at(0),
      expiresAt: at(10),
    };
    const limits = { now: at(1), maxTries: 3 };

    beforeEach(async () => {
      challenges = database().repositories.challenges;
      id = randomUUID();
      await challenges.create({ ...challenge, id });
    });

    it("come back with the number of tries", async () => {
      expect(await challenges.claimTry(id, "sign-in", limits)).toEqual({ ...challenge, id, tries: 1, usedAt: null });
      expect(await challenges.claimTry(id, "sign-in", limits)).toMatchObject({ tries: 2 });
    });

    it("are refused for another purpose, after the end and when they are unknown", async () => {
      expect(await challenges.claimTry(id, "reset", limits)).toBeNull();
      expect(await challenges.claimTry(id, "sign-in", { ...limits, now: at(10) })).toBeNull();
      expect(await challenges.claimTry(randomUUID(), "sign-in", limits)).toBeNull();
    });

    it("stop after the last try, also when many tries arrive together", async () => {
      const answers = await Promise.all(Array.from({ length: 10 }, () => challenges.claimTry(id, "sign-in", limits)));
      expect(answers.filter((answer) => answer !== null)).toHaveLength(3);
    });

    it("can be used by exactly one caller and never again", async () => {
      expect((await Promise.all([1, 2, 3].map(() => challenges.use(id, at(1))))).filter(Boolean)).toHaveLength(1);
      expect(await challenges.claimTry(id, "sign-in", limits)).toBeNull();
    });

    it("cannot be used after the end", async () => {
      expect(await challenges.use(id, at(10))).toBe(false);
    });

    it("can get more time and new tries", async () => {
      for (let count = 0; count < 3; count++) await challenges.claimTry(id, "sign-in", limits);
      await challenges.allowMoreTime(id, at(20));
      expect(await challenges.claimTry(id, "sign-in", { ...limits, now: at(15) })).toMatchObject({ tries: 1 });
    });

    it("can be given back by the caller who used them, and then work once more", async () => {
      for (let count = 0; count < 3; count++) await challenges.claimTry(id, "sign-in", limits);
      expect(await challenges.use(id, at(1))).toBe(true);
      await challenges.giveBack(id, at(20));
      expect(await challenges.claimTry(id, "sign-in", { ...limits, now: at(15) })).toMatchObject({ tries: 1, usedAt: null });
      expect((await Promise.all([1, 2, 3].map(() => challenges.use(id, at(15))))).filter(Boolean)).toHaveLength(1);
    });

    it("are deleted when they are over", async () => {
      await challenges.create({ ...challenge, id: randomUUID(), expiresAt: at(30) });
      expect(await challenges.removeExpired(at(10))).toBe(1);
      expect(await challenges.removeExpired(at(10))).toBe(0);
    });
  });
}
