import type { Kysely } from "kysely";
import type { Database, Repositories } from "../../ports/database.ts";
import { createActivityRepository } from "./repositories/activity.ts";
import { createAiRestRepository } from "./repositories/ai-rests.ts";
import { createContentEditRepository } from "./repositories/content-edits.ts";
import { createApplicationRepository } from "./repositories/applications.ts";
import { createAuditRepository } from "./repositories/audit.ts";
import { createBadgeRepository } from "./repositories/badges.ts";
import { createBookmarkRepository } from "./repositories/bookmarks.ts";
import { createChallengeRepository } from "./repositories/challenges.ts";
import { createChatRepository } from "./repositories/chats.ts";
import { createCompanyRepository } from "./repositories/companies.ts";
import { createCvFileRepository } from "./repositories/cv-files.ts";
import { createDemoVisitRepository } from "./repositories/demo-visits.ts";
import { createDraftRepository } from "./repositories/drafts.ts";
import { createFollowRepository } from "./repositories/follows.ts";
import { createJobRepository } from "./repositories/jobs.ts";
import { createLearningRepository } from "./repositories/learning.ts";
import { createNumbersRepository } from "./repositories/numbers.ts";
import { createOpenRunRepository } from "./repositories/open-runs.ts";
import { createRankingRepository } from "./repositories/ranking.ts";
import { createRateLimitRepository } from "./repositories/rate-limits.ts";
import { createSavedResultRepository } from "./repositories/saved-results.ts";
import { createSessionRepository } from "./repositories/sessions.ts";
import { createSubmissionRepository } from "./repositories/submissions.ts";
import { createTaskRunRepository } from "./repositories/task-runs.ts";
import { createTwoFactorRepository } from "./repositories/two-factor.ts";
import { createUsageRepository } from "./repositories/usage.ts";
import { createUserRepository } from "./repositories/users.ts";
import { createWeeklyChallengeRepository } from "./repositories/weekly-challenges.ts";
import { createXpRepository } from "./repositories/xp.ts";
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
    submissions: createSubmissionRepository(db),
    drafts: createDraftRepository(db),
    bookmarks: createBookmarkRepository(db),
    xp: createXpRepository(db),
    activity: createActivityRepository(db),
    badges: createBadgeRepository(db),
    follows: createFollowRepository(db),
    ranking: createRankingRepository(db),
    learning: createLearningRepository(db),
    companies: createCompanyRepository(db),
    jobs: createJobRepository(db),
    applications: createApplicationRepository(db),
    cvFiles: createCvFileRepository(db),
    audit: createAuditRepository(db),
    chats: createChatRepository(db),
    aiRests: createAiRestRepository(db),
    contentEdits: createContentEditRepository(db),
    numbers: createNumbersRepository(db),
    weeklyChallenges: createWeeklyChallengeRepository(db),
  };
}
