import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("companies")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("owner_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("name", "varchar(80)", (column) => column.notNull())
    .addColumn("website", "varchar(200)")
    .addColumn("about", "varchar(1000)", (column) => column.notNull())
    .addColumn("status", "varchar(20)", (column) => column.notNull().check(sql`status in ('pending', 'approved', 'rejected')`))
    .addColumn("review_note", "varchar(500)")
    .addColumn("is_sample", "boolean", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("updated_at", "timestamptz", (column) => column.notNull())
    .execute();
  await db.schema.createIndex("companies_owner").on("companies").column("owner_id").execute();
  await db.schema.createIndex("companies_review").on("companies").columns(["workspace_id", "status"]).execute();

  await db.schema
    .createTable("jobs")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("company_id", "uuid", (column) => column.notNull().references("companies.id").onDelete("cascade"))
    .addColumn("title", "varchar(100)", (column) => column.notNull())
    .addColumn("location", "varchar(80)", (column) => column.notNull())
    .addColumn("is_remote", "boolean", (column) => column.notNull())
    .addColumn("type", "varchar(20)", (column) => column.notNull())
    .addColumn("level", "varchar(20)", (column) => column.notNull())
    .addColumn("salary", "varchar(60)")
    .addColumn("description", "varchar(5000)", (column) => column.notNull())
    .addColumn("status", "varchar(20)", (column) =>
      column.notNull().check(sql`status in ('draft', 'pending', 'published', 'rejected', 'closed')`),
    )
    .addColumn("review_note", "varchar(500)")
    .addColumn("is_sample", "boolean", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("updated_at", "timestamptz", (column) => column.notNull())
    .addColumn("published_at", "timestamptz")
    .addColumn("closes_at", "timestamptz")
    .execute();
  await db.schema.createIndex("jobs_company").on("jobs").column("company_id").execute();
  await db.schema.createIndex("jobs_open").on("jobs").columns(["workspace_id", "status", "published_at"]).execute();

  await db.schema
    .createTable("job_skills")
    .addColumn("job_id", "uuid", (column) => column.notNull().references("jobs.id").onDelete("cascade"))
    .addColumn("place", "smallint", (column) => column.notNull())
    .addColumn("skill", "varchar(30)", (column) => column.notNull())
    .addPrimaryKeyConstraint("job_skills_pk", ["job_id", "place"])
    .execute();

  await db.schema
    .createTable("files")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    // A deleted person leaves the row behind, so the nightly job still knows which file it has to remove.
    .addColumn("owner_id", "uuid", (column) => column.references("users.id").onDelete("set null"))
    .addColumn("storage_key", "varchar(80)", (column) => column.notNull().unique())
    .addColumn("original_name", "varchar(100)", (column) => column.notNull())
    .addColumn("size", "integer", (column) => column.notNull())
    .addColumn("sha256", "varchar(64)", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .execute();
  await db.schema.createIndex("files_owner").on("files").column("owner_id").execute();

  await db.schema
    .createTable("applications")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("job_id", "uuid", (column) => column.references("jobs.id").onDelete("set null"))
    .addColumn("applicant_id", "uuid", (column) => column.notNull().references("users.id").onDelete("cascade"))
    .addColumn("job_title", "varchar(100)", (column) => column.notNull())
    .addColumn("company_name", "varchar(80)", (column) => column.notNull())
    .addColumn("is_sample_job", "boolean", (column) => column.notNull())
    .addColumn("is_automatic", "boolean", (column) => column.notNull())
    .addColumn("uses_sample_cv", "boolean", (column) => column.notNull())
    .addColumn("cv_file_id", "uuid", (column) => column.references("files.id").onDelete("set null"))
    .addColumn("note", "varchar(1000)", (column) => column.notNull())
    .addColumn("status", "varchar(20)", (column) =>
      column.notNull().check(sql`status in ('received', 'in_review', 'interview', 'offer', 'rejected', 'withdrawn')`),
    )
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("updated_at", "timestamptz", (column) => column.notNull())
    // This alone makes sure that nobody applies twice for the same job.
    .addUniqueConstraint("applications_once", ["job_id", "applicant_id"])
    .execute();
  await db.schema.createIndex("applications_applicant").on("applications").column("applicant_id").execute();
  await db.schema.createIndex("applications_cv_file").on("applications").column("cv_file_id").execute();

  await db.schema
    .createTable("application_events")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("application_id", "uuid", (column) => column.notNull().references("applications.id").onDelete("cascade"))
    .addColumn("status", "varchar(20)", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .execute();
  await db.schema.createIndex("application_events_application").on("application_events").column("application_id").execute();

  await db.schema
    .createTable("audit_log")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("workspace_id", "varchar(36)", (column) => column.notNull())
    .addColumn("actor_id", "uuid", (column) => column.references("users.id").onDelete("set null"))
    .addColumn("action", "varchar(40)", (column) => column.notNull())
    .addColumn("target_id", "uuid", (column) => column.notNull())
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .execute();
  await db.schema.createIndex("audit_log_newest").on("audit_log").columns(["workspace_id", "created_at"]).execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of ["audit_log", "application_events", "applications", "files", "job_skills", "jobs", "companies"]) {
    await db.schema.dropTable(table).execute();
  }
}
