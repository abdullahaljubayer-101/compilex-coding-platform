/**
 * Every row that people can see belongs to a workspace: the world of real accounts, the sample world,
 * or the private copy of one demo visit (its id is the workspace).
 */
export type WorkspaceId = string;

export const liveWorkspace = "live";
export const sampleWorkspace = "sample";

/**
 * Which rows exist for a caller. Repositories take it as their first argument and never look outside it.
 * It is made in `policies/scope.ts` and nowhere else.
 */
export interface Scope {
  readonly reads: readonly WorkspaceId[];
  /** Null for callers who may change nothing. */
  readonly writes: WorkspaceId | null;
}

export function workspaceToWrite(scope: Scope): WorkspaceId {
  if (scope.writes === null) throw new Error("This scope may not write");
  return scope.writes;
}
