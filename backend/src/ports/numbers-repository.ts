import type { Role } from "@compilex/shared";
import type { Scope } from "./scope.ts";
import type { User } from "./user-repository.ts";

/** Counted rows of the workspaces that a scope can read. Nobody is named in them. */
export interface CountedRows {
  people: { role: Role; status: User["status"]; count: number }[];
  /** Who has joined since the asked time. */
  joined: number;
  answers: { total: number; accepted: number };
  /** Only days with an answer. The days are those in Dhaka, like "2027-01-31". */
  days: { day: string; total: number; accepted: number }[];
  lessonsPassed: number;
  /** Without those that were taken back. */
  applications: number;
}

export interface NumbersRepository {
  count(scope: Scope, since: { joined: Date; days: Date }): Promise<CountedRows>;
}
