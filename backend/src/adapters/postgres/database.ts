import type { Kysely } from "kysely";
import type { Database, Repositories } from "../../ports/database.ts";
import { createChallengeRepository } from "./repositories/challenges.ts";
import { createDemoVisitRepository } from "./repositories/demo-visits.ts";
import { createOpenRunRepository } from "./repositories/open-runs.ts";
import { createRateLimitRepository } from "./repositories/rate-limits.ts";
import { createSavedResultRepository } from "./repositories/saved-results.ts";
import { createSessionRepository } from "./repositories/sessions.ts";
import { createTaskRunRepository } from "./repositories/task-runs.ts";
import { createTwoFactorRepository } from "./repositories/two-factor.ts";
import { createUsageRepository } from "./repositories/usage.ts";
import { createUserRepository } from "./repositories/users.ts";
import type { Tables } from "./schema.ts";

export function createPostgresDatabase(db: Kysely<Tables>): Database {
  return {
    repositories: createRepositories(db),
    transaction: (work) => db.transaction().execute((transaction) => work(createRepositories(transaction))),
    async check() {
      await db.selectFrom("task_runs").select("task").limit(1).execute();
    },
    close: () => db.destroy(),
  };
}

function createRepositories(db: Kysely<Tables>): Repositories {
  return {
    users: createUserRepository(db),
    sessions: createSessionRepository(db),
    challenges: createChallengeRepository(db),
    twoFactor: createTwoFactorRepository(db),
    demoVisits: createDemoVisitRepository(db),
    rateLimits: createRateLimitRepository(db),
    taskRuns: createTaskRunRepository(db),
    usage: createUsageRepository(db),
    openRuns: createOpenRunRepository(db),
    savedResults: createSavedResultRepository(db),
  };
}
