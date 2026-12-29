import { randomUUID } from "node:crypto";
import { noLinks, roles, type Role } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { demoLimits, limits } from "../../policies/limits.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database, Repositories } from "../../ports/database.ts";
import type { DemoVisit } from "../../ports/demo-visit-repository.ts";
import type { Scope } from "../../ports/scope.ts";
import type { NewUser, User } from "../../ports/user-repository.ts";
import type { Limiter } from "../limiter.ts";
import { describePeopleToManage, sampleId } from "../people/samples.ts";
import type { DemoHistory } from "../practice/demo-history.ts";
import { newToken, type Secrets } from "../secrets.ts";
import type { OpenSession, SessionService } from "../sessions.ts";
import { addDemoJobs } from "./demo-jobs.ts";

export interface DemoService {
  /**
   * Opens the demo in one click. Every visitor gets a private copy with one person for each role.
   * The same browser comes back to the same visit for a day. `visit` is the cookie that makes this work.
   */
  enter(role: Role, visitor: { visitToken: string | null; ip: string; deviceLabel: string }): Promise<DemoEntry>;

  /** Continues the same visit in another role. */
  switchRole(current: User, role: Role, deviceLabel: string): Promise<OpenSession>;
}

export interface DemoEntry {
  session: OpenSession;
  visit: OpenSession;
}

interface Dependencies {
  database: Database;
  sessions: SessionService;
  limiter: Limiter;
  secrets: Secrets;
  clock: Clock;
  addHistory: DemoHistory;
}

const hour = 60 * 60_000;

export function createDemoService(dependencies: Dependencies): DemoService {
  const { database, sessions, limiter, secrets, clock, addHistory } = dependencies;
  const { users, demoVisits } = database.repositories;
  const hashVisitor = (token: string) => secrets.hash("demo-visitor", token);

  async function openAs(visit: Pick<DemoVisit, "id" | "createdAt">, role: Role, deviceLabel: string) {
    const user = await users.find(visitScope(visit.id), demoUserId(visit.id, role));
    if (!user) throw demoEnded();
    return sessions.open(user, { state: "active", deviceLabel, endsAt: endOf(visit) });
  }

  async function findVisit(token: string | null): Promise<{ token: string; visit: DemoVisit } | null> {
    const visit = token ? await demoVisits.findByVisitor(hashVisitor(token)) : null;
    return token && visit && endOf(visit) > clock() ? { token, visit } : null;
  }

  async function startVisit(ip: string): Promise<{ token: string; visit: DemoVisit }> {
    await limiter.take(limits.demoVisitsPerIp, ip).catch(sayDemoIsFull);
    await makeRoom();

    const now = clock();
    const token = newToken();
    const visit = { id: randomUUID(), visitorHash: hashVisitor(token), createdAt: now, lastSeenAt: now };
    await database.transaction(async (repositories) => {
      await repositories.demoVisits.create(visit);
      const scope = visitScope(visit.id);
      for (const role of roles) await repositories.users.create(scope, aDemoUser(visit, role));
      for (const person of describePeopleToManage(visit.id, now)) await repositories.users.create(scope, person);
      const learner = aDemoUser(visit, "learner");
      await addHistory(repositories, scope, learner);
      await addDemoJobs(repositories, scope, { learner, employer: aDemoUser(visit, "employer") });
    });
    return { token, visit };
  }

  /** The nightly job can be late, so old visits also leave when their place is needed. */
  async function makeRoom() {
    if ((await demoVisits.count()) < demoLimits.openVisits) return;
    await database.transaction((repositories) => removeOldVisits(repositories, clock()));
    if ((await demoVisits.count()) >= demoLimits.openVisits) throw demoIsFull();
  }

  return {
    async enter(role, { visitToken, ip, deviceLabel }) {
      const { token, visit } = (await findVisit(visitToken)) ?? (await startVisit(ip));
      return {
        session: await openAs(visit, role, deviceLabel),
        visit: { token, expiresAt: endOf(visit) },
      };
    },

    switchRole: (current, role, deviceLabel) =>
      openAs({ id: current.workspaceId, createdAt: current.createdAt }, role, deviceLabel),
  };
}

/** Removes visits that are over or were left hours ago, with everything in them. Call it in a transaction. */
export function removeOldVisits({ demoVisits }: Repositories, now: Date): Promise<number> {
  return demoVisits.removeOld({
    startedBefore: new Date(now.getTime() - demoLimits.hours * hour),
    quietSince: new Date(now.getTime() - demoLimits.quietHours * hour),
  });
}

const endOf = (visit: Pick<DemoVisit, "createdAt">) => new Date(visit.createdAt.getTime() + demoLimits.hours * hour);

const visitScope = (visitId: string): Scope => ({ reads: [visitId], writes: visitId });

/** Follows from the visit, so it is found again whatever the visitor changes in the profile. */
const demoUserId = (visitId: string, role: Role) => sampleId(`visit ${visitId} ${role}`);

const demoPeople: Record<Role, { name: string; bio: string }> = {
  learner: { name: "Demo Learner", bio: "I am trying out CompileX as a learner. Change me, nobody else will see it." },
  employer: { name: "Demo Employer", bio: "I am trying out CompileX as an employer. Change me, nobody else will see it." },
  admin: { name: "Demo Admin", bio: "I am trying out CompileX as an admin. Change me, nobody else will see it." },
};

function aDemoUser({ id, createdAt }: DemoVisit, role: Role): NewUser {
  const { name, bio } = demoPeople[role];
  return {
    id: demoUserId(id, role),
    authSubject: null,
    email: `demo-${role}@example.com`,
    role,
    status: "active",
    isSample: false,
    username: `demo-${role}`,
    displayName: name,
    bio,
    links: noLinks,
    isPublic: true,
    welcomedAt: createdAt,
    createdAt,
  };
}

const demoIsFull = () =>
  new AppError("demo_full", "The demo is full right now. You can look around, or create an account.");

function sayDemoIsFull(error: unknown): never {
  throw error instanceof AppError && error.code === "too_many_requests" ? demoIsFull() : error;
}

const demoEnded = () => new AppError("not_found", "This demo visit is over. Please start the demo again.");
