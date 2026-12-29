import type { Insertable, Kysely } from "kysely";
import type { AuditEntry, AuditRepository } from "../../../ports/audit-repository.ts";
import { sampleWorkspace, workspaceToWrite, type WorkspaceId } from "../../../ports/scope.ts";
import type { AuditTable, Tables } from "../schema.ts";

export function createAuditRepository(db: Kysely<Tables>): AuditRepository {
  /** What the entries are about. Their ids have no reference in the table, because the log stays when something goes. */
  async function namesOf(entries: Pick<AuditEntry, "action" | "targetId">[]): Promise<Map<string, string>> {
    const idsOf = (type: string) => entries.filter(({ action }) => action.startsWith(`${type}.`)).map(({ targetId }) => targetId);
    const [people, companies, jobs, applications] = [idsOf("user"), idsOf("company"), idsOf("job"), idsOf("cv")];
    const names = new Map<string, string>();
    if (people.length > 0) {
      const rows = await db.selectFrom("users").select(["id", "display_name"]).where("id", "in", people).execute();
      for (const { id, display_name } of rows) names.set(id, display_name);
    }
    if (companies.length > 0) {
      const rows = await db.selectFrom("companies").select(["id", "name"]).where("id", "in", companies).execute();
      for (const { id, name } of rows) names.set(id, name);
    }
    if (jobs.length > 0) {
      const rows = await db
        .selectFrom("jobs")
        .innerJoin("companies", "companies.id", "jobs.company_id")
        .select(["jobs.id", "jobs.title", "companies.name"])
        .where("jobs.id", "in", jobs)
        .execute();
      for (const { id, title, name } of rows) names.set(id, `${title} at ${name}`);
    }
    if (applications.length > 0) {
      const rows = await db
        .selectFrom("applications")
        .innerJoin("users", "users.id", "applications.applicant_id")
        .select(["applications.id", "users.display_name", "applications.job_title"])
        .where("applications.id", "in", applications)
        .execute();
      for (const { id, display_name, job_title } of rows) names.set(id, `${display_name}, ${job_title}`);
    }
    return names;
  }

  return {
    async add(scope, entry) {
      await db.insertInto("audit_log").values(toRow(entry, workspaceToWrite(scope))).execute();
    },

    async list(scope, { actions, limit, offset }) {
      let matching = db.selectFrom("audit_log").where("audit_log.workspace_id", "in", [...scope.reads]);
      if (actions) matching = matching.where("audit_log.action", "in", [...actions]);
      const rows = await matching
        .leftJoin("users", "users.id", "audit_log.actor_id")
        .selectAll("audit_log")
        .select(["users.display_name", "users.is_sample"])
        .orderBy("audit_log.created_at", "desc")
        .orderBy("audit_log.id")
        .limit(limit)
        .offset(offset)
        .execute();
      const { total } = await matching.select(({ fn }) => fn.countAll<string>().as("total")).executeTakeFirstOrThrow();
      const names = await namesOf(rows.map(({ action, target_id }) => ({ action, targetId: target_id })));
      const entries = rows.map(({ id, actor_id, action, target_id, detail, created_at, display_name, is_sample }) => ({
        ...{ id, actorId: actor_id, action, targetId: target_id, detail, createdAt: created_at },
        actor: display_name === null ? null : { displayName: display_name, isSample: is_sample ?? false },
        target: names.get(target_id) ?? null,
      }));
      return { entries, total: Number(total) };
    },

    async replaceSamples(entries) {
      await db.deleteFrom("audit_log").where("workspace_id", "=", sampleWorkspace).execute();
      if (entries.length > 0) await db.insertInto("audit_log").values(entries.map((entry) => toRow(entry, sampleWorkspace))).execute();
    },
  };
}

const toRow = ({ id, actorId, action, targetId, detail, createdAt }: AuditEntry, workspaceId: WorkspaceId): Insertable<AuditTable> => ({
  ...{ id, workspace_id: workspaceId, actor_id: actorId, action, target_id: targetId, detail, created_at: createdAt },
});
