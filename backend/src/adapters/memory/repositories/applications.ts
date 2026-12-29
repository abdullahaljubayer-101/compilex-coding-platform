import type { Application, ApplicationEvent, ApplicationRepository } from "../../../ports/application-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import { removeApplications, requireUser, type RunStep, type Store } from "../store.ts";

export function createMemoryApplicationRepository(run: RunStep): ApplicationRepository {
  return {
    create: (scope, application, event) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        requireUser(store, application.applicantId);
        const { jobId, applicantId, cvFileId } = application;
        if (jobId && !store.jobs.has(jobId)) throw new Error("This job does not exist");
        if (cvFileId && !store.cvFiles.has(cvFileId)) throw new Error("This file does not exist");
        const hasApplied = [...store.applications.values()].some((known) => known.jobId === jobId && known.applicantId === applicantId);
        if (jobId && hasApplied) return false;
        store.applications.set(application.id, { ...application, workspaceId });
        store.applicationEvents.set(event.id, { ...event });
        return true;
      }),

    ofApplicant: (applicantId) =>
      run(({ applications }) => sortNewest([...applications.values()].filter((known) => known.applicantId === applicantId)).map(copy)),

    ofApplicantFor: (applicantId, jobIds) =>
      run(({ applications }) =>
        [...applications.values()]
          .filter((known) => known.applicantId === applicantId && known.jobId !== null && jobIds.includes(known.jobId))
          .map(copy),
      ),

    find: (scope, id) =>
      run(({ applications }) => {
        const application = applications.get(id);
        return application && scope.reads.includes(application.workspaceId) ? copy(application) : null;
      }),

    ofJob: (scope, jobId, { limit, offset }) =>
      run((store) => {
        const all = sortNewest(received(store, scope, [jobId]));
        const applications = all.slice(offset, offset + limit).map((application) => {
          const { displayName, username, isPublic, isSample } = store.users.get(application.applicantId)!;
          return { ...copy(application), applicant: { displayName, username, isPublic, isSample } };
        });
        return { applications, total: all.length };
      }),

    count: (scope, jobIds) =>
      run((store) => {
        const active = received(store, scope, jobIds).filter(({ status }) => status !== "withdrawn");
        return new Map(
          [...Map.groupBy(active, ({ jobId }) => jobId!)].map(([jobId, all]) => [
            jobId,
            { total: all.length, received: all.filter(({ status }) => status === "received").length },
          ]),
        );
      }),

    events: (applicationIds) =>
      run(({ applicationEvents }) =>
        [...applicationEvents.values()]
          .filter(({ applicationId }) => applicationIds.includes(applicationId))
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1))
          .map((event) => ({ ...event })),
      ),

    setStatus: (scope, event, from) =>
      run(({ applications, applicationEvents }) => {
        const application = applications.get(event.applicationId);
        if (!application || application.workspaceId !== scope.writes || !from.includes(application.status)) return false;
        Object.assign(application, { status: event.status, updatedAt: event.createdAt });
        applicationEvents.set(event.id, { ...event });
        return true;
      }),

    replaceSamples: (all, events) =>
      run((store) => {
        removeApplications(store, ({ workspaceId }) => workspaceId === sampleWorkspace);
        for (const application of all) store.applications.set(application.id, { ...application, workspaceId: sampleWorkspace });
        for (const event of events) store.applicationEvents.set(event.id, { ...event } satisfies ApplicationEvent);
      }),
  };
}

const copy = (application: Application): Application => ({ ...application });

const sortNewest = (applications: Application[]) =>
  applications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1));

/** What people have sent for these jobs. The one place that keeps everyone else out. */
const received = (store: Store, scope: Scope, jobIds: string[]): Application[] =>
  [...store.applications.values()].filter(
    ({ jobId, workspaceId, applicantId }) =>
      jobId !== null && jobIds.includes(jobId) && scope.reads.includes(workspaceId) && store.users.get(applicantId)!.status === "active",
  );
