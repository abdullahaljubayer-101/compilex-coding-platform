import type { AuditEntry, AuditRepository } from "../../../ports/audit-repository.ts";
import { sampleWorkspace, workspaceToWrite } from "../../../ports/scope.ts";
import { removeWhere, type RunStep, type Store } from "../store.ts";

export function createMemoryAuditRepository(run: RunStep): AuditRepository {
  return {
    add: (scope, entry) => run(({ audit }) => void audit.set(entry.id, { ...entry, workspaceId: workspaceToWrite(scope) })),

    list: (scope, { actions, limit, offset }) =>
      run((store) => {
        const matching = [...store.audit.values()]
          .filter(({ workspaceId, action }) => scope.reads.includes(workspaceId) && (!actions || actions.includes(action)))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1));
        const entries = matching.slice(offset, offset + limit).map(({ workspaceId, ...entry }) => {
          const actor = store.users.get(entry.actorId ?? "");
          return { ...entry, actor: actor ? { displayName: actor.displayName, isSample: actor.isSample } : null, target: nameOf(store, entry) };
        });
        return { entries, total: matching.length };
      }),

    replaceSamples: (entries) =>
      run(({ audit }) => {
        removeWhere(audit, ({ workspaceId }) => workspaceId === sampleWorkspace);
        for (const entry of entries) audit.set(entry.id, { ...entry, workspaceId: sampleWorkspace });
      }),
  };
}

function nameOf({ users, companies, jobs, applications }: Store, { action, targetId }: AuditEntry): string | null {
  const [type] = action.split(".");
  if (type === "user") return users.get(targetId)?.displayName ?? null;
  if (type === "company") return companies.get(targetId)?.name ?? null;
  if (type === "job") {
    const job = jobs.get(targetId);
    return job ? `${job.title} at ${companies.get(job.companyId)!.name}` : null;
  }
  const application = type === "cv" ? applications.get(targetId) : undefined;
  return application ? `${users.get(application.applicantId)!.displayName}, ${application.jobTitle}` : null;
}
