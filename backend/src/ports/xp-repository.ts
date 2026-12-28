import type { Scope } from "./scope.ts";

/** Only sample people have points for quizzes so far. Everybody else can get them when the lessons open. */
export type XpReason = "problem_solved" | "weekly_bonus" | "lesson_quiz";

/** Points that somebody earned. */
export interface XpEvent {
  userId: string;
  reason: XpReason;
  /** What the points are for, like the slug of a problem. */
  ref: string;
  amount: number;
  createdAt: Date;
}

export interface XpRepository {
  /**
   * Gives the points once for the same person, reason and `ref`, also when two requests arrive together.
   * False means that this person had them already.
   */
  add(scope: Scope, event: XpEvent): Promise<boolean>;

  has(userId: string, reason: XpReason, ref: string): Promise<boolean>;
  total(userId: string): Promise<number>;
  /** The oldest first. */
  list(userId: string): Promise<XpEvent[]>;

  /** How many people got points for the same thing since then, inside the scope only. */
  count(scope: Scope, reason: XpReason, ref: string, since: Date): Promise<number>;

  /** Puts these in the place of all points that sample people had before. */
  replaceSamples(events: XpEvent[]): Promise<void>;
}
