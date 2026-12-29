import type { JobStatus, ManagedJob, ReceivedApplication, TurnedDown } from "@compilex/shared";
import type { ApplicationWithPerson } from "../../ports/application-repository.ts";
import type { Company } from "../../ports/company-repository.ts";
import type { Job, JobWithCompany } from "../../ports/job-repository.ts";
import { statusOf } from "./answers.ts";
import { isMadeUp } from "./board.ts";
import { isOver, lastDayOf } from "./dates.ts";

/** The made-up company of a real employer lies in a workspace with the id of this person. Nothing in it waits for an admin. */
export const isPractice = ({ workspaceId, ownerId }: Company) => workspaceId === ownerId;

/**
 * Whether an admin has said no and not yes since then. Then the employer sees no names, notes and CVs and cannot answer.
 * The status says nothing about it, because the employer changes it by editing or closing the job.
 */
export function turnedDown({ turnedDownAt, company }: Pick<JobWithCompany, "turnedDownAt" | "company">): TurnedDown {
  if (company.turnedDownAt) return "company";
  return turnedDownAt ? "job" : null;
}

/** A job whose last day is over needs nobody to close it. */
export const shownStatus = (job: Pick<Job, "status" | "closesAt">, now: Date): JobStatus =>
  job.status === "published" && isOver(job, now) ? "closed" : job.status;

const pageSize = 10;
export const pageOfApplications = (page: number) => ({ limit: pageSize, offset: (page - 1) * pageSize });

interface Received {
  applications: ApplicationWithPerson[];
  total: number;
}
export const noApplications: Received = { applications: [], total: 0 };

/** A job with everything that only its employer and an admin may see. */
export function describeManagedJob(job: JobWithCompany, { applications, total }: Received, now: Date): ManagedJob {
  const { id, title, location, isRemote, type, level, salary, skills, description, closesAt, reviewNote, updatedAt, company } = job;
  return {
    ...{ id, title, location, isRemote, type, level, salary, skills, description, reviewNote },
    closesOn: lastDayOf(closesAt),
    status: shownStatus(job, now),
    isSample: isMadeUp(job),
    isPractice: isPractice(company),
    company: {
      ...{ id: company.id, name: company.name, website: company.website, about: company.about },
      ...{ status: company.status, isSample: company.isSample },
    },
    updatedAt: updatedAt.toISOString(),
    hiddenBecause: turnedDown(job),
    applications: applications.map((application) => describeReceived(application, now)),
    applicationCount: total,
    pageSize,
  };
}

/** Whoever takes an application back takes the note and the CV back too. */
function describeReceived(application: ApplicationWithPerson, now: Date): ReceivedApplication {
  const { id, applicant, note, status, createdAt, updatedAt } = application;
  const isWithdrawn = status === "withdrawn";
  return {
    id,
    applicant: {
      name: applicant.displayName,
      username: applicant.isPublic ? applicant.username : null,
      isSample: applicant.isSample,
    },
    status: statusOf(application, now),
    note: isWithdrawn ? "" : note,
    cv: isWithdrawn ? "gone" : cvOf(application),
    appliedAt: createdAt.toISOString(),
    changedAt: updatedAt.toISOString(),
  };
}

export function cvOf({ usesSampleCv, cvFileId }: Pick<ApplicationWithPerson, "usesSampleCv" | "cvFileId">): ReceivedApplication["cv"] {
  if (usesSampleCv) return "sample";
  return cvFileId ? "own" : "gone";
}
