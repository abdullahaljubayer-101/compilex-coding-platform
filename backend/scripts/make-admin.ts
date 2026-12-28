/**
 * Makes an existing account an admin: npm run make-admin -- name@example.com
 * There is no other way to become one, neither on the website nor in the API.
 */
import { emailSchema } from "@compilex/shared";
import { liveScope } from "../src/policies/scope.ts";
import { createPracticeCopies } from "../src/services/jobs/practice-copies.ts";
import { withDatabase } from "./with-database.ts";

const email = emailSchema.safeParse(process.argv[2]);
if (!email.success) throw new Error("Usage: npm run make-admin -- name@example.com");

await withDatabase(async (database) => {
  const { users } = database.repositories;
  const found = await users.list(liveScope, { search: email.data, limit: 50, offset: 0 });
  const user = found.users.find((candidate) => candidate.email === email.data);
  if (!user) throw new Error("Nobody has signed up with this address yet.");

  await users.update(liveScope, user.id, { role: "admin" });
  await createPracticeCopies(database, () => new Date()).addFor({ ...user, role: "admin" });
  console.log(`Done: ${user.username} is an admin and must turn on two-step sign-in before the admin area opens.`);
});
