import type { Kysely } from "kysely";

/** The courses themselves are files of this project, so there is no table to point to. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("enrollments")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("target_type", "varchar(20)", (column) => column.notNull())
    .addColumn("target_slug", "varchar(60)", (column) => column.notNull())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("enrollments_pk", ["user_id", "target_type", "target_slug"])
    .execute();
  await db.schema
    .createIndex("enrollments_of_course")
    .on("enrollments")
    .columns(["target_type", "target_slug", "workspace_id"])
    .execute();

  // The key alone makes sure that a lesson is passed only once.
  await db.schema
    .createTable("passed_lessons")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("course_slug", "varchar(60)", (column) => column.notNull())
    .addColumn("lesson_slug", "varchar(60)", (column) => column.notNull())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("passed_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("passed_lessons_pk", ["user_id", "course_slug", "lesson_slug"])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ["passed_lessons", "enrollments"]) await db.schema.dropTable(table).execute();
}
