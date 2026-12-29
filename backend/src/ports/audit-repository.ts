import type { AuditAction } from "@compilex/shared";
import type { Scope } from "./scope.ts";

/** Something that an admin did with the rows of somebody else. */
export interface AuditEntry {
  id: string;
  /** Null after the account was deleted. */
  actorId: string | null;
  action: AuditAction;
  /** The company, the job, the application or the person. For content its type and name, like "problem/two-sum". */
  targetId: string;
  /** What exactly has changed, like "learner to employer". */
  detail: string | null;
  createdAt: Date;
}

export interface AuditEntryWithNames extends AuditEntry {
  actor: { displayName: string; isSample: boolean } | null;
  /** The name of the person or the company, "job at company", or "applicant, job". Null for content and for what is gone. */
  target: string | null;
}

export interface AuditRepository {
  add(scope: Scope, entry: AuditEntry): Promise<void>;
  /** The newest first, and how many there are on all pages. */
  list(
    scope: Scope,
    query: { actions?: readonly AuditAction[] | undefined; limit: number; offset: number },
  ): Promise<{ entries: AuditEntryWithNames[]; total: number }>;
  /** Writes the entries of the sample world again. */
  replaceSamples(entries: AuditEntry[]): Promise<void>;
}
