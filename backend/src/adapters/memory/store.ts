import type { AiRest } from "../../ports/ai-rest-repository.ts";
import type { Application, ApplicationEvent } from "../../ports/application-repository.ts";
import type { AuditEntry } from "../../ports/audit-repository.ts";
import type { EarnedBadge } from "../../ports/badge-repository.ts";
import type { BookmarkType } from "../../ports/bookmark-repository.ts";
import type { Challenge } from "../../ports/challenge-repository.ts";
import type { Chat, ChatMessage } from "../../ports/chat-repository.ts";
import type { ContentEdit } from "../../ports/content-edit-repository.ts";
import type { Company } from "../../ports/company-repository.ts";
import type { CvFile } from "../../ports/cv-file-repository.ts";
import type { DemoVisit } from "../../ports/demo-visit-repository.ts";
import type { Draft } from "../../ports/draft-repository.ts";
import type { Follow } from "../../ports/follow-repository.ts";
import type { Job } from "../../ports/job-repository.ts";
import type { Enrollment, PassedLesson } from "../../ports/learning-repository.ts";
import type { OpenRun } from "../../ports/open-run-repository.ts";
import { sampleWorkspace } from "../../ports/scope.ts";
import type { Session } from "../../ports/session-repository.ts";
import type { Submission } from "../../ports/submission-repository.ts";
import type { TaskRun } from "../../ports/task-run-repository.ts";
import type { TwoFactor } from "../../ports/two-factor-repository.ts";
import type { DayOfUsage } from "../../ports/usage-repository.ts";
import type { User } from "../../ports/user-repository.ts";
import type { WeeklyChallenge } from "../../ports/weekly-challenge-repository.ts";
import type { XpEvent } from "../../ports/xp-repository.ts";

export type SavedSubmission = Submission & { workspaceId: string };

/** Everything that the in-memory database knows. Only plain data, so that it can be copied for a transaction. */
export interface Store {
  users: Map<string, User>;
  sessions: Map<string, Session>;
  challenges: Map<string, Challenge>;
  twoFactor: Map<string, TwoFactor>;
  recoveryCodes: Map<string, { userId: string; codeHash: string; usedAt: Date | null }>;
  demoVisits: Map<string, DemoVisit>;
  rateLimits: Map<string, { hits: number; expiresAt: Date }>;
  taskRuns: Map<string, TaskRun>;
  usage: Map<string, DayOfUsage>;
  openRuns: Map<string, OpenRun>;
  savedResults: Map<string, { result: string; createdAt: Date }>;
  submissions: Map<string, SavedSubmission>;
  drafts: Map<string, Draft & { userId: string; problemSlug: string }>;
  bookmarks: Map<string, { userId: string; type: BookmarkType; id: string; createdAt: Date }>;
  xp: Map<string, XpEvent & { workspaceId: string }>;
  activityDays: Map<string, { userId: string; day: string }>;
  badges: Map<string, EarnedBadge & { userId: string }>;
  follows: Map<string, Follow>;
  enrollments: Map<string, Enrollment & { workspaceId: string }>;
  passedLessons: Map<string, PassedLesson & { workspaceId: string }>;
  weeklyChallenges: Map<string, WeeklyChallenge>;
  companies: Map<string, Company>;
  jobs: Map<string, Job>;
  applications: Map<string, Application>;
  applicationEvents: Map<string, ApplicationEvent>;
  /** Without an owner, a file only waits to be removed from the storage. */
  cvFiles: Map<string, Omit<CvFile, "ownerId"> & { ownerId: string | null }>;
  audit: Map<string, AuditEntry & { workspaceId: string }>;
  aiConsents: Map<string, { userId: string; version: number; at: Date }>;
  chats: Map<string, Chat>;
  chatMessages: Map<string, ChatMessage & { chatId: string }>;
  aiRests: Map<string, AiRest>;
  contentEdits: Map<string, ContentEdit>;
}

export function emptyStore(): Store {
  return {
    users: new Map(),
    sessions: new Map(),
    challenges: new Map(),
    twoFactor: new Map(),
    recoveryCodes: new Map(),
    demoVisits: new Map(),
    rateLimits: new Map(),
    taskRuns: new Map(),
    usage: new Map(),
    openRuns: new Map(),
    savedResults: new Map(),
    submissions: new Map(),
    drafts: new Map(),
    bookmarks: new Map(),
    xp: new Map(),
    activityDays: new Map(),
    badges: new Map(),
    follows: new Map(),
    enrollments: new Map(),
    passedLessons: new Map(),
    weeklyChallenges: new Map(),
    companies: new Map(),
    jobs: new Map(),
    applications: new Map(),
    applicationEvents: new Map(),
    cvFiles: new Map(),
    audit: new Map(),
    aiConsents: new Map(),
    chats: new Map(),
    chatMessages: new Map(),
    aiRests: new Map(),
    contentEdits: new Map(),
  };
}

/** How a repository reaches the store: at once inside a transaction, or in order with all other steps outside. */
export type RunStep = <T>(step: (store: Store) => T) => Promise<T>;

/** Joins the parts of a key so that ("a", "b:c") and ("a:b", "c") stay different. */
export function keyOf(...parts: (string | Date)[]): string {
  return JSON.stringify(parts);
}

/** Deletes the matching entries and returns how many there were. */
export function removeWhere<T>(map: Map<string, T>, matches: (value: T) => boolean): number {
  const keys = [...map].filter(([, value]) => matches(value)).map(([key]) => key);
  for (const key of keys) map.delete(key);
  return keys.length;
}

/** Like deleting a user in Postgres, where everything that belongs to the user goes too. */
export function removeUser(store: Store, id: string): void {
  store.users.delete(id);
  store.twoFactor.delete(id);
  store.aiConsents.delete(id);
  removeChats(store, ({ userId }) => userId === id);
  removeWhere(store.sessions, (session) => session.userId === id);
  const { recoveryCodes, submissions, drafts, bookmarks, xp, activityDays, badges, enrollments, passedLessons } = store;
  for (const own of [recoveryCodes, submissions, drafts, bookmarks, xp, activityDays, badges, enrollments, passedLessons]) {
    removeWhere<{ userId: string }>(own, ({ userId }) => userId === id);
  }
  removeWhere(store.follows, ({ followerId, followedId }) => followerId === id || followedId === id);
  removeCompanies(store, ({ ownerId }) => ownerId === id);
  removeApplications(store, ({ applicantId }) => applicantId === id);
  for (const file of store.cvFiles.values()) if (file.ownerId === id) file.ownerId = null;
  for (const entry of store.audit.values()) if (entry.actorId === id) entry.actorId = null;
  for (const edit of store.contentEdits.values()) if (edit.editedBy === id) edit.editedBy = null;
}

/** Everything in a private workspace except its people. */
export function removeWorkspace(store: Store, id: string): void {
  removeApplications(store, ({ workspaceId }) => workspaceId === id);
  removeCompanies(store, ({ workspaceId }) => workspaceId === id);
  removeWhere(store.audit, ({ workspaceId }) => workspaceId === id);
  removeWhere(store.contentEdits, ({ workspaceId }) => workspaceId === id);
}

/** With their jobs. Applications stay with the people who have sent them. */
function removeCompanies(store: Store, matches: (company: Company) => boolean): void {
  removeWhere(store.companies, matches);
  removeWhere(store.jobs, ({ companyId }) => !store.companies.has(companyId));
  for (const application of store.applications.values()) {
    if (application.jobId && !store.jobs.has(application.jobId)) application.jobId = null;
  }
}

export function removeApplications(store: Store, matches: (application: Application) => boolean): void {
  removeWhere(store.applications, matches);
  removeWhere(store.applicationEvents, ({ applicationId }) => !store.applications.has(applicationId));
}

/** With their messages. Returns how many chats there were. */
export function removeChats(store: Store, matches: (chat: Chat) => boolean): number {
  const count = removeWhere(store.chats, matches);
  removeWhere(store.chatMessages, ({ chatId }) => !store.chats.has(chatId));
  return count;
}

export const isSample = (store: Store, userId: string) => store.users.get(userId)?.workspaceId === sampleWorkspace;

/** Postgres refuses a row that belongs to nobody. */
export function requireUser(store: Store, id: string): void {
  if (!store.users.has(id)) throw new Error("This person does not exist");
}
