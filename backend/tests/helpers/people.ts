import { randomUUID } from "node:crypto";
import { noLinks } from "@compilex/shared";
import { liveWorkspace, sampleWorkspace, type Scope } from "../../src/ports/scope.ts";
import type { Submission } from "../../src/ports/submission-repository.ts";
import type { NewUser } from "../../src/ports/user-repository.ts";

/** The scopes as they are written into the rules, so a mistake in `policies/scope.ts` cannot hide in the tests. */
export const signedOutScope: Scope = { reads: [sampleWorkspace], writes: null };
export const realScope: Scope = { reads: [sampleWorkspace, liveWorkspace], writes: liveWorkspace };
/** For looking at real rows alone. */
export const onlyReal: Scope = { reads: [liveWorkspace], writes: null };
export const demoScope = (visitId: string): Scope => ({ reads: [sampleWorkspace, visitId], writes: visitId });

export function aUser(changes: Partial<NewUser> = {}): NewUser {
  const id = changes.id ?? randomUUID();
  const username = changes.username ?? `person-${id.slice(0, 8)}`;
  return {
    id,
    authSubject: null,
    email: `${username}@example.com`,
    role: "learner",
    status: "active",
    isSample: false,
    username,
    displayName: "Some Person",
    bio: "",
    links: noLinks,
    isPublic: true,
    welcomedAt: new Date("2027-01-01T00:00:00.000Z"),
    createdAt: new Date("2027-01-01T00:00:00.000Z"),
    ...changes,
  };
}

export const aSubmission = (user: NewUser, changes: Partial<Submission> = {}): Submission => ({
  id: randomUUID(),
  userId: user.id,
  problemSlug: "two-sum",
  problemVersion: "v1",
  language: "python",
  code: "print(1)",
  codeHash: randomUUID(),
  verdict: "accepted",
  passed: 5,
  total: 5,
  result: '{"tests":[]}',
  createdAt: new Date("2027-01-01T00:00:00.000Z"),
  ...changes,
});
