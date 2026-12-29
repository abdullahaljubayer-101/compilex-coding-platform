import type { JobLevel, JobPlace, JobStatus, JobType } from "@compilex/shared";
import type { ApplicationEvent, NewApplication } from "./application-repository.ts";
import type { Company, NewCompany } from "./company-repository.ts";
import type { Scope, WorkspaceId } from "./scope.ts";

export interface Job {
  id: string;
  workspaceId: WorkspaceId;
  companyId: string;
  title: string;
  location: string;
  isRemote: boolean;
  type: JobType;
  level: JobLevel;
  salary: string | null;
  skills: string[];
  description: string;
  status: JobStatus;
  reviewNote: string | null;
  /** Set when an admin says no, and empty again after the next yes. Whatever the employer changes meanwhile, it stays. */
  turnedDownAt: Date | null;
  isSample: boolean;
  createdAt: Date;
  updatedAt: Date;
  /** Null until others could see it for the first time. */
  publishedAt: Date | null;
  /** The first moment when nobody can apply any more. */
  closesAt: Date | null;
}

export type NewJob = Omit<Job, "workspaceId">;

export interface JobWithCompany extends Job {
  company: Company;
}

/** What the search needs. Every word must be in the title, the company, the place or a skill. */
export interface JobSearch {
  words: string[];
  type?: JobType | undefined;
  level?: JobLevel | undefined;
  place?: JobPlace | undefined;
  now: Date;
  limit: number;
  offset: number;
}

export type JobChanges = Partial<Omit<Job, "id" | "workspaceId" | "companyId" | "isSample" | "createdAt">> & { updatedAt: Date };

/** Whole companies with everything in them. */
export interface CompanyCopy {
  companies: NewCompany[];
  jobs: NewJob[];
  applications: NewApplication[];
  events: ApplicationEvent[];
}

/**
 * `reads` of the scope decides what is found, and `writes` what can be changed.
 * A job is open when it is published and not over, an admin has approved its company, and its owner is still an employer
 * and not suspended.
 */
export interface JobRepository {
  /** Open jobs, the newest first. */
  search(scope: Scope, search: JobSearch): Promise<{ jobs: JobWithCompany[]; total: number }>;
  /** Null for a job that is not open. */
  findOpen(scope: Scope, id: string, now: Date): Promise<JobWithCompany | null>;
  /** Which of them are open. */
  openOnes(scope: Scope, ids: string[], now: Date): Promise<Set<string>>;

  create(scope: Scope, job: NewJob): Promise<void>;
  /** For a private copy. All rows go in a few steps, so nobody waits long for the demo. */
  addCopy(scope: Scope, copy: CompanyCopy): Promise<void>;
  /** In every state. Who may see such a job is decided by the service. */
  find(scope: Scope, id: string): Promise<JobWithCompany | null>;
  /** The last changed first. */
  ofCompanies(scope: Scope, companyIds: string[]): Promise<Job[]>;
  /** Whoever waits longest comes first. */
  list(scope: Scope, query: { statuses: JobStatus[]; limit: number; offset: number }): Promise<{ jobs: JobWithCompany[]; total: number }>;

  /** With `seen`, only when nothing has changed since then. False when nothing was changed. */
  update(scope: Scope, id: string, changes: JobChanges, seen?: Date): Promise<boolean>;

  /** Creates the sample jobs or brings them up to date. Rows of real people may point to them, so none is deleted. */
  saveSamples(jobs: NewJob[]): Promise<void>;
}
