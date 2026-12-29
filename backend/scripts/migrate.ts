/**
 * Brings the database to the newest version. Running it again changes nothing.
 * Use a session connection (port 5432 on Supabase), because the migration lock belongs to one session.
 */
import { createKyselyForPool, createPool } from "../src/adapters/postgres/connection.ts";
import { migrateToLatest } from "../src/adapters/postgres/migrator.ts";
import { readMigrationEnvironment } from "../src/config/environment.ts";

const { MIGRATION_DATABASE_URL, DATABASE_CA_CERT } = readMigrationEnvironment(process.env);
const db = createKyselyForPool(
  createPool({
    url: MIGRATION_DATABASE_URL,
    caCertificate: DATABASE_CA_CERT,
    maxConnections: 1,
    onIdleError: (error) => console.error(error.message),
  }),
);

try {
  const names = await migrateToLatest(db);
  console.log(names.length > 0 ? `Done: ${names.join(", ")}` : "The database is already up to date.");
} finally {
  await db.destroy();
}
