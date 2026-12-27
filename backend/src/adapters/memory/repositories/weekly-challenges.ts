import type { WeeklyChallengeRepository } from "../../../ports/weekly-challenge-repository.ts";
import type { RunStep } from "../store.ts";

export function createMemoryWeeklyChallengeRepository(run: RunStep): WeeklyChallengeRepository {
  return {
    list: (limit) =>
      run(({ weeklyChallenges }) =>
        [...weeklyChallenges.values()].sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1)).slice(0, limit),
      ),

    save: (challenge) =>
      run(({ weeklyChallenges }) => {
        const first = weeklyChallenges.get(challenge.weekStart) ?? challenge;
        weeklyChallenges.set(challenge.weekStart, first);
        return first;
      }),
  };
}
