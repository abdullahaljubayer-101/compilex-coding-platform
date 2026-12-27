import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("users")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("auth_subject", "varchar(64)")
    .addColumn("email", "varchar(254)", (column) => column.notNull())
    .addColumn("role", "varchar(20)", (column) => column.notNull().check(sql`role in ('learner', 'employer', 'admin')`))
    .addColumn("status", "varchar(20)", (column) => column.notNull().check(sql`status in ('active', 'suspended')`))
    .addColumn("is_sample", "boolean", (column) => column.notNull())
    .addColumn("username", "varchar(30)", (column) => column.notNull())
    .addColumn("display_name", "varchar(60)", (column) => column.notNull())
    .addColumn("bio", "varchar(300)", (column) => column.notNull())
    .addColumn("links", "json", (column) => column.notNull())
    .addColumn("is_public", "boolean", (column) => column.notNull())
    .addColumn("welcomed_at", "timestamptz")
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addUniqueConstraint("users_auth_subject", ["auth_subject"])
    .addUniqueConstraint("users_username", ["workspace_id", "username"])
    .execute();
  await db.schema.createIndex("users_newest").on("users").columns(["workspace_id", "created_at"]).execute();

  await db.schema
    .createTable("sessions")
    .addColumn("token_hash", "varchar(64)", (column) => column.primaryKey())
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("state", "varchar(20)", (column) =>
      column.notNull().check(sql`state in ('pending_second_step', 'active')`),
    )
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("last_used_at", "timestamptz", (column) => column.notNull())
    .addColumn("expires_at", "timestamptz", (column) => column.notNull())
    .addColumn("device_label", "varchar(80)", (column) => column.notNull())
    .execute();
  await db.schema.createIndex("sessions_user_id").on("sessions").column("user_id").execute();
  await db.schema.createIndex("sessions_expires_at").on("sessions").column("expires_at").execute();

  await db.schema
    .createTable("email_challenges")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("purpose", "varchar(20)", (column) => column.notNull())
    .addColumn("code_hash", "varchar(64)", (column) => column.notNull())
    .addColumn("details_encrypted", "text", (column) => column.notNull())
    .addColumn("tries", "integer", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("expires_at", "timestamptz", (column) => column.notNull())
    .addColumn("used_at", "timestamptz")
    .execute();
  await db.schema.createIndex("email_challenges_expires_at").on("email_challenges").column("expires_at").execute();

  await db.schema
    .createTable("two_factor")
    .addColumn("user_id", "uuid", (column) => column.primaryKey().references("users.id").onDelete("cascade"))
    .addColumn("secret_encrypted", "text", (column) => column.notNull())
    .addColumn("enabled_at", "timestamptz")
    .addColumn("last_used_step", "integer")
    .execute();

  await db.schema
    .createTable("recovery_codes")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("code_hash", "varchar(64)", (column) => column.notNull())
    .addColumn("used_at", "timestamptz")
    .addPrimaryKeyConstraint("recovery_codes_pk", ["user_id", "code_hash"])
    .execute();

  await db.schema
    .createTable("demo_visits")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("visitor_hash", "varchar(64)", (column) => column.notNull().unique())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("last_seen_at", "timestamptz", (column) => column.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ["demo_visits", "recovery_codes", "two_factor", "email_challenges", "sessions", "users"]) {
    await db.schema.dropTable(table).execute();
  }
}
