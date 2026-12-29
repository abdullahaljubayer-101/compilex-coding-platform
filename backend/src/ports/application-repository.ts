import type { ApplicationStatus } from "@compilex/shared";
import type { Scope, WorkspaceId } from "./scope.ts";
import type { User } from "./user-repository.ts";

export interface Application {
  id: string;
  workspaceId: WorkspaceId;
  /** Null after the employer has deleted the account. The title and the company are copies, so the history stays right. */
  jobId: string | null;
  applicantId: string;
  jobTitle: string;
  companyName: string;
  isSampleJob: boolean;
  /** Nobody reads it, so its answers follow from the time. */
  isAutomatic: boolean;
  usesSampleCv: boolean;
  /** Null for the sample CV, and after the file was deleted. */
  cvFileId: string | null;
  note: string;
  status: ApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type NewApplication = Omit<Application, "workspaceId">;

export interface ApplicationEvent {
  id: string;
  applicationId: string;
  status: ApplicationStatus;
  createdAt: Date;
}

export interface ApplicationWithPerson extends Application {
  applicant: Pick<User, "displayName" | "username" | "isPublic" | "isSample">;
}

/** Methods with an `applicantId` give only what this person did. The others show others, so they take the scope. */
export interface ApplicationRepository {
  /** With its first event. False when this person has applied for this job before, also when two requests arrive together. */
  create(scope: Scope, application: NewApplication, event: ApplicationEvent): Promise<boolean>;
  /** The newest first. */
  ofApplicant(applicantId: string): Promise<Application[]>;
  /** For the jobs that somebody looks at right now. */
  ofApplicantFor(applicantId: string, jobIds: string[]): Promise<Application[]>;

  find(scope: Scope, id: string): Promise<Application | null>;
  /** The newest first, and how many there are on all pages. Nobody who is suspended is in it. */
  ofJob(scope: Scope, jobId: string, page: { limit: number; offset: number }): Promise<{ applications: ApplicationWithPerson[]; total: number }>;
  /** The same people as in `ofJob`, without those who took the application back. */
  count(scope: Scope, jobIds: string[]): Promise<Map<string, { total: number; received: number }>>;

  /** The oldest first. */
  events(applicationIds: string[]): Promise<ApplicationEvent[]>;

  /** Changes the status only when it is one of `from`, so two people never answer over each other. */
  setStatus(scope: Scope, event: ApplicationEvent, from: readonly ApplicationStatus[]): Promise<boolean>;

  /** Puts these in the place of all applications of the sample world. */
  replaceSamples(applications: NewApplication[], events: ApplicationEvent[]): Promise<void>;
}
