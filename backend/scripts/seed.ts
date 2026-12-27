/** Adds the sample world to the database, or brings it up to date. Running it again makes no doubles. */
import { createSamplePeople } from "../src/services/people/samples.ts";
import { withDatabase } from "./with-database.ts";

await withDatabase(async ({ repositories }) => {
  await createSamplePeople(repositories, () => new Date()).save();
  console.log("Done: the sample people are there.");
});
