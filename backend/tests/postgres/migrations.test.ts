import { randomUUID } from "node:crypto";
import { sql, type Kysely } from "kysely";
import { NO_MIGRATIONS } from "kysely/migration";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrations } from "../../src/adapters/postgres/migrations/index.ts";
import { createMigrator, migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Tables } from "../../src/adapters/postgres/schema.ts";
import { aCompany } from "../helpers/jobs.ts";
import { aSubmission, aUser, realScope } from "../helpers/people.ts";
import { createPgliteKysely } from "../helpers/pglite.ts";

describe("migrations", () => {
  let db: Kysely<Tables>;
  beforeEach(() => {
    db = createPgliteKysely();
  });
  afterEach(() => db.destroy());

  async function tablesBySchema() {
    const { rows } = await sql<{ schema: string; name: string }>`
      select table_schema as schema, table_name as name from information_schema.tables
      where table_schema not in ('pg_catalog', 'information_schema') order by 1, 2`.execute(db);
    return rows;
  }

  it("runs every migration once", async () => {
    expect(await migrateToLatest(db)).toEqual(Object.keys(migrations));
    expect(await migrateToLatest(db)).toEqual([]);
  });

  it("creates tables only in our own schema", async () => {
    await migrateToLatest(db);
    const tables = await tablesBySchema();

    expect(tables.map((table) => table.name)).toEqual(expect.arrayContaining(["rate_limits", "task_runs"]));
    expect(new Set(tables.map((table) => table.schema))).toEqual(new Set(["compilex"]));
  });

  it("are missed by the health check until they have run", async () => {
    const database = createPostgresDatabase(db);
    await expect(database.check()).rejects.toThrow("does not exist");
    await migrateToLatest(db);
    await expect(database.check()).resolves.toBeUndefined();
  });

  it("counts right answers from before there were streaks, by the date in Dhaka", async () => {
    await createMigrator(db).migrateTo("0004-practice");
    const [learner, admin] = [aUser(), aUser({ role: "admin" })];
    const { users, submissions, activity } = createPostgresDatabase(db).repositories;
    for (const user of [learner, admin]) {
      await users.create(realScope, user);
      const answers = [
        ["2027-01-10T17:59:00Z", "accepted"],
        ["2027-01-10T18:00:00Z", "accepted"],
        ["2027-01-10T19:00:00Z", "accepted"],
        ["2027-01-20T12:00:00Z", "wrong_answer"],
      ] as const;
      for (const [time, verdict] of answers) await submissions.save(realScope, aSubmission(user, { verdict, createdAt: new Date(time) }));
    }
    await migrateToLatest(db);
    expect(await activity.days([learner.id, admin.id])).toEqual(new Map([[learner.id, ["2027-01-10", "2027-01-11"]]]));
  });

  it("remembers what an admin turned down before, also when the employer has changed it since then", async () => {
    await createMigrator(db).migrateTo("0009-jobs");
    const owner = aUser({ role: "employer" });
    const { users, companies } = createPostgresDatabase(db).repositories;
    await users.create(realScope, owner);
    const stories = { never: [], approved: ["company.rejected", "company.approved"], rejected: ["company.approved", "company.rejected"] } as const;
    const ids: Record<string, string> = {};
    for (const [name, decisions] of Object.entries(stories)) {
      const { id, status, createdAt } = aCompany(owner.id, { status: "pending" });
      ids[name] = id;
      await sql`insert into compilex.companies (id, workspace_id, owner_id, name, about, status, is_sample, created_at, updated_at)
        values (${id}, 'live', ${owner.id}, ${name}, '', ${status}, false, ${createdAt}, ${createdAt})`.execute(db);
      for (const [index, action] of decisions.entries()) {
        await sql`insert into compilex.audit_log (id, workspace_id, actor_id, action, target_id, created_at)
          values (${randomUUID()}, 'live', null, ${action}, ${id}, ${new Date(Date.UTC(2027, 0, 5 + index))})`.execute(db);
      }
    }
    await migrateToLatest(db);
    const turnedDownAt = async (name: string) => (await companies.find(realScope, ids[name]!))!.turnedDownAt;
    expect([await turnedDownAt("never"), await turnedDownAt("approved"), await turnedDownAt("rejected")]).toEqual([null, null, new Date("2027-01-06")]);
  });

  it("can be undone and run again", async () => {
    await migrateToLatest(db);
    const { error } = await createMigrator(db).migrateTo(NO_MIGRATIONS);

    expect(error).toBeUndefined();
    expect((await tablesBySchema()).filter((table) => !table.name.startsWith("kysely_"))).toEqual([]);
    expect(await migrateToLatest(db)).toEqual(Object.keys(migrations));
  });
});
