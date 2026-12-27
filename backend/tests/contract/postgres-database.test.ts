import type { Kysely } from "kysely";
import { afterAll, beforeAll, describe } from "vitest";
import { createKyselyForPool, createPool } from "../../src/adapters/postgres/connection.ts";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Tables } from "../../src/adapters/postgres/schema.ts";
import { emptyAllTables } from "../helpers/empty-tables.ts";
import { createPreparedDatabase, testServerUrl } from "../helpers/real-postgres.ts";
import { describeDatabase } from "./database.contract.ts";

// Several connections at once, like several instances of the API, and one connection, like a single instance.
describe.skipIf(!testServerUrl).each([1, 5])("with %i connections", (maxConnections) => {
  let prepared: Awaited<ReturnType<typeof createPreparedDatabase>>;
  let db: Kysely<Tables>;

  beforeAll(async () => {
    prepared = await createPreparedDatabase(testServerUrl!);
    db = createKyselyForPool(
      createPool({ url: prepared.appUrl, caCertificate: undefined, maxConnections, onIdleError: () => {} }),
    );
    await migrateToLatest(db);
  });
  afterAll(async () => {
    await db.destroy();
    await prepared.drop();
  });

  describeDatabase("a real Postgres server", async () => {
    await emptyAllTables(db);
    return { ...createPostgresDatabase(db), close: () => Promise.resolve() };
  });
});
