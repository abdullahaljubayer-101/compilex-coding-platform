import { beforeEach, describe, expect, it } from "vitest";
import type { AuthProvider } from "../../src/ports/auth-provider.ts";

const email = "nadia@example.com";

/** What every login service must do. `create` gives one that knows nobody yet. */
export function describeAuthProvider(name: string, create: () => Promise<AuthProvider>) {
  describe(`${name} keeps the login contract`, () => {
    let auth: AuthProvider;
    beforeEach(async () => {
      auth = await create();
    });

    async function createConfirmedUser(password: string) {
      const created = await auth.createUnconfirmedUser(email);
      if (created.kind !== "created") throw new Error("Expected a new login");
      await auth.redeemProof(created.proof);
      await auth.setPassword(created.subject, password);
      return created.subject;
    }

    it("creates a login that works only after the email is confirmed", async () => {
      const created = await auth.createUnconfirmedUser(email);
      if (created.kind !== "created") throw new Error("Expected a new login");
      await auth.setPassword(created.subject, "first password");

      expect(await auth.checkPassword(email, "first password")).toBeNull();
      expect(await auth.redeemProof(created.proof)).toEqual({ subject: created.subject });
      expect(await auth.checkPassword(email, "first password")).toEqual({ subject: created.subject });
    });

    it("leaves a known login as it is when someone signs up with the same email", async () => {
      const subject = await createConfirmedUser("old password");

      expect(await auth.createUnconfirmedUser("Nadia@Example.com")).toEqual({ kind: "exists" });
      expect(await auth.checkPassword(email, "old password")).toEqual({ subject });
    });

    it.each(["sign-in", "reset"] as const)("proves the mailbox for %s, once for each proof", async (purpose) => {
      const subject = await createConfirmedUser("a password");
      const proved = await auth.createEmailProof("NADIA@example.com", purpose);
      expect(proved?.subject).toBe(subject);

      expect(await auth.redeemProof(proved!.proof)).toEqual({ subject });
      expect(await auth.redeemProof(proved!.proof)).toBeNull();
    });

    it("does not accept a proof for another purpose or an invented one", async () => {
      await createConfirmedUser("a password");
      const proved = await auth.createEmailProof(email, "sign-in");

      expect(await auth.redeemProof({ ...proved!.proof, purpose: "reset" })).toBeNull();
      expect(await auth.redeemProof({ purpose: "sign-in", token: "invented" })).toBeNull();
    });

    it("gives no proof for an unknown email", async () => {
      expect(await auth.createEmailProof("nobody@example.com", "sign-in")).toBeNull();
    });

    it("accepts only the newest password", async () => {
      const subject = await createConfirmedUser("old password");
      await auth.setPassword(subject, "new password");

      expect(await auth.checkPassword(email, "old password")).toBeNull();
      expect(await auth.checkPassword(email, "new password")).toEqual({ subject });
      expect(await auth.checkPassword("nobody@example.com", "new password")).toBeNull();
    });
  });
}
