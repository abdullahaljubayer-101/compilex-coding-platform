import { liveWorkspace, sampleWorkspace, type Scope } from "../ports/scope.ts";
import type { User } from "../ports/user-repository.ts";
import { isDemoUser } from "./permissions.ts";

/**
 * Which rows exist for a caller. Real accounts see the sample world and each other.
 * Demo visitors see the sample world and their own copy, and signed-out visitors see only the sample world.
 */
export function scopeOf(user: User | null): Scope {
  if (!user) return { reads: [sampleWorkspace], writes: null };
  if (isDemoUser(user)) return { reads: [sampleWorkspace, user.workspaceId], writes: user.workspaceId };
  return { reads: [sampleWorkspace, liveWorkspace], writes: liveWorkspace };
}

/** For the sign-in itself, which works on real accounts before there is a session. */
export const liveScope: Scope = { reads: [liveWorkspace], writes: liveWorkspace };
