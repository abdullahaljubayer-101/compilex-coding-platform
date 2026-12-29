import { randomUUID } from "node:crypto";
import { sampleCvId, type Application as ShownApplication, type ApplicationStatus, type ApplyInput } from "@compilex/shared";
import { AppError, fieldError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import { scopeOf } from "../../policies/scope.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { User } from "../../ports/user-repository.ts";
import type { Limiter } from "../limiter.ts";
import { answersOf, statusOf } from "./answers.ts";
import { isAnsweredByTime, isMadeUp } from "./board.ts";
import { sampleCvName } from "./sample-cv.ts";
import { isId } from "./ids.ts";
import { cvOf } from "./managed.ts";

/** What learners do with their own applications. */
export interface ApplicationService {
  /** Once for each job. */
  apply(user: User, ip: string, jobId: string, input: ApplyInput): Promise<{ id: string }>;
  /** The newest first, with every step so far. */
  list(user: User): Promise<{ applications: ShownApplication[] }>;
  /** The employer sees neither the note nor the CV after that. */
  withdraw(user: User, id: string): Promise<void>;
}

interface Dependencies {
  database: Database;
  limiter: Limiter;
  clock: Clock;
}

/** After a no, there is nothing left to take back. */
const canWithdraw = (status: ApplicationStatus) => status !== "rejected" && status !== "withdrawn";

export function createApplicationService({ database, limiter, clock }: Dependencies): ApplicationService {
  const { jobs, applications, cvFiles } = database.repositories;

  return {
    async apply(user, ip, jobId, { cvId, note }) {
      const scope = scopeOf(user);
      const now = clock();
      const job = isId(jobId) ? await jobs.findOpen(scope, jobId, now) : null;
      if (!job) throw new AppError("not_found", "This job does not exist or is closed.");
      const usesSampleCv = cvId === sampleCvId;
      if (!usesSampleCv && (await cvFiles.find(cvId))?.ownerId !== user.id) {
        throw fieldError("cvId", "This CV does not exist any more. Please choose another one.");
      }
      await limiter.take(limits.applicationsPerUser, user.id);
      await limiter.take(limits.applicationsPerIp, ip);

      const id = randomUUID();
      const isNew = await database.transaction((repositories) =>
        repositories.applications.create(
          scope,
          {
            ...{ id, jobId, applicantId: user.id, jobTitle: job.title, companyName: job.company.name },
            ...{ isSampleJob: isMadeUp(job), isAutomatic: isAnsweredByTime(job) },
            ...{ usesSampleCv, cvFileId: usesSampleCv ? null : cvId, note, status: "received", createdAt: now, updatedAt: now },
          },
          { id: randomUUID(), applicationId: id, status: "received", createdAt: now },
        ),
      );
      if (!isNew) throw new AppError("invalid_input", "You have applied for this job already.");
      return { id };
    },

    async list(user) {
      const now = clock();
      const own = await applications.ofApplicant(user.id);
      const [events, open, files] = await Promise.all([
        applications.events(own.map(({ id }) => id)),
        jobs.openOnes(scopeOf(user), own.flatMap(({ jobId }) => jobId ?? []), now),
        cvFiles.list(user.id),
      ]);
      return {
        applications: own.map((application) => {
          const { id, jobId, jobTitle, companyName, isSampleJob, isAutomatic, note, usesSampleCv, cvFileId, createdAt } = application;
          const { status, history, nextAt } = answersOf(application, events.filter(({ applicationId }) => applicationId === id), now);
          return {
            ...{ id, jobTitle, isAutomatic, status, note, company: companyName, isSample: isSampleJob },
            jobId: jobId && open.has(jobId) ? jobId : null,
            history: history.map(({ status, at }) => ({ status, at: at.toISOString() })),
            nextAt: nextAt?.toISOString() ?? null,
            canWithdraw: canWithdraw(status),
            cv: cvOf(application),
            cvName: usesSampleCv ? sampleCvName : (files.find((file) => file.id === cvFileId)?.name ?? null),
            appliedAt: createdAt.toISOString(),
          };
        }),
      };
    },

    async withdraw(user, id) {
      await limiter.take(limits.savesPerUser, user.id);
      const application = isId(id) ? await applications.find(scopeOf(user), id) : null;
      if (application?.applicantId !== user.id) throw new AppError("not_found", "This application does not exist.");
      const event = { id: randomUUID(), applicationId: id, status: "withdrawn", createdAt: clock() } as const;
      // What an automatic answer says is written nowhere, so it is looked at first.
      const isSaved =
        canWithdraw(statusOf(application, clock())) &&
        (await database.transaction((repositories) =>
          repositories.applications.setStatus(scopeOf(user), event, ["received", "in_review", "interview", "offer"]),
        ));
      if (!isSaved) throw new AppError("invalid_input", "This application is over, so there is nothing to take back.");
    },
  };
}
