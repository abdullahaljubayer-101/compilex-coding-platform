import { userListSchema, type UserList } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { peopleToManage } from "../../content/sample-people.ts";
import type { Scope } from "../../src/ports/scope.ts";
import type { User } from "../../src/ports/user-repository.ts";
import { startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { onlyReal, realScope } from "../helpers/people.ts";
import type { Browser } from "../helpers/start-site.ts";

const peopleOf = async (admin: Browser, query = "") => userListSchema.parse((await admin.get(`/admin/users?${query}`)).body);

async function findOne(admin: Browser, search: string): Promise<UserList["users"][number]> {
  const [person, ...others] = (await peopleOf(admin, `search=${search}`)).users;
  expect(others).toEqual([]);
  return person!;
}

async function start() {
  const site = await startJobSite();
  const addAdmin = async (changes: Partial<User> = {}) => {
    const admin = await site.signedIn({ role: "admin", ...changes });
    await turnOnTwoStep(site.site, admin.user);
    return admin;
  };
  return { ...site, addAdmin, log: async (scope: Scope = onlyReal) => (await site.repositories.audit.list(scope, { limit: 50, offset: 0 })).entries };
}

describe("an admin who changes a role", () => {
  it("changes it at once in an open session, and it is written down", async () => {
    const { addAdmin, signedIn, log } = await start();
    const admin = await addAdmin();
    const person = await signedIn();
    expect((await person.get("/me/jobs")).status).toBe(403);
    expect((await admin.patch(`/admin/users/${person.user.id}`, { role: "employer" })).status).toBe(204);
    expect((await person.get("/me/jobs")).status).toBe(200);
    expect((await admin.patch(`/admin/users/${person.user.id}`, { role: "employer" })).status).toBe(204);
    expect(await log()).toMatchObject([{ action: "user.role", actorId: admin.user.id, targetId: person.user.id, detail: "learner to employer" }]);
  });

  it("gives a new admin the admin area only with two-step sign-in, and takes it away at once", async () => {
    const { site, addAdmin, signedIn } = await start();
    const admin = await addAdmin();
    const person = await signedIn();
    await admin.patch(`/admin/users/${person.user.id}`, { role: "admin" });
    expect((await person.get("/admin/users")).body.error.code).toBe("two_step_needed");
    await turnOnTwoStep(site, person.user);
    expect((await person.get("/admin/users")).status).toBe(200);
    await admin.patch(`/admin/users/${person.user.id}`, { role: "learner" });
    expect((await person.get("/admin/users")).body.error.code).toBe("not_allowed");
  });
});

describe("an admin who suspends somebody", () => {
  it("ends all sessions, hides the person and the jobs, and can take it back", async () => {
    const { site, addAdmin, signedIn, addJob, visitor, log } = await start();
    const admin = await addAdmin();
    const employer = await signedIn({ role: "employer", username: "rain-boss" });
    const secondDevice = site.openBrowser();
    await site.enterAs(secondDevice, employer.user);
    const reader = await signedIn();
    const { job } = await addJob(employer.user);
    expect((await reader.get(`/jobs/${job.id}`)).status).toBe(200);

    expect((await admin.patch(`/admin/users/${employer.user.id}`, { status: "suspended" })).status).toBe(204);
    for (const browser of [employer, secondDevice]) expect((await browser.get("/me")).body.state).toBe("signed_out");
    expect((await reader.get(`/jobs/${job.id}`)).status).toBe(404);
    expect((await reader.get("/people/rain-boss")).status).toBe(404);
    expect(await peopleOf(admin, "status=suspended&search=rain-boss")).toMatchObject({ total: 1, users: [{ status: "suspended" }] });

    site.passTime(1);
    expect((await admin.patch(`/admin/users/${employer.user.id}`, { status: "active" })).status).toBe(204);
    // The old sessions stay over. A new sign-in works again.
    expect((await employer.get("/me")).body.state).toBe("signed_out");
    expect((await reader.get(`/jobs/${job.id}`)).status).toBe(200);
    expect((await visitor().get("/people/rain-boss")).status).toBe(404);
    expect((await log()).map(({ action }) => action)).toEqual(["user.activated", "user.suspended"]);
  });
});

describe("nobody is locked out by mistake", () => {
  it("because an admin cannot change the own role or suspend the own account", async () => {
    const { addAdmin, log } = await start();
    const admin = await addAdmin();
    for (const change of [{ role: "learner" }, { status: "suspended" }]) {
      const { status, body } = await admin.patch(`/admin/users/${admin.user.id}`, change);
      expect([status, body.error.code]).toEqual([403, "not_allowed"]);
    }
    expect(await findOne(admin, admin.user.username)).toMatchObject({ isYou: true, role: "admin", fixedBecause: "you" });
    expect(await log()).toEqual([]);
  });

  it("because one admin stays when two take the role from each other at the same moment", async () => {
    const { addAdmin, repositories } = await start();
    const [one, two] = [await addAdmin(), await addAdmin()];
    const answers = await Promise.all([
      one.patch(`/admin/users/${two.user.id}`, { role: "learner" }),
      two.patch(`/admin/users/${one.user.id}`, { status: "suspended" }),
    ]);
    // The slower one is no admin any more, or is signed out already.
    const [faster, slower] = answers.map(({ status }) => status).toSorted();
    expect(faster).toBe(204);
    expect([401, 403]).toContain(slower);
    expect(await repositories.users.lockAdmins("live")).toHaveLength(1);
  });
});

describe("whom an admin can change", () => {
  it("are real people and the own practice people, but not the sample world or the practice people of others", async () => {
    const { site, addAdmin, log, repositories } = await start();
    const [admin, other] = [await addAdmin(), await addAdmin()];
    await site.services.nightly.run();
    expect((await peopleOf(admin)).total).toBe(40 + 2 + peopleToManage.length);

    const sample = await findOne(admin, "sofia-lund-sample");
    expect(sample.fixedBecause).toBe("sample");
    expect((await admin.patch(`/admin/users/${sample.id}`, { role: "learner" })).status).toBe(403);

    const own = await findOne(admin, "tariq-aziz-sample");
    expect(own).toMatchObject({ isSample: true, fixedBecause: null });
    expect((await admin.patch(`/admin/users/${own.id}`, { status: "suspended" })).status).toBe(204);
    expect((await other.patch(`/admin/users/${own.id}`, { status: "active" })).status).toBe(404);
    expect((await findOne(other, "tariq-aziz-sample")).status).toBe("active");

    // Practice stays out of the real log.
    expect(await log()).toEqual([]);
    expect(await log({ reads: [admin.user.id], writes: null })).toHaveLength(1);
    expect((await repositories.users.list(realScope, { search: "tariq-aziz", limit: 5, offset: 0 })).total).toBe(0);
  });

  it("are for a demo admin only the people of the own visit, and never the own three accounts or a real person", async () => {
    const { signedIn, demo } = await start();
    const real = await signedIn();
    const [admin, stranger] = [await demo("admin"), await demo("admin")];
    expect((await peopleOf(admin)).total).toBe(40 + 3 + peopleToManage.length);
    expect((await admin.patch(`/admin/users/${real.user.id}`, { role: "admin" })).status).toBe(404);

    for (const name of ["demo-learner", "demo-employer", "demo-admin"]) {
      const account = await findOne(admin, name);
      expect(account.fixedBecause).toBe(name === "demo-admin" ? "you" : "demo_account");
      expect((await admin.patch(`/admin/users/${account.id}`, { status: "suspended" })).status).toBe(403);
    }
    const emma = await findOne(admin, "emma-larsen-sample");
    expect((await admin.patch(`/admin/users/${emma.id}`, { role: "employer" })).status).toBe(204);
    expect((await findOne(admin, "emma-larsen-sample")).role).toBe("employer");
    expect((await findOne(stranger, "emma-larsen-sample")).role).toBe("learner");
    expect((await stranger.patch(`/admin/users/${emma.id}`, { role: "admin" })).status).toBe(404);
  });

  it("must exist, and a change names exactly one thing", async () => {
    const { addAdmin, signedIn } = await start();
    const admin = await addAdmin();
    const { user } = await signedIn();
    for (const id of ["nobody", crypto.randomUUID()]) expect((await admin.patch(`/admin/users/${id}`, { role: "admin" })).status).toBe(404);
    for (const change of [{}, { role: "owner" }, { status: "gone" }, { role: "admin", status: "active" }, { email: "x@example.com" }]) {
      expect((await admin.patch(`/admin/users/${user.id}`, change)).status).toBe(400);
    }
  });
});
