import type { OpenRunRepository } from "../../../ports/open-run-repository.ts";
import type { RunStep } from "../store.ts";

export function createMemoryOpenRunRepository(run: RunStep): OpenRunRepository {
  return {
    create: (openRun) =>
      run(({ openRuns }) => {
        openRuns.set(openRun.id, structuredClone(openRun));
      }),

    list: () => run(({ openRuns }) => structuredClone([...openRuns.values()])),

    remove: (id) =>
      run(({ openRuns }) => {
        const openRun = openRuns.get(id) ?? null;
        openRuns.delete(id);
        return openRun;
      }),
  };
}
