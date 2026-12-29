import type { Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("ai_consents")
    .addColumn("user_id", "uuid", (column) => column.primaryKey().references("users.id").onDelete("cascade"))
    .addColumn("notice_version", "integer", (column) => column.notNull())
    .addColumn("accepted_at", "timestamptz", (column) => column.notNull())
    .execute();

  await db.schema
    .createTable("ai_chats")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("title", "varchar(120)", (column) => column.notNull())
    .addColumn("problem_slug", "varchar(60)")
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("updated_at", "timestamptz", (column) => column.notNull())
    .execute();
  await db.schema.createIndex("ai_chats_of_user").on("ai_chats").columns(["user_id", "updated_at"]).execute();

  await db.schema
    .createTable("ai_messages")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("chat_id", "uuid", (column) => column.notNull().references("ai_chats.id").onDelete("cascade"))
    .addColumn("place", "integer", (column) => column.notNull())
    .addColumn("role", "varchar(10)", (column) => column.notNull())
    .addColumn("task", "varchar(10)", (column) => column.notNull())
    .addColumn("text", "text", (column) => column.notNull())
    .addColumn("company", "varchar(40)")
    .addColumn("is_cut", "boolean", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addUniqueConstraint("ai_messages_place", ["chat_id", "place"])
    .execute();

  await db.schema
    .createTable("ai_provider_state")
    .addColumn("provider", "varchar(100)", (column) => column.primaryKey())
    .addColumn("blocked_until", "timestamptz", (column) => column.notNull())
    .addColumn("reason", "varchar(20)", (column) => column.notNull())
    .addColumn("detail", "varchar(200)", (column) => column.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ["ai_provider_state", "ai_messages", "ai_chats", "ai_consents"]) await db.schema.dropTable(table).execute();
}
