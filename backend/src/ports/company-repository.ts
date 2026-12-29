import type { CompanyStatus } from "@compilex/shared";
import type { Scope, WorkspaceId } from "./scope.ts";

export interface Company {
  id: string;
  workspaceId: WorkspaceId;
  ownerId: string;
  name: string;
  website: string | null;
  about: string;
  status: CompanyStatus;
  /** What the admin wrote with the last decision. */
  reviewNote: string | null;
  /** Set when an admin says no, and empty again after the next yes. Whatever the employer changes meanwhile, it stays. */
  turnedDownAt: Date | null;
  isSample: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type NewCompany = Omit<Company, "workspaceId">;

/** A company as the admin sees it in a list. */
export interface ListedCompany extends Company {
  ownerName: string;
  jobs: number;
}

export type CompanyChanges = Partial<Pick<Company, "name" | "website" | "about" | "status" | "reviewNote" | "turnedDownAt">> & { updatedAt: Date };

/** `reads` of the scope decides what is found, and `writes` what can be changed. */
export interface CompanyRepository {
  create(scope: Scope, company: NewCompany): Promise<void>;
  /** All companies of one person. */
  owned(scope: Scope, ownerId: string): Promise<Company[]>;
  find(scope: Scope, id: string): Promise<Company | null>;
  /** Whoever waits longest comes first. */
  list(scope: Scope, query: { status: CompanyStatus; limit: number; offset: number }): Promise<{ companies: ListedCompany[]; total: number }>;

  /** With `seen`, only when nothing has changed since then. False when nothing was changed. */
  update(scope: Scope, id: string, changes: CompanyChanges, seen?: Date): Promise<boolean>;

  /** Creates the sample companies or brings them up to date. Rows of real people may point to them, so none is deleted. */
  saveSamples(companies: NewCompany[]): Promise<void>;
}
