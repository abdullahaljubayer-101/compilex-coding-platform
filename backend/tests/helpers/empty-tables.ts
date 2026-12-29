import type { Kysely } from "kysely";
import type { Tables } from "../../src/adapters/postgres/schema.ts";

export const allTables = Object.keys({
  audit_log: true,
  content_edits: true,
  ai_messages: true,
  ai_chats: true,
  ai_consents: true,
  ai_provider_state: true,
  application_events: true,
  applications: true,
  files: true,
  job_skills: true,
  jobs: true,
  companies: true,
  submissions: true,
  drafts: true,
  bookmarks: true,
  xp_events: true,
  activity_days: true,
  user_badges: true,
  follows: true,
  enrollments: true,
  passed_lessons: true,
  weekly_challenges: true,
  recovery_codes: true,
  two_factor: true,
  sessions: true,
  users: true,
  email_challenges: true,
  demo_visits: true,
  rate_limits: true,
  task_runs: true,
  usage_counters: true,
  open_runs: true,
  saved_results: true,
} satisfies Record<keyof Tables, true>) as (keyof Tables)[];

export async function emptyAllTables(db: Kysely<Tables>): Promise<void> {
  for (const name of allTables) await db.deleteFrom(name).execute();
}
