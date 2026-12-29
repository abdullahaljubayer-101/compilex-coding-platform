import type { ActivityRepository } from "./activity-repository.ts";
import type { AiRestRepository } from "./ai-rest-repository.ts";
import type { ApplicationRepository } from "./application-repository.ts";
import type { AuditRepository } from "./audit-repository.ts";
import type { BadgeRepository } from "./badge-repository.ts";
import type { BookmarkRepository } from "./bookmark-repository.ts";
import type { ChallengeRepository } from "./challenge-repository.ts";
import type { ChatRepository } from "./chat-repository.ts";
import type { CompanyRepository } from "./company-repository.ts";
import type { ContentEditRepository } from "./content-edit-repository.ts";
import type { CvFileRepository } from "./cv-file-repository.ts";
import type { DemoVisitRepository } from "./demo-visit-repository.ts";
import type { DraftRepository } from "./draft-repository.ts";
import type { FollowRepository } from "./follow-repository.ts";
import type { JobRepository } from "./job-repository.ts";
import type { LearningRepository } from "./learning-repository.ts";
import type { NumbersRepository } from "./numbers-repository.ts";
import type { OpenRunRepository } from "./open-run-repository.ts";
import type { RankingRepository } from "./ranking-repository.ts";
import type { RateLimitRepository } from "./rate-limit-repository.ts";
import type { SavedResultRepository } from "./saved-result-repository.ts";
import type { SessionRepository } from "./session-repository.ts";
import type { SubmissionRepository } from "./submission-repository.ts";
import type { TaskRunRepository } from "./task-run-repository.ts";
import type { TwoFactorRepository } from "./two-factor-repository.ts";
import type { UsageRepository } from "./usage-repository.ts";
import type { UserRepository } from "./user-repository.ts";
import type { WeeklyChallengeRepository } from "./weekly-challenge-repository.ts";
import type { XpRepository } from "./xp-repository.ts";

/** All repositories, grouped so that a service gets them together and a transaction can hand out its own set. */
export interface Repositories {
  users: UserRepository;
  sessions: SessionRepository;
  challenges: ChallengeRepository;
  twoFactor: TwoFactorRepository;
  demoVisits: DemoVisitRepository;
  rateLimits: RateLimitRepository;
  taskRuns: TaskRunRepository;
  usage: UsageRepository;
  openRuns: OpenRunRepository;
  savedResults: SavedResultRepository;
  submissions: SubmissionRepository;
  drafts: DraftRepository;
  bookmarks: BookmarkRepository;
  xp: XpRepository;
  activity: ActivityRepository;
  badges: BadgeRepository;
  follows: FollowRepository;
  ranking: RankingRepository;
  learning: LearningRepository;
  companies: CompanyRepository;
  jobs: JobRepository;
  applications: ApplicationRepository;
  cvFiles: CvFileRepository;
  audit: AuditRepository;
  chats: ChatRepository;
  aiRests: AiRestRepository;
  contentEdits: ContentEditRepository;
  numbers: NumbersRepository;
  weeklyChallenges: WeeklyChallengeRepository;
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
