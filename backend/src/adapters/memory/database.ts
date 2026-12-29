import type { Database, Repositories } from "../../ports/database.ts";
import { createMemoryActivityRepository } from "./repositories/activity.ts";
import { createMemoryAiRestRepository } from "./repositories/ai-rests.ts";
import { createMemoryContentEditRepository } from "./repositories/content-edits.ts";
import { createMemoryApplicationRepository } from "./repositories/applications.ts";
import { createMemoryAuditRepository } from "./repositories/audit.ts";
import { createMemoryBadgeRepository } from "./repositories/badges.ts";
import { createMemoryBookmarkRepository } from "./repositories/bookmarks.ts";
import { createMemoryChallengeRepository } from "./repositories/challenges.ts";
import { createMemoryChatRepository } from "./repositories/chats.ts";
import { createMemoryCompanyRepository } from "./repositories/companies.ts";
import { createMemoryCvFileRepository } from "./repositories/cv-files.ts";
import { createMemoryDemoVisitRepository } from "./repositories/demo-visits.ts";
import { createMemoryDraftRepository } from "./repositories/drafts.ts";
import { createMemoryFollowRepository } from "./repositories/follows.ts";
import { createMemoryJobRepository } from "./repositories/jobs.ts";
import { createMemoryLearningRepository } from "./repositories/learning.ts";
import { createMemoryNumbersRepository } from "./repositories/numbers.ts";
import { createMemoryOpenRunRepository } from "./repositories/open-runs.ts";
import { createMemoryRankingRepository } from "./repositories/ranking.ts";
import { createMemoryRateLimitRepository } from "./repositories/rate-limits.ts";
import { createMemorySavedResultRepository } from "./repositories/saved-results.ts";
import { createMemorySessionRepository } from "./repositories/sessions.ts";
import { createMemorySubmissionRepository } from "./repositories/submissions.ts";
import { createMemoryTaskRunRepository } from "./repositories/task-runs.ts";
import { createMemoryTwoFactorRepository } from "./repositories/two-factor.ts";
import { createMemoryUsageRepository } from "./repositories/usage.ts";
import { createMemoryUserRepository } from "./repositories/users.ts";
import { createMemoryWeeklyChallengeRepository } from "./repositories/weekly-challenges.ts";
import { createMemoryXpRepository } from "./repositories/xp.ts";
import { emptyStore, type RunStep } from "./store.ts";

/** Keeps everything in this process and forgets it at the end. For tests and for a first look without a database. */
export function createMemoryDatabase(): Database {
  let store = emptyStore();
  let lastStep: Promise<unknown> = Promise.resolve();

  /** One step after the other, so a step never sees half of a transaction. */
  function inOrder<T>(step: () => T | Promise<T>): Promise<T> {
    const result = lastStep.then(step);
    lastStep = result.catch(() => undefined);
    return result;
  }

  return {
    repositories: createRepositories((step) => inOrder(() => step(store))),
    transaction: (work) =>
      inOrder(async () => {
        const copy = structuredClone(store);
        const result = await work(createRepositories((step) => Promise.resolve(copy).then(step)));
        store = copy;
        return result;
      }),
    check: () => Promise.resolve(),
    close: () => Promise.resolve(),
  };
}

function createRepositories(run: RunStep): Repositories {
  return {
    users: createMemoryUserRepository(run),
    sessions: createMemorySessionRepository(run),
    challenges: createMemoryChallengeRepository(run),
    twoFactor: createMemoryTwoFactorRepository(run),
    demoVisits: createMemoryDemoVisitRepository(run),
    rateLimits: createMemoryRateLimitRepository(run),
    taskRuns: createMemoryTaskRunRepository(run),
    usage: createMemoryUsageRepository(run),
    openRuns: createMemoryOpenRunRepository(run),
    savedResults: createMemorySavedResultRepository(run),
    submissions: createMemorySubmissionRepository(run),
    drafts: createMemoryDraftRepository(run),
    bookmarks: createMemoryBookmarkRepository(run),
    xp: createMemoryXpRepository(run),
    activity: createMemoryActivityRepository(run),
    badges: createMemoryBadgeRepository(run),
    follows: createMemoryFollowRepository(run),
    ranking: createMemoryRankingRepository(run),
    learning: createMemoryLearningRepository(run),
    companies: createMemoryCompanyRepository(run),
    jobs: createMemoryJobRepository(run),
    applications: createMemoryApplicationRepository(run),
    cvFiles: createMemoryCvFileRepository(run),
    audit: createMemoryAuditRepository(run),
    chats: createMemoryChatRepository(run),
    aiRests: createMemoryAiRestRepository(run),
    contentEdits: createMemoryContentEditRepository(run),
    numbers: createMemoryNumbersRepository(run),
    weeklyChallenges: createMemoryWeeklyChallengeRepository(run),
  };
}
