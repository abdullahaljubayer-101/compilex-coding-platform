/** Adds the sample world to the database, or brings it up to date. Running it again makes no doubles. */
import { createPracticeCopies } from "../src/services/jobs/practice-copies.ts";
import { createCatalog } from "../src/services/practice/catalog.ts";
import { createWeeklyChallenges } from "../src/services/practice/weekly.ts";
import { createSampleWorld } from "../src/services/sample-world.ts";
import { withDatabase } from "./with-database.ts";

await withDatabase(async (database) => {
  // Sample people never hand in anything, so the secret of the hidden tests is not needed here.
  const catalog = createCatalog("");
  const weekly = createWeeklyChallenges(catalog, database.repositories);
  const clock = () => new Date();
  await createSampleWorld(database, catalog, weekly, clock).save();
  await createPracticeCopies(database, clock).addMissing();
  console.log("Done: the sample people, what they have solved, the sample jobs, and what employers and admins practice with.");
});
