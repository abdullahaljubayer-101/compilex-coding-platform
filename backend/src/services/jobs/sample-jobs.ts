import type { ApplicationStatus } from "@compilex/shared";
import {
  practiceApplications,
  practiceCompany,
  sampleCompanies,
  sampleNotes,
  waitingCompanies,
  type SampleCompany,
  type SampleJob,
} from "../../../content/sample-jobs.ts";
import type { ApplicationEvent, NewApplication } from "../../ports/application-repository.ts";
import type { NewCompany } from "../../ports/company-repository.ts";
import type { CompanyCopy, NewJob } from "../../ports/job-repository.ts";
import type { User } from "../../ports/user-repository.ts";
import { chance, sampleId } from "../people/samples.ts";
import { closingTime } from "./dates.ts";

const day = 24 * 60 * 60_000;
/** All companies are older than their first job. */
const companyAge = 120 * day;
const applicationCount = 60;

type Person = Pick<User, "id" | "username" | "role" | "createdAt">;

/** The steps that lead to a status. */
const waysTo: Record<ApplicationStatus, ApplicationStatus[]> = {
  received: ["received"],
  in_review: ["received", "in_review"],
  interview: ["received", "in_review", "interview"],
  offer: ["received", "in_review", "interview", "offer"],
  rejected: ["received", "in_review", "rejected"],
  withdrawn: ["received", "withdrawn"],
};

/** The companies, jobs and applications of the sample world. They follow only from their texts, the names and the date. */
export function describeSampleJobs(people: Person[], now: Date): CompanyCopy {
  const copy = empty();
  for (const sample of sampleCompanies) {
    const owner = people.find(({ username }) => username === sample.owner)!;
    const company = toCompany("", sample, owner.id, "approved", now);
    copy.companies.push(company);
    for (const job of sample.jobs) copy.jobs.push(toJob("", company, job, "published", now));
  }

  const learners = people.filter(({ role }) => role === "learner");
  const pairs = copy.jobs
    .flatMap((job) => learners.map((person) => ({ job, person })))
    .toSorted((a, b) => chance(a.person.username, a.job.id) - chance(b.person.username, b.job.id))
    .slice(0, applicationCount);
  for (const { job, person } of pairs) {
    const start = Math.max(job.publishedAt!.getTime(), person.createdAt.getTime());
    const createdAt = new Date(start + chance(person.username, job.id, "day") * (now.getTime() - start) * 0.95);
    const status = usualStatus((now.getTime() - createdAt.getTime()) / day, chance(person.username, job.id, "status"));
    const company = copy.companies.find(({ id }) => id === job.companyId)!;
    addApplication(copy, "", { job, company, person, status, createdAt, now });
  }
  return copy;
}

/** The company to practice with, with its jobs and applications. Its jobs are published at once. */
export function describePractice(workspaceId: string, owner: Pick<User, "id">, people: Person[], now: Date): CompanyCopy {
  const copy = empty();
  const company = toCompany(workspaceId, practiceCompany, owner.id, "approved", now);
  copy.companies.push(company);
  for (const job of practiceCompany.jobs) copy.jobs.push(toJob(workspaceId, company, job, "published", now));
  for (const { job: index, who, daysAgo, status } of practiceApplications) {
    const [job, person] = [copy.jobs[index]!, people.find(({ username }) => username === who)];
    const createdAt = new Date(now.getTime() - (daysAgo + 0.1 + 0.5 * chance(who, "practice")) * day);
    if (person) addApplication(copy, workspaceId, { job, company, person, status, createdAt, now });
  }
  return copy;
}

/** Companies and jobs that wait for an admin. */
export function describeWaiting(workspaceId: string, people: Person[], now: Date): CompanyCopy {
  const copy = empty();
  for (const sample of waitingCompanies) {
    const owner = people.find(({ username }) => username === sample.owner);
    if (!owner) continue;
    const company = toCompany(workspaceId, sample, owner.id, "pending", now);
    copy.companies.push(company);
    for (const job of sample.jobs) copy.jobs.push(toJob(workspaceId, company, job, "pending", now));
  }
  return copy;
}

const companyIdOf = (workspaceId: string, name: string) => sampleId(`${workspaceId} company ${name}`);
const jobIdOf = (workspaceId: string, company: string, title: string) => sampleId(`${workspaceId} job ${company} ${title}`);

/** Where to find a job of the sample world. */
export const sampleJobId = (company: string, title: string) => jobIdOf("", company, title);

/** The first row of a copy. When it is there, the others are there too. */
export const firstOfPractice = (workspaceId: string) => companyIdOf(workspaceId, practiceCompany.name);
export const firstOfWaiting = (workspaceId: string) => companyIdOf(workspaceId, waitingCompanies[0]!.name);

const empty = (): CompanyCopy => ({ companies: [], jobs: [], applications: [], events: [] });

function toCompany(
  workspaceId: string,
  { name, about, jobs }: Pick<SampleCompany, "name" | "about" | "jobs">,
  ownerId: string,
  status: NewCompany["status"],
  now: Date,
): NewCompany {
  const createdAt = new Date(now.getTime() - (status === "pending" ? postedAgo(name, jobs[0]!) + 0.1 * day : companyAge));
  return {
    ...{ id: companyIdOf(workspaceId, name), ownerId, name, about, status, createdAt, updatedAt: createdAt },
    ...{ website: null, reviewNote: null, turnedDownAt: null, isSample: true },
  };
}

function toJob(workspaceId: string, company: NewCompany, job: SampleJob, status: "published" | "pending", now: Date): NewJob {
  const { title, location, isRemote = false, type = "full_time", level, salary = null, skills, description, closesInDays } = job;
  const postedAt = new Date(now.getTime() - postedAgo(company.name, job));
  return {
    id: jobIdOf(workspaceId, company.name, title),
    companyId: company.id,
    ...{ title, location, isRemote, type, level, salary, skills, description, status },
    ...{ reviewNote: null, turnedDownAt: null, isSample: true, createdAt: postedAt, updatedAt: postedAt },
    publishedAt: status === "published" ? postedAt : null,
    closesAt: closesInDays === undefined ? null : closingTime(now, closesInDays),
  };
}

const postedAgo = (company: string, { title, postedDaysAgo }: SampleJob) => (postedDaysAgo + 0.1 + 0.8 * chance(company, title)) * day;

function usualStatus(daysAgo: number, luck: number): ApplicationStatus {
  if (daysAgo < 0.5) return "received";
  if (daysAgo < 3) return "in_review";
  if (daysAgo < 7) return luck < 0.6 ? "interview" : "rejected";
  if (luck < 0.25) return "offer";
  return luck < 0.75 ? "rejected" : luck < 0.92 ? "interview" : "withdrawn";
}

interface SampleApplication {
  job: NewJob;
  company: NewCompany;
  person: Person;
  status: ApplicationStatus;
  createdAt: Date;
  now: Date;
}

function addApplication(copy: CompanyCopy, workspaceId: string, { job, company, person, status, createdAt, now }: SampleApplication): void {
  const id = sampleId(`${workspaceId} application ${job.id} ${person.username}`);
  const way = waysTo[status];
  const events: ApplicationEvent[] = way.map((step, index) => ({
    id: sampleId(`${id} event ${index}`),
    applicationId: id,
    status: step,
    // Spread over the time since then, so none of them lies in the future.
    createdAt: new Date(createdAt.getTime() + ((now.getTime() - createdAt.getTime()) * index) / way.length),
  }));
  const note = sampleNotes[Math.floor(chance(person.username, job.id, "note") * sampleNotes.length)]!;
  const application: NewApplication = {
    ...{ id, jobId: job.id, applicantId: person.id, jobTitle: job.title, companyName: company.name },
    ...{ isSampleJob: true, isAutomatic: false, usesSampleCv: true, cvFileId: null, status, createdAt },
    note: note.replaceAll("{skill}", job.skills[0]!).replaceAll("{title}", job.title),
    updatedAt: events.at(-1)!.createdAt,
  };
  copy.applications.push(application);
  copy.events.push(...events);
}
