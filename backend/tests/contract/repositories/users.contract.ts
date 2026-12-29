import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import { aUser, demoScope, realScope, signedOutScope } from "../../helpers/people.ts";

export function describeUsers(database: () => Database) {
  describe("users", () => {
    let users: Repositories["users"];
    const everyone = { limit: 50, offset: 0 };
    beforeEach(() => {
      users = database().repositories.users;
    });

    it("come back exactly as they were saved", async () => {
      const user = aUser({
        authSubject: "login-1",
        bio: "I like \"quotes\" and 'apostrophes'",
        links: { website: "https://example.com/?a=1&b=2", github: null, linkedin: null },
        welcomedAt: null,
      });
      expect(await users.create(realScope, user)).toBe("created");

      const saved = { ...user, workspaceId: "live" };
      expect(await users.find(realScope, user.id)).toEqual(saved);
      expect(await users.findByUsername(realScope, user.username)).toEqual(saved);
      expect(await users.findBySubject("login-1")).toEqual(saved);
      expect(await users.findBySubject("login-2")).toBeNull();
    });

    it("have a unique login and a username that is unique inside their workspace", async () => {
      await users.create(realScope, aUser({ username: "nadia", authSubject: "login-1" }));

      expect(await users.create(realScope, aUser({ username: "nadia" }))).toBe("username_taken");
      expect(await users.create(realScope, aUser({ authSubject: "login-1" }))).toBe("login_taken");
      expect(await users.create(demoScope(randomUUID()), aUser({ username: "nadia" }))).toBe("created");
      expect((await users.list(realScope, everyone)).total).toBe(1);
    });

    it("can be created only once when two requests arrive together", async () => {
      const answers = await Promise.all(
        Array.from({ length: 5 }, () => users.create(realScope, aUser({ authSubject: "login-1" }))),
      );
      expect(answers.toSorted()).toEqual(["created", ...Array<string>(4).fill("login_taken")]);
    });

    it("keep a transaction usable after a taken username", async () => {
      await users.create(realScope, aUser({ username: "nadia" }));
      await database().transaction(async (repositories) => {
        expect(await repositories.users.create(realScope, aUser({ username: "nadia" }))).toBe("username_taken");
        expect(await repositories.users.create(realScope, aUser({ username: "nadia-2" }))).toBe("created");
      });
      expect(await users.findByUsername(realScope, "nadia-2")).not.toBeNull();
    });

    it("change only what was named", async () => {
      const user = aUser({ bio: "before" });
      await users.create(realScope, user);

      const welcomedAt = new Date("2027-02-01T00:00:00.000Z");
      const links = { website: null, github: "https://github.com/someone", linkedin: null };
      expect(await users.update(realScope, user.id, { displayName: "Nadia", links, welcomedAt })).toBe("saved");
      expect(await users.find(realScope, user.id)).toMatchObject({
        displayName: "Nadia",
        links,
        welcomedAt,
        bio: "before",
      });
    });

    it("cannot take the username of someone else, but can save their own again", async () => {
      const user = aUser({ username: "nadia" });
      await users.create(realScope, user);
      await users.create(realScope, aUser({ username: "omar" }));

      expect(await users.update(realScope, user.id, { username: "omar" })).toBe("username_taken");
      expect(await users.update(realScope, user.id, { username: "nadia" })).toBe("saved");
    });

    it("are found by name, username, email and role, newest first and page by page", async () => {
      const day = (number: number) => new Date(Date.UTC(2027, 0, number));
      await users.create(realScope, aUser({ username: "one", displayName: "Nadia Khan", createdAt: day(1) }));
      await users.create(realScope, aUser({ username: "two", email: "khan@example.com", createdAt: day(2) }));
      await users.create(realScope, aUser({ username: "three", role: "employer", createdAt: day(3) }));

      const names = async (query: object) =>
        (await users.list(realScope, { ...everyone, ...query })).users.map(({ username }) => username);
      expect(await names({})).toEqual(["three", "two", "one"]);
      expect(await names({ search: "KHAN" })).toEqual(["two", "one"]);
      expect(await names({ role: "employer" })).toEqual(["three"]);
      expect(await names({ search: "%" })).toEqual([]);
      expect(await names({ limit: 1, offset: 1 })).toEqual(["two"]);
      expect((await users.list(realScope, { limit: 1, offset: 1 })).total).toBe(3);
    });

    it("are found by status", async () => {
      for (const status of ["active", "suspended", "active"] as const) await users.create(realScope, aUser({ status }));
      expect((await users.list(realScope, { ...everyone, status: "suspended" })).total).toBe(1);
      expect((await users.list(realScope, { ...everyone, status: "active" })).total).toBe(2);
    });

    it("always keep one admin, also when admins take the role from each other at the same moment", async () => {
      const admins = Array.from({ length: 4 }, () => aUser({ role: "admin" }));
      const others = [aUser(), aUser({ role: "admin", status: "suspended" })];
      for (const user of [...admins, ...others]) await users.create(realScope, user);
      await users.create(demoScope(randomUUID()), aUser({ role: "admin" }));
      expect(await users.lockAdmins("live")).toEqual(admins.map(({ id }) => id).toSorted());

      const took = await Promise.all(
        admins.map(({ id }, index) =>
          database().transaction(async (repositories) => {
            const known = await repositories.users.lockAdmins("live");
            if (!known.includes(id)) return false;
            await repositories.users.update(realScope, admins[(index + 1) % admins.length]!.id, { role: "learner" });
            return true;
          }),
        ),
      );
      const left = await users.lockAdmins("live");
      expect(left.length).toBeGreaterThanOrEqual(1);
      expect(left).toHaveLength(admins.length - took.filter(Boolean).length);
    });

    it("take the people of their practice copy along when they leave", async () => {
      const [admin, other] = [aUser({ role: "admin" }), aUser({ role: "admin" })];
      for (const { id } of [admin, other]) await users.addCopies({ reads: [id], writes: id }, [aUser({ username: "tariq-aziz-sample" }), aUser()]);
      for (const user of [admin, other]) await users.create(realScope, user);
      await users.remove(realScope, admin.id);
      expect((await users.list({ reads: [admin.id], writes: admin.id }, everyone)).total).toBe(0);
      expect((await users.list({ reads: [other.id], writes: other.id }, everyone)).total).toBe(2);
    });

    it("bring sample people up to date without doubles", async () => {
      const sample = aUser({ username: "maya-sample", isSample: true });
      await users.saveSamples([sample]);
      await users.saveSamples([{ ...sample, displayName: "Maya Sample" }, aUser({ isSample: true })]);

      const { users: found, total } = await users.list(signedOutScope, everyone);
      expect(total).toBe(2);
      expect(found.find(({ id }) => id === sample.id)).toMatchObject({ displayName: "Maya Sample", workspaceId: "sample" });
    });

    describe("never leave their scope", () => {
      const visit = randomUUID();
      const otherVisit = randomUUID();
      const people = {
        real: aUser({ username: "real-person", displayName: "Same Name", authSubject: "login-1" }),
        sample: aUser({ username: "maya-sample", displayName: "Same Name", isSample: true }),
        visitor: aUser({ username: "visitor", displayName: "Same Name" }),
        otherVisitor: aUser({ username: "other-visitor", displayName: "Same Name" }),
      };
      const scopes = [
        ["a signed-out visitor", signedOutScope, ["maya-sample"]],
        ["a demo visitor", demoScope(visit), ["maya-sample", "visitor"]],
        ["a real account", realScope, ["maya-sample", "real-person"]],
      ] as const;

      beforeEach(async () => {
        await users.create(realScope, people.real);
        await users.create(demoScope(visit), people.visitor);
        await users.create(demoScope(otherVisit), people.otherVisitor);
        await users.saveSamples([people.sample]);
      });

      it.each(scopes)("%s sees exactly their own world, also in every count", async (_who, scope, expected) => {
        for (const query of [{}, { search: "same" }, { search: "example.com" }, { role: "learner" as const }]) {
          const { users: found, total } = await users.list(scope, { ...everyone, ...query });
          expect(found.map(({ username }) => username).toSorted()).toEqual(expected);
          expect(total).toBe(expected.length);
        }
        for (const person of Object.values(people)) {
          const isVisible = (expected as readonly string[]).includes(person.username);
          expect((await users.find(scope, person.id)) !== null).toBe(isVisible);
          expect((await users.findByUsername(scope, person.username)) !== null).toBe(isVisible);
        }
      });

      it.each(scopes)("%s cannot change or remove anyone outside the workspace they write to", async (_who, scope) => {
        for (const person of Object.values(people)) {
          const isOwn = scope.writes !== null && (await users.find(scope, person.id))?.workspaceId === scope.writes;
          expect(await users.update(scope, person.id, { bio: "changed" })).toBe(isOwn ? "saved" : "not_found");
          expect(await users.remove(scope, person.id)).toBe(isOwn);
        }
      });

      it("a signed-out visitor cannot create anyone", async () => {
        await expect(users.create(signedOutScope, aUser())).rejects.toThrow();
      });
    });
  });
}
