import type { TaskRun } from "../../ports/task-run-repository.ts";

/** Everything that the in-memory database knows. Only plain data, so that it can be copied for a transaction. */
export interface Store {
  rateLimits: Map<string, { hits: number; expiresAt: Date }>;
  taskRuns: Map<string, TaskRun>;
}

export function emptyStore(): Store {
  return { rateLimits: new Map(), taskRuns: new Map() };
}

/** How a repository reaches the store: at once inside a transaction, or in order with all other steps outside. */
export type RunStep = <T>(step: (store: Store) => T) => Promise<T>;

/** Joins the parts of a key so that ("a", "b:c") and ("a:b", "c") stay different. */
export function keyOf(...parts: (string | Date)[]): string {
  return JSON.stringify(parts);
}
