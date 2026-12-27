import type { Kysely } from "kysely";
import type { Tables } from "../../src/adapters/postgres/schema.ts";

const tableNames = Object.keys({
  rate_limits: true,
  task_runs: true,
} satisfies Record<keyof Tables, true>) as (keyof Tables)[];

export async function emptyAllTables(db: Kysely<Tables>): Promise<void> {
  for (const name of tableNames) await db.deleteFrom(name).execute();
}
