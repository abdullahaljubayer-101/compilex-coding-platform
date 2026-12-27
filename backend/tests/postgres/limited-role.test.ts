import { sql, type Kysely } from "kysely";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createKyselyForPool, createPool } from "../../src/adapters/postgres/connection.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Tables } from "../../src/adapters/postgres/schema.ts";
import { createPreparedDatabase, testServerUrl } from "../helpers/real-postgres.ts";

describe.skipIf(!testServerUrl)("the database role of the app, on a real server", () => {
  let database: Awaited<ReturnType<typeof createPreparedDatabase>>;
  let db: Kysely<Tables>;

  beforeAll(async () => {
    database = await createPreparedDatabase(testServerUrl!);
    db = createKyselyForPool(
      createPool({ url: database.appUrl, caCertificate: undefined, maxConnections: 1, onIdleError: () => {} }),
    );
  });
  afterAll(async () => {
    await db.destroy();
    await database.drop();
  });

  it("can run all migrations", async () => {
    await expect(migrateToLatest(db)).resolves.not.toEqual([]);
  });

  it("cannot read the tables of another app or create tables outside its schema", async () => {
    await expect(sql`select * from another_app.people`.execute(db)).rejects.toThrow("permission denied");
    await expect(sql`create table public.mine (id int)`.execute(db)).rejects.toThrow("permission denied");
    await expect(sql`create schema mine`.execute(db)).rejects.toThrow("permission denied");
  });
});
