import { auditLogSchema, type AuditLog } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import type { Browser } from "../helpers/start-site.ts";

async function start() {
  const site = await startJobSite();
  const addAdmin = async (displayName = "Ada Admin") => {
    const admin = await site.signedIn({ role: "admin", displayName });
    await turnOnTwoStep(site.site, admin.user);
    return admin;
  };
  return { ...site, addAdmin };
}

const read = async (admin: Browser, query = ""): Promise<AuditLog> => auditLogSchema.parse((await admin.get(`/admin/audit?${query}`)).body);
const linesOf = ({ entries }: AuditLog) => entries.map(({ action, target, detail }) => [action, target, detail]);

describe("the audit log", () => {
  it("has every change of an admin with its names, the newest first, and nothing made-up between real things", async () => {
    const { site, addAdmin, signedIn, addJob } = await start();
    const admin = await addAdmin();
    const other = await addAdmin("Bea Admin");
    const employer = await signedIn({ role: "employer", displayName: "Nadia Khan" });
    const { company, job } = await addJob(employer.user, { company: { name: "Rain Department", status: "pending" }, job: { title: "Map Developer", status: "pending" } });
    expect(await read(admin)).toMatchObject({ entries: [], total: 0 });

    const steps: (() => Promise<{ status: number }>)[] = [
      () => admin.post(`/admin/companies/${company.id}/decision`, { isApproved: true, note: "", seen: company.updatedAt.toISOString() }),
      () => admin.post(`/admin/jobs/${job.id}/decision`, { isApproved: false, note: "Too short", seen: job.updatedAt.toISOString() }),
      () => admin.patch(`/admin/users/${employer.user.id}`, { status: "suspended" }),
      () => other.patch(`/admin/users/${employer.user.id}`, { role: "learner" }),
    ];
    for (const step of steps) {
      site.passTime(1);
      expect((await step()).status).toBe(204);
    }
    const log = await read(admin);
    expect(linesOf(log)).toEqual([
      ["user.role", "Nadia Khan", "employer to learner"],
      ["user.suspended", "Nadia Khan", null],
      ["job.rejected", "Map Developer at Rain Department", null],
      ["company.approved", "Rain Department", null],
    ]);
    expect(log.entries.map(({ actor }) => actor)).toEqual([
      { name: "Bea Admin", isSample: false, isYou: false },
      ...Array(3).fill({ name: "Ada Admin", isSample: false, isYou: true }),
    ]);
    // No reason and no email address, only what has changed.
    expect(JSON.stringify(log)).not.toContain("Too short");
    expect(JSON.stringify(log)).not.toContain(employer.user.email);
    expect(linesOf(await read(admin, "topic=people"))).toHaveLength(2);
    expect(linesOf(await read(admin, "topic=jobs"))).toHaveLength(2);
    expect(linesOf(await read(admin, "topic=cvs"))).toEqual([]);
  });

  it("shows the sample world in a list of its own, with the own practice, but not the practice of others", async () => {
    const { site, addAdmin } = await start();
    const [admin, other] = [await addAdmin(), await addAdmin()];
    await site.services.nightly.run();
    const samples = await read(admin, "world=sample");
    expect(samples.total).toBeGreaterThan(35);
    expect(samples.entries).toHaveLength(20);
    expect(samples.entries.every(({ actor, target }) => actor?.isSample && target !== null)).toBe(true);
    const all = [...samples.entries, ...(await read(admin, "world=sample&page=2")).entries];
    expect(new Set(all.map(({ id }) => id)).size).toBe(Math.min(40, samples.total));
    expect([...all.map(({ at }) => at)]).toEqual(all.map(({ at }) => at).toSorted().toReversed());
    for (const topic of ["people", "jobs", "cvs", "content"]) expect((await read(admin, `world=sample&topic=${topic}`)).total).toBeGreaterThan(0);

    const { body } = await admin.get("/admin/users?search=tariq-aziz");
    await admin.patch(`/admin/users/${body.users[0].id}`, { role: "employer" });
    expect((await read(admin, "world=sample")).entries[0]).toMatchObject({ action: "user.role", target: "Tariq Aziz", actor: { isYou: true } });
    expect((await read(other, "world=sample")).total).toBe(samples.total);
    expect((await read(admin)).total).toBe(0);
  });

  it("shows a demo admin the sample world and the own visit, and never anything real, whatever is asked", async () => {
    const { addAdmin, demo, signedIn } = await start();
    const real = await addAdmin("Real Admin");
    const person = await signedIn({ displayName: "Real Person" });
    await real.patch(`/admin/users/${person.user.id}`, { role: "employer" });
    const [visitor, stranger] = [await demo("admin"), await demo("admin")];
    const before = await read(visitor);
    const { body } = await visitor.get("/admin/users?search=emma-larsen");
    await visitor.patch(`/admin/users/${body.users[0].id}`, { status: "suspended" });
    for (const world of ["real", "sample"]) {
      const log = await read(visitor, `world=${world}`);
      expect(log.total).toBe(before.total + 1);
      expect(log.entries[0]).toMatchObject({ action: "user.suspended", target: "Emma Larsen", actor: { name: "Demo Admin", isYou: true } });
      expect(JSON.stringify(log)).not.toContain("Real");
    }
    expect((await read(stranger)).total).toBe(before.total);
  });

  it("is only for admins, and nobody can write or delete in it", async () => {
    const { signedIn, demo, visitor, addAdmin } = await start();
    for (const browser of [await signedIn(), await signedIn({ role: "employer" }), await demo("learner"), await demo("employer")]) {
      expect((await browser.get("/admin/audit")).status).toBe(403);
    }
    expect((await visitor().get("/admin/audit")).status).toBe(401);
    expect((await (await signedIn({ role: "admin" })).get("/admin/audit")).body.error.code).toBe("two_step_needed");
    const admin = await addAdmin();
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) expect((await admin.send(method, "/admin/audit", {})).status).toBe(404);
    expect((await admin.get("/admin/audit?topic=strange")).status).toBe(400);
  });

});
