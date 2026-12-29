import { demoApplications } from "../../../content/sample-jobs.ts";
import type { Repositories } from "../../ports/database.ts";
import type { CompanyCopy } from "../../ports/job-repository.ts";
import { sampleWorkspace, type Scope } from "../../ports/scope.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import { isMadeUp } from "../jobs/board.ts";
import { findSamplePeople } from "../jobs/practice-copies.ts";
import { describePractice, describeWaiting, sampleJobId } from "../jobs/sample-jobs.ts";
import { sampleId } from "../people/samples.ts";

const day = 24 * 60 * 60_000;
const sampleScope: Scope = { reads: [sampleWorkspace], writes: null };

/**
 * What a new demo visit has to do with jobs: a company of the employer with jobs and applications, companies and jobs
 * that wait for the admin, and two applications of the learner. Call it in a transaction.
 */
export async function addDemoJobs(repositories: Repositories, scope: Scope, demo: { learner: NewUser; employer: NewUser }): Promise<void> {
  const { learner, employer } = demo;
  const [workspaceId, now] = [scope.writes!, learner.createdAt];
  const people = await findSamplePeople(repositories);
  const copies: CompanyCopy[] = [describePractice(workspaceId, employer, people, now), describeWaiting(workspaceId, people, now)];

  const sent: CompanyCopy = { companies: [], jobs: [], applications: [], events: [] };
  for (const { company, job: title, daysAgo, note } of demoApplications) {
    const job = await repositories.jobs.find(sampleScope, sampleJobId(company, title));
    if (!job) continue;
    const [id, createdAt] = [sampleId(`${learner.id} application ${job.id}`), new Date(now.getTime() - daysAgo * day)];
    sent.applications.push({
      ...{ id, jobId: job.id, applicantId: learner.id, jobTitle: job.title, companyName: job.company.name, note },
      ...{ isSampleJob: isMadeUp(job), isAutomatic: true, usesSampleCv: true, cvFileId: null },
      ...{ status: "received", createdAt, updatedAt: createdAt },
    });
    sent.events.push({ id: sampleId(`${id} event`), applicationId: id, status: "received", createdAt });
  }

  await repositories.jobs.addCopy(scope, {
    companies: copies.flatMap(({ companies }) => companies),
    jobs: copies.flatMap(({ jobs }) => jobs),
    applications: [...copies, sent].flatMap(({ applications }) => applications),
    events: [...copies, sent].flatMap(({ events }) => events),
  });
}
