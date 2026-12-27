import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { AuthProvider } from "../../src/ports/auth-provider.ts";

export interface ExistingLogin {
  email: string;
  password: string;
  isConfirmed: boolean;
}

/** What every login service must do. `createWith` gives one that already knows these logins, made by another app. */
export function describeAuthProvider(name: string, createWith: (logins: ExistingLogin[]) => Promise<AuthProvider>) {
  describe(`${name} keeps the login contract`, () => {
    // A new address each time, because a real login server remembers the tests before.
    const newEmail = () => `person-${randomUUID()}@example.com`;
    const password = "correct horse battery";

    it("creates a login that works at once, also when the email is written in another way", async () => {
      const auth = await createWith([]);
      const email = newEmail();
      expect(await auth.findLogin(email)).toBeNull();

      const created = await auth.createLogin(email, password);
      expect(created).not.toBeNull();
      expect(await auth.findLogin(email.toUpperCase())).toEqual({ subject: created!.subject, isConfirmed: true });
      expect(await auth.checkPassword(email.toUpperCase(), password)).toEqual({ subject: created!.subject });
    });

    it("finds nobody for an unknown email, and does not create anyone by looking", async () => {
      const auth = await createWith([]);
      const email = newEmail();
      expect(await auth.findLogin(email)).toBeNull();
      expect(await auth.findLogin(email)).toBeNull();
      expect(await auth.checkPassword(email, password)).toBeNull();
    });

    it("leaves a login of another app as it is when someone signs up with the same email", async () => {
      const email = newEmail();
      const auth = await createWith([{ email, password, isConfirmed: true }]);

      expect(await auth.createLogin(email, "another password")).toBeNull();
      expect(await auth.checkPassword(email, "another password")).toBeNull();
      expect(await auth.checkPassword(email, password)).not.toBeNull();
    });

    it("does not let a password work that was prepared before the email was confirmed", async () => {
      const email = newEmail();
      const auth = await createWith([{ email, password: "prepared by a stranger", isConfirmed: false }]);
      expect(await auth.findLogin(email)).toMatchObject({ isConfirmed: false });
      expect(await auth.checkPassword(email, "prepared by a stranger")).toBeNull();

      const created = await auth.createLogin(email, password);
      expect(created).not.toBeNull();
      expect(await auth.checkPassword(email, "prepared by a stranger")).toBeNull();
      expect(await auth.checkPassword(email, password)).toEqual(created);
    });

    it("accepts only the newest password", async () => {
      const auth = await createWith([]);
      const email = newEmail();
      const { subject } = (await auth.createLogin(email, password))!;
      await auth.setPassword(subject, "a new password");

      expect(await auth.checkPassword(email, password)).toBeNull();
      expect(await auth.checkPassword(email, "a new password")).toEqual({ subject });
    });
  });
}
