import type { Scope } from "./scope.ts";

/** The place of one learner. */
export interface Place {
  xp: number;
  /** The same for everybody with the same points. Null without any points. */
  rank: number | null;
  /** How many people have a place. */
  people: number;
}

/**
 * Compares the points of learners. Only people inside the scope exist, and among them only those who do not hide
 * their profile. The reader always counts, also with a hidden profile.
 */
export interface RankingRepository {
  /** Null for somebody who cannot be on the leaderboard, like an employer or a hidden person. */
  place(scope: Scope, readerId: string | null, userId: string): Promise<Place | null>;
}
