import type { RankingRepository } from "../../../ports/ranking-repository.ts";
import type { Scope } from "../../../ports/scope.ts";
import type { RunStep, Store } from "../store.ts";

export function createMemoryRankingRepository(run: RunStep): RankingRepository {
  return {
    place: (scope, readerId, userId) =>
      run((store) => {
        const everyone = pointsOfLearners(store, scope, readerId);
        const own = everyone.find((person) => person.userId === userId);
        if (!own) return null;
        const better = everyone.filter(({ xp }) => xp > own.xp).length;
        return { xp: own.xp, rank: own.xp > 0 ? better + 1 : null, people: everyone.filter(({ xp }) => xp > 0).length };
      }),
  };
}

function pointsOfLearners(store: Store, scope: Scope, readerId: string | null) {
  return [...store.users.values()]
    .filter(({ workspaceId, role, status }) => scope.reads.includes(workspaceId) && role === "learner" && status === "active")
    .filter(({ id, isPublic }) => isPublic || id === readerId)
    .map(({ id: userId }) => ({
      userId,
      xp: [...store.xp.values()].filter((event) => event.userId === userId).reduce((sum, { amount }) => sum + amount, 0),
    }));
}
