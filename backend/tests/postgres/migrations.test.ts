import { sql, type Kysely } from "kysely";
import { NO_MIGRATIONS } from "kysely/migration";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrations } from "../../src/adapters/postgres/migrations/index.ts";
import { createMigrator, migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Tables } from "../../src/adapters/postgres/schema.ts";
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

  it("can be undone and run again", async () => {
    await migrateToLatest(db);
    const { error } = await createMigrator(db).migrateTo(NO_MIGRATIONS);

    expect(error).toBeUndefined();
    expect((await tablesBySchema()).filter((table) => !table.name.startsWith("kysely_"))).toEqual([]);
    expect(await migrateToLatest(db)).toEqual(Object.keys(migrations));
  });
});
