import type { Answer, ApplicationStatus, AssistantTask, Badge, CompanyStatus, ContentType, JobLevel, JobStatus, JobType, ProfileLinks, Role, Verdict } from "@compilex/shared";
import type { ColumnType } from "kysely";
import type { AiFailure } from "../../ports/ai-provider.ts";
import type { AuditAction } from "../../ports/audit-repository.ts";
import type { BookmarkType } from "../../ports/bookmark-repository.ts";
import type { ChallengePurpose } from "../../ports/challenge-repository.ts";
import type { ChatMessage } from "../../ports/chat-repository.ts";
import type { ContentEdit } from "../../ports/content-edit-repository.ts";
import type { EnrollmentType } from "../../ports/learning-repository.ts";
import type { Session } from "../../ports/session-repository.ts";
import type { User } from "../../ports/user-repository.ts";
import type { XpReason } from "../../ports/xp-repository.ts";

/** The Postgres schema that holds every table of this app. Nothing outside it is ever touched. */
export const schemaName = "compilex";

export interface Tables {
  users: UserTable;
  sessions: SessionTable;
  email_challenges: ChallengeTable;
  two_factor: TwoFactorTable;
  recovery_codes: RecoveryCodeTable;
  demo_visits: DemoVisitTable;
  rate_limits: RateLimitTable;
  task_runs: TaskRunTable;
  usage_counters: UsageTable;
  open_runs: OpenRunTable;
  saved_results: SavedResultTable;
  submissions: SubmissionTable;
  drafts: DraftTable;
  bookmarks: BookmarkTable;
  xp_events: XpTable;
  activity_days: ActivityTable;
  user_badges: BadgeTable;
  follows: FollowTable;
  weekly_challenges: WeeklyChallengeTable;
  enrollments: EnrollmentTable;
  passed_lessons: PassedLessonTable;
  companies: CompanyTable;
  jobs: JobTable;
  job_skills: JobSkillTable;
  files: FileTable;
  applications: ApplicationTable;
  application_events: ApplicationEventTable;
  audit_log: AuditTable;
  ai_consents: ConsentTable;
  ai_chats: ChatTable;
  ai_messages: ChatMessageTable;
  ai_provider_state: AiRestTable;
  content_edits: ContentEditTable;
}

/** Read as an object, written as text. */
type Json<T> = ColumnType<T, string, string>;

export interface UserTable {
  id: string;
  workspace_id: string;
  auth_subject: string | null;
  email: string;
  role: Role;
  status: User["status"];
  is_sample: boolean;
  username: string;
  display_name: string;
  bio: string;
  links: Json<ProfileLinks>;
  is_public: boolean;
  welcomed_at: Date | null;
  created_at: Date;
}

export interface SessionTable {
  token_hash: string;
  user_id: string;
  state: Session["state"];
  created_at: Date;
  last_used_at: Date;
  expires_at: Date;
  device_label: string;
}

interface ChallengeTable {
  id: string;
  purpose: ChallengePurpose;
  code_hash: string;
  details_encrypted: string;
  tries: number;
  created_at: Date;
  expires_at: Date;
  used_at: Date | null;
}

interface TwoFactorTable {
  user_id: string;
  secret_encrypted: string;
  enabled_at: Date | null;
  last_used_step: number | null;
}

interface RecoveryCodeTable {
  user_id: string;
  code_hash: string;
  used_at: Date | null;
}

interface DemoVisitTable {
  id: string;
  visitor_hash: string;
  created_at: Date;
  last_seen_at: Date;
}

interface RateLimitTable {
  bucket: string;
  window_start: Date;
  hits: number;
  expires_at: Date;
}

interface TaskRunTable {
  task: string;
  run_key: string;
  started_at: Date;
  finished_at: Date | null;
  result: string | null;
}

interface UsageTable {
  bucket: string;
  day: string;
  runs: number;
  /** Postgres sends numbers of this size as text. */
  cpu_ms: ColumnType<string, number, number>;
}

interface OpenRunTable {
  id: string;
  buckets: string;
  day: string;
  ends_by: Date;
}

interface SavedResultTable {
  key: string;
  result: string;
  created_at: Date;
}

export interface SubmissionTable {
  id: string;
  workspace_id: string;
  user_id: string;
  problem_slug: string;
  problem_version: string;
  language: Answer["language"];
  code: string;
  code_hash: string;
  verdict: Verdict;
  passed: number;
  total: number;
  result: string | null;
  created_at: Date;
}

interface DraftTable {
  user_id: string;
  problem_slug: string;
  language: Answer["language"];
  code: string;
  updated_at: Date;
}

interface BookmarkTable {
  user_id: string;
  target_type: BookmarkType;
  target_id: string;
  created_at: Date;
}

export interface XpTable {
  user_id: string;
  reason: XpReason;
  ref: string;
  workspace_id: string;
  amount: number;
  created_at: Date;
}

interface ActivityTable {
  user_id: string;
  day: string;
}

interface BadgeTable {
  user_id: string;
  badge: Badge;
  earned_at: Date;
}

interface FollowTable {
  follower_id: string;
  followed_id: string;
  created_at: Date;
}

interface WeeklyChallengeTable {
  week_start: string;
  problem_slug: string;
  bonus_xp: number;
}

export interface EnrollmentTable {
  user_id: string;
  target_type: EnrollmentType;
  target_slug: string;
  workspace_id: string;
  created_at: Date;
}

export interface PassedLessonTable {
  user_id: string;
  course_slug: string;
  lesson_slug: string;
  workspace_id: string;
  passed_at: Date;
}

export interface CompanyTable {
  id: string;
  workspace_id: string;
  owner_id: string;
  name: string;
  website: string | null;
  about: string;
  status: CompanyStatus;
  review_note: string | null;
  turned_down_at: Date | null;
  is_sample: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface JobTable {
  id: string;
  workspace_id: string;
  company_id: string;
  title: string;
  location: string;
  is_remote: boolean;
  type: JobType;
  level: JobLevel;
  salary: string | null;
  description: string;
  status: JobStatus;
  review_note: string | null;
  turned_down_at: Date | null;
  is_sample: boolean;
  created_at: Date;
  updated_at: Date;
  published_at: Date | null;
  closes_at: Date | null;
}

interface JobSkillTable {
  job_id: string;
  place: number;
  skill: string;
}

export interface FileTable {
  id: string;
  workspace_id: string;
  owner_id: string | null;
  storage_key: string;
  original_name: string;
  size: number;
  sha256: string;
  created_at: Date;
}

export interface ApplicationTable {
  id: string;
  workspace_id: string;
  job_id: string | null;
  applicant_id: string;
  job_title: string;
  company_name: string;
  is_sample_job: boolean;
  is_automatic: boolean;
  uses_sample_cv: boolean;
  cv_file_id: string | null;
  note: string;
  status: ApplicationStatus;
  created_at: Date;
  updated_at: Date;
}

interface ApplicationEventTable {
  id: string;
  application_id: string;
  status: ApplicationStatus;
  created_at: Date;
}

interface ContentEditTable {
  workspace_id: string;
  type: ContentType;
  slug: string;
  texts: Json<ContentEdit["texts"]>;
  is_hidden: boolean;
  edited_by: string | null;
  updated_at: Date;
}

interface AuditTable {
  id: string;
  workspace_id: string;
  actor_id: string | null;
  action: AuditAction;
  target_id: string;
  detail: string | null;
  created_at: Date;
}

interface ConsentTable {
  user_id: string;
  notice_version: number;
  accepted_at: Date;
}

export interface ChatTable {
  id: string;
  user_id: string;
  title: string;
  problem_slug: string | null;
  created_at: Date;
  updated_at: Date;
}

interface ChatMessageTable {
  id: string;
  chat_id: string;
  place: number;
  role: ChatMessage["role"];
  task: AssistantTask;
  text: string;
  company: string | null;
  is_cut: boolean;
  created_at: Date;
}

interface AiRestTable {
  provider: string;
  blocked_until: Date;
  reason: AiFailure;
  detail: string;
}
