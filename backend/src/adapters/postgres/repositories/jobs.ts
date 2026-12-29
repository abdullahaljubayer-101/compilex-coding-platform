import type { Insertable, Kysely, Selectable } from "kysely";
import type { Company } from "../../../ports/company-repository.ts";
import type { Job, JobChanges, JobRepository, JobWithCompany, NewJob } from "../../../ports/job-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import type { JobTable, Tables } from "../schema.ts";
import { toApplicationRow, toEventRow } from "./applications.ts";
import { toCompany, toCompanyRow } from "./companies.ts";

type JobRow = Selectable<JobTable>;

export function createJobRepository(db: Kysely<Tables>): JobRepository {
  /** The one place that keeps rows of other workspaces out. */
  const visible = (scope: Scope) => db.selectFrom("jobs").where("jobs.workspace_id", "in", [...scope.reads]);

  const open = (scope: Scope, now: Date) =>
    visible(scope)
      .innerJoin("companies", "companies.id", "jobs.company_id")
      .innerJoin("users", "users.id", "companies.owner_id")
      .where("jobs.status", "=", "published")
      .where("companies.status", "=", "approved")
      .where("users.status", "=", "active")
      .where("users.role", "=", "employer")
      .where((is) => is.or([is("jobs.closes_at", "is", null), is("jobs.closes_at", ">", now)]));

  async function addSkills(jobs: Pick<Job, "id" | "skills">[]): Promise<void> {
    const rows = jobs.flatMap(({ id, skills }) => skills.map((skill, place) => ({ job_id: id, place, skill })));
    if (rows.length > 0) await db.insertInto("job_skills").values(rows).execute();
  }

  async function withSkills(rows: JobRow[]): Promise<Job[]> {
    if (rows.length === 0) return [];
    const skills = await db
      .selectFrom("job_skills")
      .select(["job_id", "skill"])
      .where("job_id", "in", rows.map(({ id }) => id))
      .orderBy("place")
      .execute();
    return rows.map((row) => toJob(row, skills.filter(({ job_id }) => job_id === row.id).map(({ skill }) => skill)));
  }

  async function withCompanies(rows: JobRow[]): Promise<JobWithCompany[]> {
    if (rows.length === 0) return [];
    const ids = [...new Set(rows.map(({ company_id }) => company_id))];
    const [jobs, companies] = [
      await withSkills(rows),
      new Map<string, Company>((await db.selectFrom("companies").selectAll().where("id", "in", ids).execute()).map((row) => [row.id, toCompany(row)])),
    ];
    return jobs.map((job) => ({ ...job, company: companies.get(job.companyId)! }));
  }

  return {
    async search(scope, { words, type, level, place, now, limit, offset }) {
      let matching = open(scope, now);
      if (type) matching = matching.where("jobs.type", "=", type);
      if (level) matching = matching.where("jobs.level", "=", level);
      if (place) matching = matching.where("jobs.is_remote", "=", place === "remote");
      for (const word of words) {
        const pattern = `%${word.replaceAll(/[\\%_]/g, "\\$&")}%`;
        matching = matching.where((is) =>
          is.or([
            is("jobs.title", "ilike", pattern),
            is("jobs.location", "ilike", pattern),
            is("companies.name", "ilike", pattern),
            is.exists(
              is.selectFrom("job_skills").select("place").whereRef("job_skills.job_id", "=", "jobs.id").where("skill", "ilike", pattern),
            ),
          ]),
        );
      }
      const rows = await matching
        .selectAll("jobs")
        .orderBy("jobs.published_at", "desc")
        .orderBy("jobs.id")
        .limit(limit)
        .offset(offset)
        .execute();
      const { total } = await matching.select(({ fn }) => fn.countAll<string>().as("total")).executeTakeFirstOrThrow();
      return { jobs: await withCompanies(rows), total: Number(total) };
    },

    async findOpen(scope, id, now) {
      const [job] = await withCompanies(await open(scope, now).selectAll("jobs").where("jobs.id", "=", id).execute());
      return job ?? null;
    },

    async openOnes(scope, ids, now) {
      if (ids.length === 0) return new Set();
      const rows = await open(scope, now).select("jobs.id").where("jobs.id", "in", ids).execute();
      return new Set(rows.map(({ id }) => id));
    },

    async create(scope, job) {
      await db.insertInto("jobs").values(toRow(job, workspaceToWrite(scope))).execute();
      await addSkills([job]);
    },

    async addCopy(scope, { companies, jobs, applications, events }) {
      const workspaceId = workspaceToWrite(scope);
      if (companies.length > 0) await db.insertInto("companies").values(companies.map((company) => toCompanyRow(company, workspaceId))).execute();
      if (jobs.length > 0) await db.insertInto("jobs").values(jobs.map((job) => toRow(job, workspaceId))).execute();
      await addSkills(jobs);
      if (applications.length > 0) {
        await db.insertInto("applications").values(applications.map((application) => toApplicationRow(application, workspaceId))).execute();
      }
      if (events.length > 0) await db.insertInto("application_events").values(events.map(toEventRow)).execute();
    },

    async find(scope, id) {
      const [job] = await withCompanies(await visible(scope).selectAll().where("id", "=", id).execute());
      return job ?? null;
    },

    async ofCompanies(scope, companyIds) {
      if (companyIds.length === 0) return [];
      return withSkills(
        await visible(scope).selectAll().where("company_id", "in", companyIds).orderBy("updated_at", "desc").orderBy("id").execute(),
      );
    },

    async list(scope, { statuses, limit, offset }) {
      const matching = visible(scope).where("status", "in", statuses);
      const rows = await matching.selectAll().orderBy("updated_at").orderBy("id").limit(limit).offset(offset).execute();
      const { total } = await matching.select(({ fn }) => fn.countAll<string>().as("total")).executeTakeFirstOrThrow();
      return { jobs: await withCompanies(rows), total: Number(total) };
    },

    async update(scope, id, changes, seen) {
      if (scope.writes === null) return false;
      let change = db.updateTable("jobs").set(toChangedColumns(changes)).where("id", "=", id).where("workspace_id", "=", scope.writes);
      if (seen) change = change.where("updated_at", "=", seen);
      if ((await change.executeTakeFirst()).numUpdatedRows !== 1n) return false;
      if (changes.skills) {
        await db.deleteFrom("job_skills").where("job_id", "=", id).execute();
        await addSkills([{ id, skills: changes.skills }]);
      }
      return true;
    },

    async saveSamples(jobs) {
      if (jobs.length === 0) return;
      await db
        .insertInto("jobs")
        .values(jobs.map((job) => toRow(job, sampleWorkspace)))
        .onConflict((conflict) =>
          conflict.column("id").doUpdateSet((row) => ({
            company_id: row.ref("excluded.company_id"),
            title: row.ref("excluded.title"),
            location: row.ref("excluded.location"),
            is_remote: row.ref("excluded.is_remote"),
            type: row.ref("excluded.type"),
            level: row.ref("excluded.level"),
            salary: row.ref("excluded.salary"),
            description: row.ref("excluded.description"),
            status: row.ref("excluded.status"),
            created_at: row.ref("excluded.created_at"),
            updated_at: row.ref("excluded.updated_at"),
            published_at: row.ref("excluded.published_at"),
            closes_at: row.ref("excluded.closes_at"),
          })),
        )
        .execute();
      await db.deleteFrom("job_skills").where("job_id", "in", jobs.map(({ id }) => id)).execute();
      await addSkills(jobs);
    },
  };
}

const toJob = (row: JobRow, skills: string[]): Job => ({
  id: row.id,
  workspaceId: row.workspace_id,
  companyId: row.company_id,
  title: row.title,
  location: row.location,
  isRemote: row.is_remote,
  type: row.type,
  level: row.level,
  salary: row.salary,
  skills,
  description: row.description,
  status: row.status,
  reviewNote: row.review_note,
  turnedDownAt: row.turned_down_at,
  isSample: row.is_sample,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  publishedAt: row.published_at,
  closesAt: row.closes_at,
});

const toRow = (job: NewJob, workspaceId: string): Insertable<JobTable> => ({
  id: job.id,
  workspace_id: workspaceId,
  company_id: job.companyId,
  title: job.title,
  location: job.location,
  is_remote: job.isRemote,
  type: job.type,
  level: job.level,
  salary: job.salary,
  description: job.description,
  status: job.status,
  review_note: job.reviewNote,
  turned_down_at: job.turnedDownAt,
  is_sample: job.isSample,
  created_at: job.createdAt,
  updated_at: job.updatedAt,
  published_at: job.publishedAt,
  closes_at: job.closesAt,
});

/** Kysely leaves out columns that are undefined. */
function toChangedColumns({ isRemote, reviewNote, turnedDownAt, updatedAt, publishedAt, closesAt, skills: _, ...sameName }: JobChanges) {
  return {
    ...sameName,
    is_remote: isRemote,
    review_note: reviewNote,
    turned_down_at: turnedDownAt,
    updated_at: updatedAt,
    published_at: publishedAt,
    closes_at: closesAt,
  };
}
