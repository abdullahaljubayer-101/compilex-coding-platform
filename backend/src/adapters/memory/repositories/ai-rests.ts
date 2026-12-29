import type { AiRestRepository } from "../../../ports/ai-rest-repository.ts";
import type { RunStep } from "../store.ts";

export function createMemoryAiRestRepository(run: RunStep): AiRestRepository {
  return {
    list: () => run(({ aiRests }) => [...aiRests.values()].sort((a, b) => (a.provider < b.provider ? -1 : 1)).map((rest) => ({ ...rest }))),
    save: (rest) => run(({ aiRests }) => void aiRests.set(rest.provider, { ...rest })),
  };
}
