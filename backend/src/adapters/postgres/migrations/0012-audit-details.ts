import type { Kysely } from "kysely";

/** What exactly has changed, like "learner to employer". Older entries have none. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable("audit_log").addColumn("detail", "varchar(200)").execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable("audit_log").dropColumn("detail").execute();
}
