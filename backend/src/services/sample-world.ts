import type { Clock } from "../ports/clock.ts";
import type { Database } from "../ports/database.ts";
import { describeSampleAudit } from "./admin/sample-audit.ts";
import { describeSampleJobs } from "./jobs/sample-jobs.ts";
import { describeSampleLearning } from "./learning/sample-learning.ts";
import { describeSamplePeople } from "./people/samples.ts";
import type { Catalog } from "./practice/catalog.ts";
import { describeSampleActivity } from "./practice/sample-activity.ts";
import type { WeeklyChallenges } from "./practice/weekly.ts";
import { describeSampleRanking } from "./ranking/sample-ranking.ts";

export interface SampleWorld {
  /** Creates it or brings it up to date. All its dates move along, so it never looks old. Real rows stay untouched. */
  save(): Promise<void>;
}

const weeksToRemember = 13;

export function createSampleWorld(database: Database, catalog: Catalog, weekly: WeeklyChallenges, clock: Clock): SampleWorld {
  return {
    async save() {
      const now = clock();
      await weekly.at(now);
      const people = describeSamplePeople(now);
      const weeks = await database.repositories.weeklyChallenges.list(weeksToRemember);
      const { submissions, xp: xpOfProblems } = describeSampleActivity(catalog, people, weeks, now);
      const { enrollments, passed, xp: xpOfQuizzes } = describeSampleLearning(people, submissions, now);
      const xp = [...xpOfProblems, ...xpOfQuizzes];
      const categoryOf = (slug: string) => catalog.all.find((problem) => problem.slug === slug)?.category;
      const { days, badges, follows } = describeSampleRanking(people, { submissions, passed, xp }, categoryOf, now);
      const jobs = describeSampleJobs(people, now);
      await database.transaction(async (repositories) => {
        await repositories.users.saveSamples(people);
        await repositories.submissions.replaceSamples(submissions);
        await repositories.learning.replaceSamples(enrollments, passed);
        await repositories.xp.replaceSamples(xp);
        await repositories.activity.replaceSamples(days);
        await repositories.badges.replaceSamples(badges);
        await repositories.follows.replaceSamples(follows);
        await repositories.companies.saveSamples(jobs.companies);
        await repositories.jobs.saveSamples(jobs.jobs);
        await repositories.applications.replaceSamples(jobs.applications, jobs.events);
        await repositories.audit.replaceSamples(describeSampleAudit(people, jobs, now));
      });
    },
  };
}
