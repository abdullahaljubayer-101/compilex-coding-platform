import type { Kysely } from "kysely";
import { afterAll, beforeAll } from "vitest";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Tables } from "../../src/adapters/postgres/schema.ts";
import { createPgliteKysely } from "../helpers/pglite.ts";
import { emptyAllTables } from "../helpers/empty-tables.ts";
import { describeDatabase } from "./database.contract.ts";

let db: Kysely<Tables>;
beforeAll(async () => {
  db = createPgliteKysely();
  await migrateToLatest(db);
});
afterAll(() => db.destroy());

describeDatabase("Postgres inside this process", async () => {
  await emptyAllTables(db);
  // Starting it takes a second, so all tests share one and only empty it.
  return { ...createPostgresDatabase(db), close: () => Promise.resolve() };
});
