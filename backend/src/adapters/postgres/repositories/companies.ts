import type { Insertable, Kysely, Selectable } from "kysely";
import type { Company, CompanyChanges, CompanyRepository, NewCompany } from "../../../ports/company-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import type { CompanyTable, Tables } from "../schema.ts";

export function createCompanyRepository(db: Kysely<Tables>): CompanyRepository {
  /** The one place that keeps rows of other workspaces out. */
  const visible = (scope: Scope) => db.selectFrom("companies").where("companies.workspace_id", "in", [...scope.reads]);

  return {
    async create(scope, company) {
      await db.insertInto("companies").values(toCompanyRow(company, workspaceToWrite(scope))).execute();
    },

    async owned(scope, ownerId) {
      const rows = await visible(scope).selectAll().where("owner_id", "=", ownerId).orderBy("created_at").orderBy("id").execute();
      return rows.map(toCompany);
    },

    async find(scope, id) {
      const row = await visible(scope).selectAll().where("id", "=", id).executeTakeFirst();
      return row ? toCompany(row) : null;
    },

    async list(scope, { status, limit, offset }) {
      const matching = visible(scope).where("companies.status", "=", status);
      const rows = await matching
        .innerJoin("users", "users.id", "companies.owner_id")
        .selectAll("companies")
        .select((select) => [
          "users.display_name as owner_name",
          select
            .selectFrom("jobs")
            .whereRef("jobs.company_id", "=", "companies.id")
            .select(({ fn }) => fn.countAll<string>().as("count"))
            .as("jobs"),
        ])
        .orderBy("companies.updated_at")
        .orderBy("companies.id")
        .limit(limit)
        .offset(offset)
        .execute();
      const { total } = await matching.select(({ fn }) => fn.countAll<string>().as("total")).executeTakeFirstOrThrow();
      return {
        companies: rows.map((row) => ({ ...toCompany(row), ownerName: row.owner_name, jobs: Number(row.jobs) })),
        total: Number(total),
      };
    },

    async update(scope, id, changes, seen) {
      if (scope.writes === null) return false;
      let change = db.updateTable("companies").set(toChangedColumns(changes)).where("id", "=", id).where("workspace_id", "=", scope.writes);
      if (seen) change = change.where("updated_at", "=", seen);
      return (await change.executeTakeFirst()).numUpdatedRows === 1n;
    },

    async saveSamples(companies) {
      if (companies.length === 0) return;
      await db
        .insertInto("companies")
        .values(companies.map((company) => toCompanyRow(company, sampleWorkspace)))
        .onConflict((conflict) =>
          conflict.column("id").doUpdateSet((row) => ({
            owner_id: row.ref("excluded.owner_id"),
            name: row.ref("excluded.name"),
            website: row.ref("excluded.website"),
            about: row.ref("excluded.about"),
            status: row.ref("excluded.status"),
            created_at: row.ref("excluded.created_at"),
            updated_at: row.ref("excluded.updated_at"),
          })),
        )
        .execute();
    },
  };
}

export const toCompany = (row: Selectable<CompanyTable>): Company => ({
  id: row.id,
  workspaceId: row.workspace_id,
  ownerId: row.owner_id,
  name: row.name,
  website: row.website,
  about: row.about,
  status: row.status,
  reviewNote: row.review_note,
  turnedDownAt: row.turned_down_at,
  isSample: row.is_sample,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const toCompanyRow = (company: NewCompany, workspaceId: string): Insertable<CompanyTable> => ({
  id: company.id,
  workspace_id: workspaceId,
  owner_id: company.ownerId,
  name: company.name,
  website: company.website,
  about: company.about,
  status: company.status,
  review_note: company.reviewNote,
  turned_down_at: company.turnedDownAt,
  is_sample: company.isSample,
  created_at: company.createdAt,
  updated_at: company.updatedAt,
});

/** Kysely leaves out columns that are undefined. */
const toChangedColumns = ({ reviewNote, turnedDownAt, updatedAt, ...sameName }: CompanyChanges) => ({
  ...sameName,
  review_note: reviewNote,
  turned_down_at: turnedDownAt,
  updated_at: updatedAt,
});
