import type { Insertable, Kysely, Selectable } from "kysely";
import type { Application, ApplicationEvent, ApplicationRepository, NewApplication } from "../../../ports/application-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import type { ApplicationTable, Tables } from "../schema.ts";

export function createApplicationRepository(db: Kysely<Tables>): ApplicationRepository {
  /** What people have sent for these jobs. The one place that keeps everyone else out. */
  const received = (scope: Scope, jobIds: string[]) =>
    db
      .selectFrom("applications")
      .innerJoin("users", "users.id", "applications.applicant_id")
      .where("applications.workspace_id", "in", [...scope.reads])
      .where("applications.job_id", "in", jobIds)
      .where("users.status", "=", "active");

  async function addEvents(events: ApplicationEvent[]): Promise<void> {
    if (events.length === 0) return;
    await db
      .insertInto("application_events")
      .values(events.map(toEventRow))
      .execute();
  }

  return {
    async create(scope, application, event) {
      const { numInsertedOrUpdatedRows } = await db
        .insertInto("applications")
        .values(toApplicationRow(application, workspaceToWrite(scope)))
        .onConflict((conflict) => conflict.constraint("applications_once").doNothing())
        .executeTakeFirst();
      if (numInsertedOrUpdatedRows !== 1n) return false;
      await addEvents([event]);
      return true;
    },

    async ofApplicant(applicantId) {
      const rows = await db
        .selectFrom("applications")
        .selectAll()
        .where("applicant_id", "=", applicantId)
        .orderBy("created_at", "desc")
        .orderBy("id")
        .execute();
      return rows.map(toApplication);
    },

    async ofApplicantFor(applicantId, jobIds) {
      if (jobIds.length === 0) return [];
      const rows = await db
        .selectFrom("applications")
        .selectAll()
        .where("applicant_id", "=", applicantId)
        .where("job_id", "in", jobIds)
        .execute();
      return rows.map(toApplication);
    },

    async find(scope, id) {
      const row = await db
        .selectFrom("applications")
        .selectAll()
        .where("id", "=", id)
        .where("workspace_id", "in", [...scope.reads])
        .executeTakeFirst();
      return row ? toApplication(row) : null;
    },

    async ofJob(scope, jobId, { limit, offset }) {
      const all = received(scope, [jobId]);
      const rows = await all
        .selectAll("applications")
        .select(["users.display_name", "users.username", "users.is_public", "users.is_sample"])
        .orderBy("applications.created_at", "desc")
        .orderBy("applications.id")
        .limit(limit)
        .offset(offset)
        .execute();
      const { total } = await all.select(({ fn }) => fn.countAll<string>().as("total")).executeTakeFirstOrThrow();
      const found = rows.map((row) => ({
        ...toApplication(row),
        applicant: { displayName: row.display_name, username: row.username, isPublic: row.is_public, isSample: row.is_sample },
      }));
      return { applications: found, total: Number(total) };
    },

    async count(scope, jobIds) {
      if (jobIds.length === 0) return new Map();
      const rows = await received(scope, jobIds)
        .where("applications.status", "!=", "withdrawn")
        .groupBy(["applications.job_id", "applications.status"])
        .select(({ fn }) => ["applications.job_id", "applications.status", fn.countAll<string>().as("count")])
        .execute();
      const counts = new Map<string, { total: number; received: number }>();
      for (const { job_id, status, count } of rows) {
        const seen = counts.get(job_id!) ?? { total: 0, received: 0 };
        seen.total += Number(count);
        if (status === "received") seen.received += Number(count);
        counts.set(job_id!, seen);
      }
      return counts;
    },

    async events(applicationIds) {
      if (applicationIds.length === 0) return [];
      const rows = await db
        .selectFrom("application_events")
        .selectAll()
        .where("application_id", "in", applicationIds)
        .orderBy("created_at")
        .orderBy("id")
        .execute();
      return rows.map(({ id, application_id, status, created_at }) => ({ id, applicationId: application_id, status, createdAt: created_at }));
    },

    async setStatus(scope, event, from) {
      if (scope.writes === null) return false;
      const { numUpdatedRows } = await db
        .updateTable("applications")
        .set({ status: event.status, updated_at: event.createdAt })
        .where("id", "=", event.applicationId)
        .where("workspace_id", "=", scope.writes)
        .where("status", "in", [...from])
        .executeTakeFirst();
      if (numUpdatedRows !== 1n) return false;
      await addEvents([event]);
      return true;
    },

    async replaceSamples(applications, events) {
      await db.deleteFrom("applications").where("workspace_id", "=", sampleWorkspace).execute();
      if (applications.length === 0) return;
      await db.insertInto("applications").values(applications.map((application) => toApplicationRow(application, sampleWorkspace))).execute();
      await addEvents(events);
    },
  };
}

const toApplication = (row: Selectable<ApplicationTable>): Application => ({
  id: row.id,
  workspaceId: row.workspace_id,
  jobId: row.job_id,
  applicantId: row.applicant_id,
  jobTitle: row.job_title,
  companyName: row.company_name,
  isSampleJob: row.is_sample_job,
  isAutomatic: row.is_automatic,
  usesSampleCv: row.uses_sample_cv,
  cvFileId: row.cv_file_id,
  note: row.note,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const toApplicationRow = (application: NewApplication, workspaceId: string): Insertable<ApplicationTable> => ({
  id: application.id,
  workspace_id: workspaceId,
  job_id: application.jobId,
  applicant_id: application.applicantId,
  job_title: application.jobTitle,
  company_name: application.companyName,
  is_sample_job: application.isSampleJob,
  is_automatic: application.isAutomatic,
  uses_sample_cv: application.usesSampleCv,
  cv_file_id: application.cvFileId,
  note: application.note,
  status: application.status,
  created_at: application.createdAt,
  updated_at: application.updatedAt,
});

export const toEventRow = ({ id, applicationId, status, createdAt }: ApplicationEvent) => ({
  ...{ id, application_id: applicationId, status, created_at: createdAt },
});
