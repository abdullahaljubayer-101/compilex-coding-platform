import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import { aUser, realScope } from "../../helpers/people.ts";

const now = new Date("2027-01-01T12:00:00.000Z");
const start = { enabledAt: now, step: 100, recoveryCodeHashes: ["one", "two"] };

export function describeTwoFactor(database: () => Database) {
  describe("two-step sign-in", () => {
    let twoFactor: Repositories["twoFactor"];
    const { id } = aUser();
    const other = aUser();

    beforeEach(async () => {
      const { repositories } = database();
      twoFactor = repositories.twoFactor;
      await repositories.users.create(realScope, aUser({ id }));
      await repositories.users.create(realScope, other);
    });

    it("is off until it was started and enabled", async () => {
      expect(await twoFactor.find(id)).toBeNull();
      expect(await twoFactor.enable(id, start)).toBe(false);

      expect(await twoFactor.start(id, "first")).toBe(true);
      expect(await twoFactor.start(id, "second")).toBe(true);
      expect(await twoFactor.find(id)).toEqual({ secretEncrypted: "second", enabledAt: null, lastUsedStep: null });

      expect(await twoFactor.enable(id, start)).toBe(true);
      expect(await twoFactor.find(id)).toEqual({ secretEncrypted: "second", enabledAt: now, lastUsedStep: 100 });
    });

    it("does not lose its secret while it is on", async () => {
      await twoFactor.start(id, "first");
      await twoFactor.enable(id, start);
      expect(await twoFactor.start(id, "second")).toBe(false);
      expect(await twoFactor.enable(id, start)).toBe(false);
      expect(await twoFactor.find(id)).toMatchObject({ secretEncrypted: "first" });
    });

    it("accepts each step once and never an older one", async () => {
      await twoFactor.start(id, "secret");
      await twoFactor.enable(id, start);

      expect(await twoFactor.claimStep(id, 100)).toBe(false);
      const together = await Promise.all([twoFactor.claimStep(id, 101), twoFactor.claimStep(id, 101)]);
      expect(together.filter(Boolean)).toHaveLength(1);
      expect(await twoFactor.claimStep(id, 99)).toBe(false);
    });

    it("accepts each recovery code once, and only from its owner", async () => {
      await twoFactor.start(id, "secret");
      await twoFactor.enable(id, start);

      expect(await twoFactor.countRecoveryCodes(id)).toBe(2);
      expect(await twoFactor.useRecoveryCode(other.id, "one", now)).toBe(false);
      const together = await Promise.all([1, 2].map(() => twoFactor.useRecoveryCode(id, "one", now)));
      expect(together.filter(Boolean)).toHaveLength(1);
      expect(await twoFactor.countRecoveryCodes(id)).toBe(1);
    });

    it("can be removed and set up again with the same codes", async () => {
      await twoFactor.start(id, "secret");
      await twoFactor.enable(id, start);
      await twoFactor.remove(id);

      expect(await twoFactor.find(id)).toBeNull();
      expect(await twoFactor.useRecoveryCode(id, "one", now)).toBe(false);
      await twoFactor.start(id, "secret");
      expect(await twoFactor.enable(id, start)).toBe(true);
    });
  });
}
