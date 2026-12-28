import { jobLevelNames, jobTypeNames, type JobDetails, type JobFilter, type JobList, type JobQuery, type JobSummary } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { Application } from "../../ports/application-repository.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { JobWithCompany } from "../../ports/job-repository.ts";
import { liveWorkspace, sampleWorkspace, type Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { dayOf } from "../days.ts";
import type { Limiter } from "../limiter.ts";
import { statusOf } from "./answers.ts";
import { toCsv } from "./csv.ts";
import { lastDayOf } from "./dates.ts";
import { isId } from "./ids.ts";

/** The job pages that everyone can read. */
export interface JobBoard {
  list(scope: Scope, reader: User | null, query: JobQuery): Promise<JobList>;
  read(scope: Scope, reader: User | null, id: string): Promise<JobDetails>;
  /** All jobs that fit the filters, as a file for a spreadsheet program. */
  export(scope: Scope, ip: string, filter: JobFilter): Promise<{ name: string; content: string }>;
}

interface Parts {
  repositories: Pick<Repositories, "jobs" | "applications">;
  limiter: Limiter;
  clock: Clock;
  siteUrl: string;
}

const pageSize = 10;
const exportSize = 1_000;
/** More words make the search slower and find nothing anyway. */
const maxWords = 8;

export function createJobBoard({ repositories: { jobs, applications }, limiter, clock, siteUrl }: Parts): JobBoard {
  const toSearch = ({ search, type, level, place }: JobFilter) => ({
    ...{ type, level, place, now: clock() },
    words: search.split(/\s+/).filter(Boolean).slice(0, maxWords),
  });

  return {
    async list(scope, reader, query) {
      const found = await jobs.search(scope, { ...toSearch(query), limit: pageSize, offset: (query.page - 1) * pageSize });
      const own = reader ? await applications.ofApplicantFor(reader.id, found.jobs.map(({ id }) => id)) : [];
      return { jobs: found.jobs.map((job) => summarize(job, own, clock())), total: found.total, pageSize };
    },

    async read(scope, reader, id) {
      const job = isId(id) ? await jobs.findOpen(scope, id, clock()) : null;
      if (!job) throw new AppError("not_found", "This job does not exist or is closed.");
      const { name, website, about, isSample } = job.company;
      return {
        ...summarize(job, reader ? await applications.ofApplicantFor(reader.id, [id]) : [], clock()),
        description: job.description,
        aboutCompany: { name, website, about, isSample },
        isAutomatic: isAnsweredByTime(job),
        isYours: job.company.ownerId === reader?.id,
      };
    },

    async export(scope, ip, filter) {
      await limiter.take(limits.exportsPerIp, ip);
      const found = await jobs.search(scope, { ...toSearch(filter), limit: exportSize, offset: 0 });
      const header = ["Title", "Company", "Location", "Remote", "Type", "Level", "Salary", "Skills", "Posted on", "Last day to apply", "Sample", "Link"];
      const rows = found.jobs.map((job) => [
        ...[job.title, job.company.name, job.location, yesOrNo(job.isRemote), jobTypeNames[job.type], jobLevelNames[job.level]],
        ...[job.salary ?? "", job.skills.join(", "), dayOf(job.publishedAt!), lastDayOf(job.closesAt) ?? "", yesOrNo(isMadeUp(job))],
        `${siteUrl}/jobs/${job.id}`,
      ]);
      return { name: `compilex-jobs-${dayOf(clock())}.csv`, content: toCsv([header, ...rows]) };
    },
  };
}

const yesOrNo = (value: boolean) => (value ? "yes" : "no");

/** Nobody real reads what somebody sends to a job of the sample world. */
export const isAnsweredByTime = (job: JobWithCompany) => job.workspaceId === sampleWorkspace;

/** A job that somebody writes for a made-up company is made up too. */
export const isMadeUp = (job: JobWithCompany) => job.isSample || job.company.isSample;

function summarize(job: JobWithCompany, own: Application[], now: Date): JobSummary {
  const { id, title, location, isRemote, type, level, salary, skills, publishedAt, closesAt, workspaceId, company } = job;
  const application = own.find(({ jobId }) => jobId === id);
  return {
    ...{ id, title, company: company.name, location, isRemote, type, level, salary, skills },
    publishedAt: publishedAt!.toISOString(),
    closesOn: lastDayOf(closesAt),
    isSample: isMadeUp(job),
    isPrivate: workspaceId !== sampleWorkspace && workspaceId !== liveWorkspace,
    application: application ? { id: application.id, status: statusOf(application, now) } : null,
  };
}
