import type { Kysely } from "kysely";
import { Migrator, type MigrationResultSet } from "kysely/migration";
import { migrations } from "./migrations/index.ts";
import { schemaName, type Tables } from "./schema.ts";

export function createMigrator(db: Kysely<Tables>): Migrator {
  return new Migrator({
    db,
    provider: { getMigrations: () => Promise.resolve(migrations) },
    migrationTableSchema: schemaName,
  });
}

/** Runs all new migrations and returns their names. */
export async function migrateToLatest(db: Kysely<Tables>): Promise<string[]> {
  return namesOf(await createMigrator(db).migrateToLatest());
}

function namesOf({ error, results = [] }: MigrationResultSet): string[] {
  if (error) {
    const failed = results.find((result) => result.status === "Error");
    throw new Error(`Migration ${failed?.migrationName ?? "setup"} failed`, { cause: error });
  }
  return results.map((result) => result.migrationName);
}
