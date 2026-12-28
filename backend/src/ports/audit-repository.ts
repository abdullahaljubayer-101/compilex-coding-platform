import type { Scope } from "./scope.ts";

export const auditActions = ["company.approved", "company.rejected", "job.approved", "job.rejected", "cv.opened"] as const;
export type AuditAction = (typeof auditActions)[number];

/** Something that an admin did with the rows of somebody else. */
export interface AuditEntry {
  id: string;
  /** Null after the account was deleted. */
  actorId: string | null;
  action: AuditAction;
  /** The company, the job or the application. */
  targetId: string;
  createdAt: Date;
}

export interface AuditRepository {
  add(scope: Scope, entry: AuditEntry): Promise<void>;
  /** The newest first. */
  list(scope: Scope, limit: number): Promise<AuditEntry[]>;
}
