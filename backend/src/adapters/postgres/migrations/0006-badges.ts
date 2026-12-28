import type { Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  // The key alone makes sure that nobody gets a badge twice.
  await db.schema
    .createTable("user_badges")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("badge", "varchar(20)", (column) => column.notNull())
    .addColumn("earned_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("user_badges_pk", ["user_id", "badge"])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("user_badges").execute();
}
