import type { SavedResultRepository } from "../../../ports/saved-result-repository.ts";
import { removeWhere, type RunStep } from "../store.ts";

export function createMemorySavedResultRepository(run: RunStep): SavedResultRepository {
  return {
    find: (key) => run(({ savedResults }) => savedResults.get(key)?.result ?? null),

    save: (key, result, createdAt) =>
      run(({ savedResults }) => {
        if (!savedResults.has(key)) savedResults.set(key, { result, createdAt });
      }),

    removeBefore: (time) => run(({ savedResults }) => removeWhere(savedResults, ({ createdAt }) => createdAt < time)),
  };
}
