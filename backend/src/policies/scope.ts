import { liveWorkspace, sampleWorkspace, type Scope, type WorkspaceId } from "../ports/scope.ts";
import type { User } from "../ports/user-repository.ts";
import { isDemoUser } from "./permissions.ts";

/**
 * Which rows exist for a caller. Real accounts see the sample world and each other, and employers and admins also
 * their own practice copy. Demo visitors see the sample world and their own copy, and signed-out visitors see only
 * the sample world.
 */
export function scopeOf(user: User | null): Scope {
  if (!user) return { reads: [sampleWorkspace], writes: null };
  if (isDemoUser(user)) return { reads: [sampleWorkspace, user.workspaceId], writes: user.workspaceId };
  return { reads: [sampleWorkspace, liveWorkspace, ...(hasPractice(user) ? [user.id] : [])], writes: liveWorkspace };
}

/** Real employers and admins get made-up rows to practice with, in a workspace with the id of the person. */
const hasPractice = ({ role }: User) => role === "employer" || role === "admin";

/** The practice copy of a real employer or admin. Whoever is in the demo has everything in one place. */
export const practiceScope = (user: User): Scope => ({ reads: [user.id], writes: user.id });

/**
 * To change a row that somebody has found in the own scope. Null for the sample world, which is the same for everyone
 * and which nobody edits.
 */
export function scopeToChange(user: User, { workspaceId }: { workspaceId: WorkspaceId }): Scope | null {
  const { reads, writes } = scopeOf(user);
  const canChange = workspaceId === writes || (reads.includes(workspaceId) && workspaceId !== sampleWorkspace);
  return canChange ? { reads: [workspaceId], writes: workspaceId } : null;
}

/** For the sign-in itself, which works on real accounts before there is a session. */
export const liveScope: Scope = { reads: [liveWorkspace], writes: liveWorkspace };
