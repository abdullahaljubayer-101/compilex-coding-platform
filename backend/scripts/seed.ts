/** Adds the sample world to the database, or brings it up to date. Running it again makes no doubles. */
import { createCatalog } from "../src/services/practice/catalog.ts";
import { createWeeklyChallenges } from "../src/services/practice/weekly.ts";
import { createSampleWorld } from "../src/services/sample-world.ts";
import { withDatabase } from "./with-database.ts";

await withDatabase(async (database) => {
  // Sample people never hand in anything, so the secret of the hidden tests is not needed here.
  const catalog = createCatalog("");
  const weekly = createWeeklyChallenges(catalog, database.repositories);
  await createSampleWorld(database, catalog, weekly, () => new Date()).save();
  console.log("Done: the sample people, what they have solved, and the sample jobs are there.");
});
