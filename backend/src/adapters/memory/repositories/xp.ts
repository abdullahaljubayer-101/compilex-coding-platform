import { sampleWorkspace, workspaceToWrite } from "../../../ports/scope.ts";
import type { XpRepository } from "../../../ports/xp-repository.ts";
import { keyOf, removeWhere, requireUser, type RunStep } from "../store.ts";

export function createMemoryXpRepository(run: RunStep): XpRepository {
  return {
    add: (scope, event) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        requireUser(store, event.userId);
        const key = keyOf(event.userId, event.reason, event.ref);
        if (store.xp.has(key)) return false;
        store.xp.set(key, { ...event, workspaceId });
        return true;
      }),

    has: (userId, reason, ref) => run(({ xp }) => xp.has(keyOf(userId, reason, ref))),

    total: (ownerId) =>
      run(({ xp }) =>
        [...xp.values()].filter(({ userId }) => userId === ownerId).reduce((total, { amount }) => total + amount, 0),
      ),

    list: (ownerId) =>
      run(({ xp }) =>
        [...xp.values()]
          .filter(({ userId }) => userId === ownerId)
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.ref < b.ref ? -1 : 1))
          .map(({ workspaceId, ...event }) => event),
      ),

    count: (scope, reason, ref, since) =>
      run(
        ({ xp }) =>
          [...xp.values()].filter(
            (event) =>
              scope.reads.includes(event.workspaceId) &&
              event.reason === reason &&
              event.ref === ref &&
              event.createdAt >= since,
          ).length,
      ),

    replaceSamples: (events) =>
      run(({ xp }) => {
        removeWhere(xp, ({ workspaceId }) => workspaceId === sampleWorkspace);
        for (const event of events) {
          xp.set(keyOf(event.userId, event.reason, event.ref), { ...event, workspaceId: sampleWorkspace });
        }
      }),
  };
}
