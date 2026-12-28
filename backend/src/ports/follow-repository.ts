import type { Scope } from "./scope.ts";

export interface Follow {
  followerId: string;
  followedId: string;
  createdAt: Date;
}

/**
 * Who follows whom. Like on the leaderboard, hidden and suspended people and everybody outside the scope do not
 * exist for the reader, also not in a count. Only the reader is always there.
 */
export interface FollowRepository {
  /** Following somebody twice changes nothing. */
  add(followerId: string, followedId: string, createdAt: Date): Promise<void>;
  remove(followerId: string, followedId: string): Promise<void>;

  /** The ids of the learners whom the reader follows. */
  followedBy(scope: Scope, readerId: string): Promise<string[]>;

  /** Puts these in the place of everybody whom sample people followed before. Who follows them stays. */
  replaceSamples(follows: Follow[]): Promise<void>;

  count(scope: Scope, readerId: string | null, userId: string): Promise<{ followers: number; following: number }>;
}
