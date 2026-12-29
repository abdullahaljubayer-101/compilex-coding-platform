import type { Answer, Verdict } from "@compilex/shared";
import type { Scope } from "./scope.ts";
import type { User } from "./user-repository.ts";

/** An answer that somebody handed in for a problem. */
export interface Submission {
  id: string;
  userId: string;
  problemSlug: string;
  /** Of the tests that judged it. */
  problemVersion: string;
  language: Answer["language"];
  /** Empty for sample people. */
  code: string;
  /** The same for the same code in the same language. */
  codeHash: string;
  verdict: Verdict;
  passed: number;
  total: number;
  /** Everything else that the judge said, as JSON. Null for made-up history. */
  result: string | null;
  createdAt: Date;
}

export type SubmissionSummary = Pick<Submission, "id" | "language" | "verdict" | "passed" | "total" | "createdAt">;

export type AcceptedAnswer = Pick<Submission, "problemSlug" | "language" | "createdAt">;

export interface Solver extends Pick<User, "username" | "displayName" | "isSample"> {
  solvedAt: Date;
}

/** Methods with a `userId` give only what this person did. The others show others, so they take the scope. */
export interface SubmissionRepository {
  /**
   * Handing in the same code again brings the first one up to date and makes no second one.
   * An accepted one never changes, so nobody can lose a solved problem. Returns the id that it has now.
   */
  save(scope: Scope, submission: Submission): Promise<string>;

  /** Null also when it belongs to somebody else. */
  find(userId: string, id: string): Promise<Submission | null>;

  /** Newest first. */
  list(userId: string, problemSlug: string, limit: number): Promise<SubmissionSummary[]>;

  /** The problems that this person has tried. */
  progress(userId: string): Promise<{ problemSlug: string; isSolved: boolean }[]>;

  /** All right answers of this person, the oldest first. */
  accepted(userId: string): Promise<AcceptedAnswer[]>;

  /** The code of all right answers of this person for one problem. */
  acceptedCode(userId: string, problemSlug: string): Promise<string[]>;

  /** How many different people have solved each problem, inside the scope only. */
  countSolvers(scope: Scope): Promise<Map<string, number>>;

  /** The last people who solved a problem for the first time. Nobody who hides the profile is in it. */
  lastSolvers(scope: Scope, problemSlug: string, limit: number): Promise<Solver[]>;

  /** Puts these in the place of everything that sample people did before. */
  replaceSamples(submissions: Submission[]): Promise<void>;
}
