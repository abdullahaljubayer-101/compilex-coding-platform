import type { ProfileLinks, Role } from "@compilex/shared";
import type { ColumnType } from "kysely";
import type { ChallengePurpose } from "../../ports/challenge-repository.ts";
import type { Session } from "../../ports/session-repository.ts";
import type { User } from "../../ports/user-repository.ts";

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
