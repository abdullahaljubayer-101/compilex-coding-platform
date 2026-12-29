import type { Kysely } from "kysely";

// Migrations use `Kysely<unknown>` and not our table types, because they must keep working when the types change.

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("rate_limits")
    .addColumn("bucket", "varchar(200)", (column) => column.notNull())
    .addColumn("window_start", "timestamptz", (column) => column.notNull())
    .addColumn("hits", "integer", (column) => column.notNull())
    .addColumn("expires_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("rate_limits_pk", ["bucket", "window_start"])
    .execute();
  await db.schema.createIndex("rate_limits_expires_at").on("rate_limits").column("expires_at").execute();

  await db.schema
    .createTable("task_runs")
    .addColumn("task", "varchar(100)", (column) => column.notNull())
    .addColumn("run_key", "varchar(100)", (column) => column.notNull())
    .addColumn("started_at", "timestamptz", (column) => column.notNull())
    .addColumn("finished_at", "timestamptz")
    .addColumn("result", "text")
    .addPrimaryKeyConstraint("task_runs_pk", ["task", "run_key"])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("task_runs").execute();
  await db.schema.dropTable("rate_limits").execute();
}
