import { createKyselyForPool, createPool } from "../src/adapters/postgres/connection.ts";
import { createPostgresDatabase } from "../src/adapters/postgres/database.ts";
import { readMigrationEnvironment } from "../src/config/environment.ts";
import type { Database } from "../src/ports/database.ts";

/** Connects a script to the database, with the same address as the migrations, and always closes it again. */
export async function withDatabase(work: (database: Database) => Promise<void>): Promise<void> {
  const { MIGRATION_DATABASE_URL, DATABASE_CA_CERT } = readMigrationEnvironment(process.env);
  const pool = createPool({
    url: MIGRATION_DATABASE_URL,
    caCertificate: DATABASE_CA_CERT,
    maxConnections: 1,
    onIdleError: (error) => console.error(error.message),
  });
  const database = createPostgresDatabase(createKyselyForPool(pool));
  try {
    await work(database);
  } finally {
    await database.close();
  }
}
