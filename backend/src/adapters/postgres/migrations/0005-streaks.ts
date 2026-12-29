import { sql, type Kysely } from "kysely";
import { schemaName } from "../schema.ts";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("activity_days")
    .addColumn("user_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("day", "varchar(10)", (column) => column.notNull())
    .addPrimaryKeyConstraint("activity_days_pk", ["user_id", "day"])
    .execute();

  // Right answers from before this table was there. The first answer with the same code keeps its date.
  await sql`
    insert into ${sql.table(`${schemaName}.activity_days`)} (user_id, day)
    select distinct submissions.user_id, to_char(submissions.created_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD')
    from ${sql.table(`${schemaName}.submissions`)} as submissions
    inner join ${sql.table(`${schemaName}.users`)} as users on users.id = submissions.user_id
    where submissions.verdict = 'accepted' and users.role = 'learner'
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("activity_days").execute();
}
