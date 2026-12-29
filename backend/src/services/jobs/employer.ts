import { randomUUID } from "node:crypto";
import { maxOpenDays, type AnswerStatus, type CompanyInput, type Employer, type EmployerJob, type JobInput, type ManagedJob } from "@compilex/shared";
import { AppError, fieldError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import { scopeOf, scopeToChange } from "../../policies/scope.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Company } from "../../ports/company-repository.ts";
import type { Database, Repositories } from "../../ports/database.ts";
import type { JobChanges, JobWithCompany } from "../../ports/job-repository.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { dayOf, daysLater } from "../days.ts";
import { countLoggedChange, type Limiter } from "../limiter.ts";
import { endOfDay, lastDayOf } from "./dates.ts";
import { isId } from "./ids.ts";
import { describeManagedJob, isPractice, noApplications, pageOfApplications, shownStatus, turnedDown } from "./managed.ts";

/** What employers do with their own companies, jobs and applications. Everything else does not exist for them. */
export interface EmployerService {
  overview(user: User): Promise<Employer>;
  addCompany(user: User, input: CompanyInput): Promise<{ id: string }>;
  /** A company that was approved waits for the admin again, and until then nobody finds its jobs. */
  saveCompany(user: User, id: string, input: CompanyInput): Promise<void>;
  addJob(user: User, companyId: string, input: JobInput): Promise<{ id: string }>;
  /** With one page of its applications. */
  readJob(user: User, id: string, page: number): Promise<ManagedJob>;
  /** Everything but another last day has to be approved again. */
  saveJob(user: User, id: string, input: JobInput): Promise<void>;
  closeJob(user: User, id: string): Promise<void>;
  answer(user: User, applicationId: string, status: AnswerStatus): Promise<void>;
}

interface Dependencies {
  database: Database;
  limiter: Limiter;
  clock: Clock;
}

/** Far more than anybody needs, so the database cannot be filled up. */
const maxJobsOf = (user: User) => (isDemoUser(user) ? 10 : 50);

export function createEmployerService({ database, limiter, clock }: Dependencies): EmployerService {
  const { companies, jobs, applications } = database.repositories;

  async function ownCompany(user: User, id: string): Promise<Company> {
    const company = isId(id) ? await companies.find(scopeOf(user), id) : null;
    if (company?.ownerId !== user.id) throw new AppError("not_found", "This company does not exist.");
    return company;
  }

  async function ownJob(user: User, id: string): Promise<JobWithCompany> {
    const job = isId(id) ? await jobs.find(scopeOf(user), id) : null;
    if (job?.company.ownerId !== user.id) throw noSuchJob();
    return job;
  }

  /** Two requests of one person wait for each other, so none can slip past a limit. */
  const inOrder = <T>(user: User, work: (repositories: Repositories) => Promise<T>): Promise<T> =>
    database.transaction(async (repositories) => {
      await repositories.users.lock(user.id);
      return work(repositories);
    });

  return {
    async overview(user) {
      const scope = scopeOf(user);
      const now = clock();
      const owned = await companies.owned(scope, user.id);
      const all = await jobs.ofCompanies(scope, owned.map(({ id }) => id));
      const counts = await applications.count(scope, all.map(({ id }) => id));
      const describeJob = (job: (typeof all)[number], company: Company): EmployerJob => {
        const hiddenBecause = turnedDown({ ...job, company });
        const { total, received } = (!hiddenBecause && counts.get(job.id)) || { total: 0, received: 0 };
        return {
          ...{ id: job.id, title: job.title, status: shownStatus(job, now), note: job.reviewNote },
          isSample: job.isSample || company.isSample,
          updatedAt: job.updatedAt.toISOString(),
          closesOn: lastDayOf(job.closesAt),
          ...{ applications: total, newApplications: received, hiddenBecause },
        };
      };
      return {
        companies: owned
          .toSorted((a, b) => Number(a.isSample) - Number(b.isSample))
          .map((company) => ({
            ...{ id: company.id, name: company.name, website: company.website, about: company.about },
            ...{ status: company.status, note: company.reviewNote, isSample: company.isSample },
            isPractice: isPractice(company),
            jobs: all.filter(({ companyId }) => companyId === company.id).map((job) => describeJob(job, company)),
          })),
      };
    },

    async addCompany(user, input) {
      await limiter.take(limits.savesPerUser, user.id);
      const scope = scopeOf(user);
      const [id, now] = [randomUUID(), clock()];
      await inOrder(user, async ({ companies }) => {
        const owned = await companies.owned(scope, user.id);
        if (owned.some(({ isSample }) => !isSample)) throw new AppError("invalid_input", "You have a company already. You can change it.");
        await companies.create(scope, {
          ...{ ...input, id, ownerId: user.id, status: "pending", reviewNote: null, turnedDownAt: null },
          ...{ isSample: false, createdAt: now, updatedAt: now },
        });
      });
      return { id };
    },

    async saveCompany(user, id, input) {
      await limiter.take(limits.savesPerUser, user.id);
      const company = await ownCompany(user, id);
      const { name, website, about } = company;
      if (company.status === "approved" && isSame({ name, website, about }, input)) return;
      const status = isPractice(company) ? "approved" : "pending";
      await companies.update(changeable(user, company), id, { ...input, status, reviewNote: null, updatedAt: clock() });
    },

    async addJob(user, companyId, input) {
      await limiter.take(limits.savesPerUser, user.id);
      const company = await ownCompany(user, companyId);
      const [id, now] = [randomUUID(), clock()];
      const closesAt = readLastDay(input.closesOn, now);
      const { status, publishedAt } = sendTo(company, input.isDraft, null, now);
      await inOrder(user, async ({ jobs }) => {
        const scope = changeable(user, company);
        const maxJobs = maxJobsOf(user);
        if ((await jobs.ofCompanies(scope, [companyId])).length >= maxJobs) {
          throw new AppError("invalid_input", `A company can have ${maxJobs} jobs. Please change one that is closed.`);
        }
        await jobs.create(scope, {
          ...{ ...textOf(input), id, companyId, status, publishedAt, closesAt },
          // Only the jobs that we have written are samples. What somebody writes in the demo is their own text.
          ...{ reviewNote: null, turnedDownAt: null, isSample: false, createdAt: now, updatedAt: now },
        });
      });
      return { id };
    },

    async readJob(user, id, page) {
      const job = await ownJob(user, id);
      const received = turnedDown(job) ? noApplications : await applications.ofJob(scopeOf(user), id, pageOfApplications(page));
      return describeManagedJob(job, received, clock());
    },

    async saveJob(user, id, input) {
      await limiter.take(limits.savesPerUser, user.id);
      const job = await ownJob(user, id);
      const now = clock();
      if (job.status === "published" && input.isDraft) {
        throw new AppError("invalid_input", "This job is online already. You can close it, but it cannot become a draft again.");
      }
      const isApproved = job.status === "published" && isSame(textOf(job), textOf(input));
      if (isApproved && input.closesOn === lastDayOf(job.closesAt)) return;
      const closesAt = readLastDay(input.closesOn, now);
      const changes: JobChanges = isApproved
        ? { closesAt, updatedAt: now }
        : { ...textOf(input), ...sendTo(job.company, input.isDraft, job.publishedAt, now), closesAt, reviewNote: null, updatedAt: now };
      const isSaved = await jobs.update(changeable(user, job), id, changes, job.updatedAt);
      if (!isSaved) throw new AppError("invalid_input", "This job has just changed in another window. Please load the page again.");
    },

    async closeJob(user, id) {
      await limiter.take(limits.savesPerUser, user.id);
      const job = await ownJob(user, id);
      if (job.status !== "closed") await jobs.update(changeable(user, job), id, { status: "closed", updatedAt: clock() });
    },

    async answer(user, applicationId, status) {
      await countLoggedChange(limiter, user.id);
      const application = isId(applicationId) ? await applications.find(scopeOf(user), applicationId) : null;
      if (!application?.jobId) throw noSuchApplication();
      const job = await ownJob(user, application.jobId).catch(() => {
        throw noSuchApplication();
      });
      if (turnedDown(job)) {
        throw new AppError("not_allowed", "An admin has turned this down, so you cannot answer until it is approved again.");
      }
      if (application.status === status) return;
      const event = { id: randomUUID(), applicationId, status, createdAt: clock() };
      // Everything but "withdrawn", also an earlier "Not selected", because people make mistakes.
      const from = (["received", "in_review", "interview", "offer", "rejected"] as const).filter((other) => other !== status);
      const isSaved = await database.transaction(({ applications }) => applications.setStatus(changeable(user, application), event, from));
      if (!isSaved) throw new AppError("invalid_input", "The applicant has taken this application back.");
    },
  };
}

function changeable(user: User, row: { workspaceId: string }): Scope {
  const scope = scopeToChange(user, row);
  if (!scope) throw new AppError("not_allowed", "This belongs to the sample world, so nobody can change it.");
  return scope;
}

/** Where a job goes when its employer saves it. In the practice copy nobody waits. */
function sendTo(company: Company, isDraft: boolean, publishedAt: Date | null, now: Date) {
  if (isDraft) return { status: "draft", publishedAt } as const;
  return isPractice(company) ? ({ status: "published", publishedAt: publishedAt ?? now } as const) : ({ status: "pending", publishedAt } as const);
}

type JobText = Omit<JobInput, "closesOn" | "isDraft">;
const textOf = ({ title, location, isRemote, type, level, salary, skills, description }: JobText): JobText => ({
  ...{ title, location, isRemote, type, level, salary, skills, description },
});

const isSame = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

function readLastDay(day: string | null, now: Date): Date | null {
  if (day === null) return null;
  const today = dayOf(now);
  if (day < today) throw fieldError("closesOn", "This day is over.");
  if (day > daysLater(today, maxOpenDays)) throw fieldError("closesOn", `Choose a day within the next ${maxOpenDays} days.`);
  return endOfDay(day);
}

const noSuchJob = () => new AppError("not_found", "This job does not exist.");
const noSuchApplication = () => new AppError("not_found", "This application does not exist.");
