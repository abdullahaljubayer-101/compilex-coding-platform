import type { Language } from "@compilex/shared";

/** What the judge needs to know of a problem. Where it comes from is not its business. */
export interface ProblemToJudge {
  /** Changes with every change of the tests, so a saved result is never used for other tests. */
  version: string;
  /** How the answer of a learner becomes a program. */
  kind: { type: "program"; languages: readonly Language[] } | { type: "function"; name: string } | { type: "sql" };
  checker: Checker;
  /** Visible ones first. */
  tests: ProblemTest[];
}

export interface ProblemTest {
  input: string;
  expected: string;
  isHidden: boolean;
}

/**
 * How an output is compared with the expected one.
 * `text`: the same lines, without spaces and empty lines at the end.
 * `json`: the same value. `rows`: the same rows in any order. `ordered_rows`: also in the same order.
 */
export type Checker = "text" | "json" | "rows" | "ordered_rows";
