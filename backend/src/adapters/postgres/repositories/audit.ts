import type { Kysely } from "kysely";
import type { AuditRepository } from "../../../ports/audit-repository.ts";
import { workspaceToWrite } from "../../../ports/scope.ts";
import type { Tables } from "../schema.ts";

export function createAuditRepository(db: Kysely<Tables>): AuditRepository {
  return {
    async add(scope, { id, actorId, action, targetId, detail, createdAt }) {
      await db
        .insertInto("audit_log")
        .values({ id, workspace_id: workspaceToWrite(scope), actor_id: actorId, action, target_id: targetId, detail, created_at: createdAt })
        .execute();
    },

    async list(scope, limit) {
      const rows = await db
        .selectFrom("audit_log")
        .selectAll()
        .where("workspace_id", "in", [...scope.reads])
        .orderBy("created_at", "desc")
        .orderBy("id")
        .limit(limit)
        .execute();
      return rows.map(({ id, actor_id, action, target_id, detail, created_at }) => ({ id, actorId: actor_id, action, targetId: target_id, detail, createdAt: created_at }));
    },
  };
}
