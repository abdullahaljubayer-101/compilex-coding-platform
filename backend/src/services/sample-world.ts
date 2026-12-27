import type { Clock } from "../ports/clock.ts";
import type { Database } from "../ports/database.ts";
import { describeSamplePeople } from "./people/samples.ts";
import type { Catalog } from "./practice/catalog.ts";
import { describeSampleActivity } from "./practice/sample-activity.ts";
import type { WeeklyChallenges } from "./practice/weekly.ts";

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
      const { submissions, xp } = describeSampleActivity(catalog, people, weeks, now);
      await database.transaction(async (repositories) => {
        await repositories.users.saveSamples(people);
        await repositories.submissions.replaceSamples(submissions);
        await repositories.xp.replaceSamples(xp);
      });
    },
  };
}
