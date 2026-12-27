import type { Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("submissions")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    // The problems are files of this project, so there is no table to point to.
    .addColumn("problem_slug", "varchar(60)", (column) => column.notNull())
    .addColumn("problem_version", "varchar(64)", (column) => column.notNull())
    .addColumn("language", "varchar(20)", (column) => column.notNull())
    .addColumn("code", "text", (column) => column.notNull())
    .addColumn("code_hash", "varchar(64)", (column) => column.notNull())
    .addColumn("verdict", "varchar(20)", (column) => column.notNull())
    .addColumn("passed", "integer", (column) => column.notNull())
    .addColumn("total", "integer", (column) => column.notNull())
    .addColumn("result", "text")
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addUniqueConstraint("submissions_same_code", ["user_id", "problem_slug", "code_hash"])
    .execute();
  await db.schema
    .createIndex("submissions_of_problem")
    .on("submissions")
    .columns(["workspace_id", "problem_slug", "verdict"])
    .execute();

  await db.schema
    .createTable("drafts")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("problem_slug", "varchar(60)", (column) => column.notNull())
    .addColumn("language", "varchar(20)", (column) => column.notNull())
    .addColumn("code", "text", (column) => column.notNull())
    .addColumn("updated_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("drafts_pk", ["user_id", "problem_slug", "language"])
    .execute();

  await db.schema
    .createTable("bookmarks")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("target_type", "varchar(20)", (column) => column.notNull())
    .addColumn("target_id", "varchar(60)", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("bookmarks_pk", ["user_id", "target_type", "target_id"])
    .execute();

  // The key alone makes sure that nobody gets the same points twice.
  await db.schema
    .createTable("xp_events")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("reason", "varchar(20)", (column) => column.notNull())
    .addColumn("ref", "varchar(60)", (column) => column.notNull())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("amount", "integer", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("xp_events_pk", ["user_id", "reason", "ref"])
    .execute();
  await db.schema.createIndex("xp_events_newest").on("xp_events").columns(["workspace_id", "created_at"]).execute();

  await db.schema
    .createTable("weekly_challenges")
    .addColumn("week_start", "varchar(10)", (column) => column.primaryKey())
    .addColumn("problem_slug", "varchar(60)", (column) => column.notNull())
    .addColumn("bonus_xp", "integer", (column) => column.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ["weekly_challenges", "xp_events", "bookmarks", "drafts", "submissions"]) {
    await db.schema.dropTable(table).execute();
  }
}
