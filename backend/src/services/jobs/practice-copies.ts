import type { Role } from "@compilex/shared";
import { liveScope, practiceScope } from "../../policies/scope.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database, Repositories } from "../../ports/database.ts";
import { liveWorkspace, sampleWorkspace, type Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { describePeopleToManage, firstToManage } from "../people/samples.ts";
import { describePractice, describeWaiting, firstOfPractice, firstOfWaiting } from "./sample-jobs.ts";

/** Made-up rows that only one real person sees, so an employer or an admin can try everything on the first day. */
export interface PracticeCopies {
  /**
   * An employer gets a company with jobs and applications. An admin gets companies and jobs that wait for approval, and
   * people to manage.
   */
  addFor(user: User): Promise<void>;
  /** For accounts that are older than this feature, and for those whose copy could not be made at the sign-up. */
  addMissing(): Promise<void>;
}

const pageSize = 50;
const sampleScope: Scope = { reads: [sampleWorkspace], writes: null };

export function createPracticeCopies(database: Database, clock: Clock): PracticeCopies {
  async function addFor(user: User): Promise<void> {
    if (user.workspaceId !== liveWorkspace || user.role === "learner") return;
    const scope = practiceScope(user);
    const isEmployer = user.role === "employer";
    const first = isEmployer ? firstOfPractice(user.id) : firstOfWaiting(user.id);
    if (user.role === "admin") await addPeople(user, scope);
    if (await database.repositories.companies.find(scope, first)) return;

    await database.transaction(async (repositories) => {
      // Two requests that arrive together must not make it twice.
      await repositories.users.lock(user.id);
      if (await repositories.companies.find(scope, first)) return;
      const people = await findSamplePeople(repositories);
      const copy = isEmployer ? describePractice(user.id, user, people, clock()) : describeWaiting(user.id, people, clock());
      await repositories.jobs.addCopy(scope, copy);
    });
  }

  async function addPeople(user: User, scope: Scope): Promise<void> {
    if (await database.repositories.users.find(scope, firstToManage(user.id))) return;
    await database.transaction(async ({ users }) => {
      await users.lock(user.id);
      if (await users.find(scope, firstToManage(user.id))) return;
      for (const person of describePeopleToManage(user.id, clock())) await users.create(scope, person);
    });
  }

  return {
    addFor,

    async addMissing() {
      const { users } = database.repositories;
      for (const role of ["employer", "admin"] satisfies Role[]) {
        for (let offset = 0; ; offset += pageSize) {
          const found = await users.list({ ...liveScope, reads: [liveWorkspace] }, { role, limit: pageSize, offset });
          for (const user of found.users) await addFor(user);
          if (found.users.length < pageSize) break;
        }
      }
    },
  };
}

/** Those who are in the database. Before the first `npm run seed` there are none, and then a copy has fewer rows. */
export const findSamplePeople = async ({ users }: Pick<Repositories, "users">): Promise<User[]> =>
  (await users.list(sampleScope, { limit: 100, offset: 0 })).users;
