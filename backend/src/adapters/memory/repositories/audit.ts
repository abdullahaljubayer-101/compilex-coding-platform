import type { AuditRepository } from "../../../ports/audit-repository.ts";
import { workspaceToWrite } from "../../../ports/scope.ts";
import type { RunStep } from "../store.ts";

export function createMemoryAuditRepository(run: RunStep): AuditRepository {
  return {
    add: (scope, entry) => run(({ audit }) => void audit.set(entry.id, { ...entry, workspaceId: workspaceToWrite(scope) })),

    list: (scope, limit) =>
      run(({ audit }) =>
        [...audit.values()]
          .filter(({ workspaceId }) => scope.reads.includes(workspaceId))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1))
          .slice(0, limit)
          .map(({ workspaceId, ...entry }) => entry),
      ),
  };
}
