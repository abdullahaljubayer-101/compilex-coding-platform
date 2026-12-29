import { auditActions, type AuditAction, type AuditLog, type AuditQuery, type AuditTopic, type World } from "@compilex/shared";
import { isDemoUser } from "../../policies/permissions.ts";
import { scopeOf } from "../../policies/scope.ts";
import type { Repositories } from "../../ports/database.ts";
import { liveWorkspace, sampleWorkspace, type Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { contentTarget, type ContentAdminService } from "../content/content-admin.ts";

/** What admins have changed, and which CVs they have opened. Nobody can change or delete an entry on the site. */
export interface AuditLogService {
  read(admin: User, query: AuditQuery): Promise<AuditLog>;
}

const pageSize = 20;

const startsOf: Record<Exclude<AuditTopic, "all">, string[]> = {
  people: ["user."],
  jobs: ["company.", "job."],
  cvs: ["cv."],
  content: ["content."],
};

export function createAuditLogService({ audit }: Pick<Repositories, "audit">, contentAdmin: Pick<ContentAdminService, "list">): AuditLogService {
  return {
    async read(admin, { world, topic, page }) {
      const { entries, total } = await audit.list(scopeOfWorld(admin, world), {
        actions: topic === "all" ? undefined : auditActions.filter((action) => startsOf[topic].some((start) => action.startsWith(start))),
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      const pages = entries.some(({ action }) => isAboutContent(action)) ? (await contentAdmin.list(admin)).entries : [];
      const titles = new Map(pages.map((entry) => [contentTarget(entry), entry.title]));
      return {
        entries: entries.map(({ id, action, actor, actorId, target, targetId, detail, createdAt }) => ({
          ...{ id, action, targetId, detail },
          actor: actor && { name: actor.displayName, isSample: actor.isSample, isYou: actorId === admin.id },
          target: isAboutContent(action) ? (titles.get(targetId) ?? null) : target,
          at: createdAt.toISOString(),
        })),
        ...{ total, pageSize },
      };
    },
  };
}

const isAboutContent = (action: AuditAction) => action.startsWith("content.");

/** Real things and made-up ones apart. A demo admin has only made-up ones, those of the own visit included. */
export function scopeOfWorld(admin: User, world: World): Scope {
  if (isDemoUser(admin)) return { ...scopeOf(admin), writes: null };
  return { reads: world === "real" ? [liveWorkspace] : [sampleWorkspace, admin.id], writes: null };
}
