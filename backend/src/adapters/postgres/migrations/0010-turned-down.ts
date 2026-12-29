import { sql, type Kysely } from "kysely";
import { schemaName } from "../schema.ts";

/** When an admin has said no. Only a new yes empties it, so it also says who has lost the applications. */
export async function up(db: Kysely<unknown>): Promise<void> {
  for (const [table, kind] of [["companies", "company"], ["jobs", "job"]] as const) {
    await db.schema.alterTable(table).addColumn("turned_down_at", "timestamptz").execute();
    // What was turned down before this column was there: the last decision counts, whatever the employer did after it.
    await sql`
      update ${sql.table(`${schemaName}.${table}`)} as item set turned_down_at = last.created_at
      from (
        select distinct on (target_id) target_id, action, created_at from ${sql.table(`${schemaName}.audit_log`)}
        where action in (${`${kind}.approved`}, ${`${kind}.rejected`}) order by target_id, created_at desc
      ) as last
      where last.target_id = item.id and last.action = ${`${kind}.rejected`}`.execute(db);
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ["companies", "jobs"]) await db.schema.alterTable(table).dropColumn("turned_down_at").execute();
}
