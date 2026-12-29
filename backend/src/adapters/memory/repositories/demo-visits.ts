import type { DemoVisitRepository } from "../../../ports/demo-visit-repository.ts";
import { removeUser, removeWorkspace, type RunStep } from "../store.ts";

export function createMemoryDemoVisitRepository(run: RunStep): DemoVisitRepository {
  return {
    create: (visit) =>
      run(({ demoVisits }) => {
        demoVisits.set(visit.id, { ...visit });
      }),

    findByVisitor: (visitorHash) =>
      run(({ demoVisits }) => {
        const visit = [...demoVisits.values()].find((candidate) => candidate.visitorHash === visitorHash);
        return visit ? { ...visit } : null;
      }),

    touch: (id, now) =>
      run(({ demoVisits }) => {
        const visit = demoVisits.get(id);
        if (visit) visit.lastSeenAt = now;
      }),

    count: () => run(({ demoVisits }) => demoVisits.size),

    removeOld: ({ startedBefore, quietSince }) =>
      run((store) => {
        const old = [...store.demoVisits.values()].filter(
          (visit) => visit.createdAt < startedBefore || visit.lastSeenAt < quietSince,
        );
        for (const { id } of old) {
          store.demoVisits.delete(id);
          for (const user of [...store.users.values()]) if (user.workspaceId === id) removeUser(store, user.id);
          removeWorkspace(store, id);
        }
        return old.length;
      }),
  };
}
