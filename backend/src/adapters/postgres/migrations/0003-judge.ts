import type { Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("usage_counters")
    .addColumn("bucket", "varchar(120)", (column) => column.notNull())
    // Text and not a date, because a date would be moved into the time zone of whoever reads it.
    .addColumn("day", "varchar(10)", (column) => column.notNull())
    .addColumn("runs", "integer", (column) => column.notNull())
    .addColumn("cpu_ms", "bigint", (column) => column.notNull())
    .addPrimaryKeyConstraint("usage_counters_pk", ["bucket", "day"])
    .execute();
  await db.schema.createIndex("usage_counters_day").on("usage_counters").column("day").execute();

  await db.schema
    .createTable("open_runs")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("buckets", "text", (column) => column.notNull())
    .addColumn("day", "varchar(10)", (column) => column.notNull())
    .addColumn("ends_by", "timestamptz", (column) => column.notNull())
    .execute();

  await db.schema
    .createTable("saved_results")
    .addColumn("key", "varchar(64)", (column) => column.primaryKey())
    .addColumn("result", "text", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .execute();
  await db.schema.createIndex("saved_results_created_at").on("saved_results").column("created_at").execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("saved_results").execute();
  await db.schema.dropTable("open_runs").execute();
  await db.schema.dropTable("usage_counters").execute();
}
