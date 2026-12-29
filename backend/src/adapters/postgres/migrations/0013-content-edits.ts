import { sql, type Kysely } from "kysely";
import { schemaName } from "../schema.ts";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("content_edits")
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("type", "varchar(10)", (column) => column.notNull())
    .addColumn("slug", "varchar(121)", (column) => column.notNull())
    .addColumn("texts", "jsonb", (column) => column.notNull())
    .addColumn("is_hidden", "boolean", (column) => column.notNull())
    .addColumn("edited_by", "uuid", (column) => column.references("users.id").onDelete("set null"))
    .addColumn("updated_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("content_edits_pkey", ["workspace_id", "type", "slug"])
    .execute();

  // A problem or a lesson has a name and no number.
  await db.schema.alterTable("audit_log").alterColumn("target_id", (column) => column.setDataType("varchar(140)")).execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  const auditLog = sql.table(`${schemaName}.audit_log`);
  await sql`delete from ${auditLog} where action like 'content.%'`.execute(db);
  await sql`alter table ${auditLog} alter column target_id type uuid using target_id::uuid`.execute(db);
  await db.schema.dropTable("content_edits").execute();
}
