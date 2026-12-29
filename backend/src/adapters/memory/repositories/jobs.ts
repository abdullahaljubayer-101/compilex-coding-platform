import type { Job, JobRepository, JobWithCompany } from "../../../ports/job-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import { requireUser, type RunStep, type Store } from "../store.ts";
import { withoutMissing } from "./companies.ts";

export function createMemoryJobRepository(run: RunStep): JobRepository {
  return {
    search: (scope, { words, type, level, place, now, limit, offset }) =>
      run((store) => {
        const matching = openJobs(store, scope, now)
          .filter((job) => (!type || job.type === type) && (!level || job.level === level))
          .filter((job) => !place || job.isRemote === (place === "remote"))
          .filter(({ title, location, company, skills }) => {
            const texts = [title, location, company.name, ...skills].map((text) => text.toLowerCase());
            return words.every((word) => texts.some((text) => text.includes(word.toLowerCase())));
          })
          .sort((a, b) => b.publishedAt!.getTime() - a.publishedAt!.getTime() || (a.id < b.id ? -1 : 1));
        return { jobs: structuredClone(matching.slice(offset, offset + limit)), total: matching.length };
      }),

    findOpen: (scope, id, now) => run((store) => structuredClone(openJobs(store, scope, now).find((job) => job.id === id) ?? null)),

    openOnes: (scope, ids, now) =>
      run((store) => new Set(openJobs(store, scope, now).map(({ id }) => id).filter((id) => ids.includes(id)))),

    create: (scope, job) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        if (!store.companies.has(job.companyId)) throw new Error("This company does not exist");
        store.jobs.set(job.id, structuredClone({ ...job, workspaceId }));
      }),

    addCopy: (scope, { companies, jobs, applications, events }) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        for (const { ownerId } of companies) requireUser(store, ownerId);
        for (const { applicantId } of applications) requireUser(store, applicantId);
        for (const company of companies) store.companies.set(company.id, { ...company, workspaceId });
        for (const job of jobs) store.jobs.set(job.id, { ...job, workspaceId });
        for (const application of applications) store.applications.set(application.id, { ...application, workspaceId });
        for (const event of events) store.applicationEvents.set(event.id, event);
      }),

    find: (scope, id) => run((store) => structuredClone(visible(store, scope).find((job) => job.id === id) ?? null)),

    ofCompanies: (scope, companyIds) =>
      run((store) =>
        visible(store, scope)
          .filter(({ companyId }) => companyIds.includes(companyId))
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || (a.id < b.id ? -1 : 1))
          .map(({ company, ...job }) => structuredClone(job)),
      ),

    list: (scope, { statuses, limit, offset }) =>
      run((store) => {
        const matching = visible(store, scope)
          .filter(({ status }) => statuses.includes(status))
          .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime() || (a.id < b.id ? -1 : 1));
        return { jobs: structuredClone(matching.slice(offset, offset + limit)), total: matching.length };
      }),

    update: (scope, id, changes, seen) =>
      run(({ jobs }) => {
        const job = jobs.get(id);
        if (!job || job.workspaceId !== scope.writes) return false;
        if (seen && job.updatedAt.getTime() !== seen.getTime()) return false;
        Object.assign(job, structuredClone(withoutMissing(changes)));
        return true;
      }),

    saveSamples: (samples) =>
      run(({ jobs }) => {
        for (const job of samples) jobs.set(job.id, structuredClone({ ...job, workspaceId: sampleWorkspace }));
      }),
  };
}

/** The one place that keeps rows of other workspaces out. */
const visible = (store: Store, scope: Scope): JobWithCompany[] =>
  [...store.jobs.values()]
    .filter(({ workspaceId }) => scope.reads.includes(workspaceId))
    .map((job: Job) => ({ ...job, company: store.companies.get(job.companyId)! }));

const openJobs = (store: Store, scope: Scope, now: Date): JobWithCompany[] =>
  visible(store, scope).filter(({ status, closesAt, company }) => {
    const owner = store.users.get(company.ownerId)!;
    const isOnline = status === "published" && (closesAt === null || closesAt > now);
    return isOnline && company.status === "approved" && owner.status === "active" && owner.role === "employer";
  });
