import type { RateLimitRepository } from "./rate-limit-repository.ts";
import type { TaskRunRepository } from "./task-run-repository.ts";

/** All repositories, grouped so that a service gets them together and a transaction can hand out its own set. */
export interface Repositories {
  rateLimits: RateLimitRepository;
  taskRuns: TaskRunRepository;
}

export interface Database {
  /** For single steps outside a transaction. */
  readonly repositories: Repositories;

  /**
   * Runs `work` completely or not at all. If it throws, nothing is saved and the error is passed on.
   * Use only the repositories that `work` receives: the others would wait for a connection that this one holds.
   */
  transaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T>;

  /** Makes a small real query. Throws when the database cannot answer or has no tables yet. */
  check(): Promise<void>;

  close(): Promise<void>;
}
