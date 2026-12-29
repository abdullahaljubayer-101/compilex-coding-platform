import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("follows")
    .addColumn("follower_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("followed_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addPrimaryKeyConstraint("follows_pk", ["follower_id", "followed_id"])
    .addCheckConstraint("follows_nobody_themselves", sql`follower_id <> followed_id`)
    .execute();
  await db.schema.createIndex("follows_of_followed").on("follows").column("followed_id").execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("follows").execute();
}
