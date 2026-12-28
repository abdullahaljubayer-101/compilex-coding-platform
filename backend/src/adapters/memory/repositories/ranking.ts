import type { BoardEntry, RankingRepository } from "../../../ports/ranking-repository.ts";
import type { Scope } from "../../../ports/scope.ts";
import type { RunStep, Store } from "../store.ts";

export function createMemoryRankingRepository(run: RunStep): RankingRepository {
  return {
    place: (scope, readerId, userId) =>
      run((store) => {
        const everyone = rankLearners(store, scope, readerId, null);
        const own = everyone.find((person) => person.userId === userId);
        return own ? { xp: own.xp, rank: own.rank, people: everyone.filter(({ xp }) => xp > 0).length } : null;
      }),

    board: (scope, { readerId, from, among, limit, offset }) =>
      run((store) => {
        const everyone = rankLearners(store, scope, readerId, from, among);
        const listed = everyone
          .filter(({ xp }) => among !== null || xp > 0)
          .sort((a, b) => b.xp - a.xp || a.reachedAt - b.reachedAt || (a.userId < b.userId ? -1 : 1))
          .map(({ reachedAt, ...entry }) => entry);
        return {
          entries: listed.slice(offset, offset + limit),
          own: listed.find(({ userId }) => userId === readerId) ?? null,
          total: listed.length,
        };
      }),
  };
}

function rankLearners(store: Store, scope: Scope, readerId: string | null, from: Date | null, among: string[] | null = null) {
  const people = [...store.users.values()]
    .filter(({ workspaceId, role, status }) => scope.reads.includes(workspaceId) && role === "learner" && status === "active")
    .filter(({ id, isPublic }) => (isPublic || id === readerId) && (among === null || among.includes(id)))
    .map(({ id: userId, username, displayName, isSample }) => {
      const events = [...store.xp.values()].filter((event) => event.userId === userId);
      const counted = events.filter(({ createdAt }) => from === null || createdAt >= from);
      const sum = (list: typeof events) => list.reduce((total, { amount }) => total + amount, 0);
      return {
        ...{ userId, username, displayName, isSample },
        xp: sum(counted),
        solved: counted.filter(({ reason }) => reason === "problem_solved").length,
        totalXp: sum(events),
        // Nobody without points has reached anything, so they come last.
        reachedAt: counted.length > 0 ? Math.max(...counted.map(({ createdAt }) => createdAt.getTime())) : Number.POSITIVE_INFINITY,
      };
    });

  const rankBy = (pointsOf: (person: (typeof people)[number]) => number, person: (typeof people)[number]) =>
    pointsOf(person) > 0 ? people.filter((other) => pointsOf(other) > pointsOf(person)).length + 1 : null;
  return people.map((person): BoardEntry & { reachedAt: number } => ({
    ...person,
    rank: rankBy(({ xp }) => xp, person),
    totalRank: rankBy(({ totalXp }) => totalXp, person),
    rankBefore: rankBy(({ xp, totalXp }) => totalXp - xp, person),
  }));
}
