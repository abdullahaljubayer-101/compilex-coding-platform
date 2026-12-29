import { randomUUID } from "node:crypto";
import type { AuditAction, CompanyReviews, CompanyStatus, Decision, JobReview, JobReviews, JobStatus, ReviewQuery } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { scopeOf, scopeToChange } from "../../policies/scope.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database, Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { countLoggedChange, type Limiter } from "../limiter.ts";
import { isMadeUp } from "./board.ts";
import { isId } from "./ids.ts";
import { describeManagedJob, pageOfApplications, shownStatus } from "./managed.ts";

/** What admins see and decide. Drafts are nobody's business but the employer's. */
export interface ReviewService {
  /** Whoever waits longest comes first. */
  companies(admin: User, query: ReviewQuery): Promise<CompanyReviews>;
  jobs(admin: User, query: ReviewQuery): Promise<JobReviews>;
  /** With one page of its applications. */
  job(admin: User, id: string, page: number): Promise<JobReview>;
  /** Also later, when an admin has a second thought. */
  decideCompany(admin: User, id: string, decision: Decision): Promise<void>;
  decideJob(admin: User, id: string, decision: Decision): Promise<void>;
}

const pageSize = 10;

const jobStatuses: Record<CompanyStatus, JobStatus[]> = {
  pending: ["pending"],
  approved: ["published", "closed"],
  rejected: ["rejected"],
};
/** A closed job needs no decision, and a draft was not sent. */
const decidable: readonly JobStatus[] = ["pending", "published", "rejected"];

interface Parts {
  database: Database;
  limiter: Limiter;
  clock: Clock;
}

export function createReviewService({ database, limiter, clock }: Parts): ReviewService {
  const { companies, jobs, applications, users } = database.repositories;
  const pageOf = ({ page }: ReviewQuery) => ({ limit: pageSize, offset: (page - 1) * pageSize });

  async function findJob(admin: User, id: string) {
    const job = isId(id) ? await jobs.find(scopeOf(admin), id) : null;
    if (!job || job.status === "draft") throw new AppError("not_found", "This job does not exist.");
    return job;
  }

  /** Writes the decision down together with who made it. `change` says whether the text is still the one that was read. */
  async function decide(admin: User, scope: Scope, action: AuditAction, targetId: string, change: (repositories: Repositories) => Promise<boolean>) {
    const isSaved = await database.transaction(async (repositories) => {
      if (!(await change(repositories))) return false;
      await repositories.audit.add(scope, { id: randomUUID(), actorId: admin.id, action, targetId, detail: null, createdAt: clock() });
      return true;
    });
    if (!isSaved) throw new AppError("invalid_input", "This has changed since you opened it. Please read it once more.");
  }

  return {
    async companies(admin, query) {
      const { companies: found, total } = await companies.list(scopeOf(admin), { status: query.status, ...pageOf(query) });
      return {
        companies: found.map((company) => ({
          ...{ id: company.id, name: company.name, website: company.website, about: company.about, status: company.status },
          ...{ isSample: company.isSample, owner: company.ownerName, jobs: company.jobs, note: company.reviewNote },
          canDecide: scopeToChange(admin, company) !== null,
          updatedAt: company.updatedAt.toISOString(),
        })),
        ...{ total, pageSize },
      };
    },

    async jobs(admin, query) {
      const { jobs: found, total } = await jobs.list(scopeOf(admin), { statuses: jobStatuses[query.status], ...pageOf(query) });
      return {
        jobs: found.map((job) => ({
          ...{ id: job.id, title: job.title, location: job.location, type: job.type, note: job.reviewNote },
          ...{ company: job.company.name, companyStatus: job.company.status, isSample: isMadeUp(job) },
          status: shownStatus(job, clock()),
          canDecide: canDecide(admin, job),
          updatedAt: job.updatedAt.toISOString(),
        })),
        ...{ total, pageSize },
      };
    },

    async job(admin, id, page) {
      const job = await findJob(admin, id);
      const scope = scopeOf(admin);
      const [received, owner] = await Promise.all([applications.ofJob(scope, id, pageOfApplications(page)), users.find(scope, job.company.ownerId)]);
      return {
        ...describeManagedJob(job, received, clock()),
        canDecide: canDecide(admin, job),
        owner: owner?.displayName ?? "",
      };
    },

    async decideCompany(admin, id, { isApproved, note, seen }) {
      await countLoggedChange(limiter, admin.id);
      const company = isId(id) ? await companies.find(scopeOf(admin), id) : null;
      if (!company) throw new AppError("not_found", "This company does not exist.");
      const scope = changeable(admin, company);
      const now = clock();
      await decide(admin, scope, isApproved ? "company.approved" : "company.rejected", id, (repositories) =>
        repositories.companies.update(
          scope,
          id,
          { status: isApproved ? "approved" : "rejected", turnedDownAt: isApproved ? null : now, reviewNote: note || null, updatedAt: now },
          new Date(seen),
        ),
      );
    },

    async decideJob(admin, id, { isApproved, note, seen }) {
      await countLoggedChange(limiter, admin.id);
      const job = await findJob(admin, id);
      const scope = changeable(admin, job);
      if (!decidable.includes(job.status)) throw new AppError("invalid_input", "This job is closed, so there is nothing to decide.");
      if (isApproved && job.company.status !== "approved") {
        throw new AppError("invalid_input", "Please approve the company first.");
      }
      const now = clock();
      const status = isApproved
        ? ({ status: "published", publishedAt: job.publishedAt ?? now, turnedDownAt: null } as const)
        : ({ status: "rejected", turnedDownAt: now } as const);
      await decide(admin, scope, isApproved ? "job.approved" : "job.rejected", id, (repositories) =>
        repositories.jobs.update(scope, id, { ...status, reviewNote: note || null, updatedAt: now }, new Date(seen)),
      );
    },
  };
}

const canDecide = (admin: User, job: { workspaceId: string; status: JobStatus }) =>
  scopeToChange(admin, job) !== null && decidable.includes(job.status);

function changeable(admin: User, row: { workspaceId: string }): Scope {
  const scope = scopeToChange(admin, row);
  if (!scope) throw new AppError("not_allowed", "This belongs to the sample world, which is the same for everyone.");
  return scope;
}
