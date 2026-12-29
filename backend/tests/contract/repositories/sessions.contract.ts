import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import type { Session } from "../../../src/ports/session-repository.ts";
import { aUser, realScope } from "../../helpers/people.ts";

const at = (minutes: number) => new Date(Date.UTC(2027, 0, 1, 12, minutes));

export function describeSessions(database: () => Database) {
  describe("sessions", () => {
    let repositories: Repositories;
    const user = aUser();
    const other = aUser();

    beforeEach(async () => {
      repositories = database().repositories;
      await repositories.users.create(realScope, user);
      await repositories.users.create(realScope, other);
    });

    const aSession = (tokenHash: string, changes: Partial<Session> = {}): Session => ({
      tokenHash,
      userId: user.id,
      state: "active",
      createdAt: at(0),
      lastUsedAt: at(0),
      expiresAt: at(30),
      deviceLabel: "Chrome on Android",
      ...changes,
    });

    it("are read together with their user until they expire", async () => {
      const { sessions } = repositories;
      await sessions.create(aSession("a"));

      expect(await sessions.find("a", at(29))).toEqual({
        session: aSession("a"),
        user: { ...user, workspaceId: "live" },
        hasTwoStep: false,
      });
      expect(await sessions.find("a", at(30))).toBeNull();
      expect(await sessions.find("b", at(1))).toBeNull();
    });

    it("know whether two-step sign-in is on, and not only started", async () => {
      const { sessions, twoFactor } = repositories;
      await sessions.create(aSession("a", { state: "pending_second_step" }));
      await twoFactor.start(user.id, "secret");
      expect(await sessions.find("a", at(1))).toMatchObject({ hasTwoStep: false });

      await twoFactor.enable(user.id, { enabledAt: at(1), step: 5, recoveryCodeHashes: ["x"] });
      expect(await sessions.find("a", at(1))).toMatchObject({
        hasTwoStep: true,
        session: { state: "pending_second_step" },
      });
    });

    it("can be prolonged and are listed with the last used first", async () => {
      const { sessions } = repositories;
      await sessions.create(aSession("a"));
      await sessions.create(aSession("b"));
      await sessions.create(aSession("over", { expiresAt: at(1) }));
      await sessions.create(aSession("someone-else", { userId: other.id }));
      await sessions.prolong("b", { lastUsedAt: at(10), expiresAt: at(60) });

      expect((await sessions.list(user.id, at(5))).map(({ tokenHash }) => tokenHash)).toEqual(["b", "a"]);
      expect(await sessions.find("b", at(45))).toMatchObject({ session: { lastUsedAt: at(10), expiresAt: at(60) } });
    });

    it("can be removed one by one, all but one, or all, and never those of someone else", async () => {
      const { sessions } = repositories;
      for (const token of ["a", "b", "c", "d"]) await sessions.create(aSession(token));
      await sessions.create(aSession("someone-else", { userId: other.id }));

      expect(await Promise.all([sessions.remove("d"), sessions.remove("d")])).toContain(false);
      expect(await sessions.removeOthers(user.id, "a")).toBe(2);
      expect(await sessions.find("a", at(1))).not.toBeNull();
      expect(await sessions.removeOthers(user.id, null)).toBe(1);
      expect(await sessions.find("someone-else", at(1))).not.toBeNull();
    });

    it("stay at a number, and the ones that were not used for the longest time go first", async () => {
      const { sessions } = repositories;
      for (const [index, token] of ["b", "c", "a"].entries()) await sessions.create(aSession(token, { lastUsedAt: at(index) }));
      await sessions.create(aSession("pending", { state: "pending_second_step" }));
      await sessions.create(aSession("someone-else", { userId: other.id }));

      await sessions.keepNewest(user.id, "active", 2);
      expect((await sessions.list(user.id, at(5))).map(({ tokenHash }) => tokenHash)).toEqual(["a", "c", "pending"]);
      await sessions.keepNewest(user.id, "active", 2);
      expect(await sessions.list(user.id, at(5))).toHaveLength(3);
      expect(await sessions.find("someone-else", at(1))).not.toBeNull();
    });

    it("disappear when they are over or when their user is removed", async () => {
      const { sessions, users } = repositories;
      await sessions.create(aSession("over", { expiresAt: at(1) }));
      await sessions.create(aSession("a"));
      await sessions.create(aSession("someone-else", { userId: other.id }));

      expect(await sessions.removeExpired(at(1))).toBe(1);
      await users.remove(realScope, user.id);
      expect(await sessions.find("a", at(1))).toBeNull();
      expect(await sessions.find("someone-else", at(1))).not.toBeNull();
    });
  });
}
