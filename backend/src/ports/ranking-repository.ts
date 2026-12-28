import type { Scope } from "./scope.ts";

/** The place of one learner. */
export interface Place {
  xp: number;
  /** The same for everybody with the same points. Null without any points. */
  rank: number | null;
  /** How many people have a place. */
  people: number;
}

export interface BoardQuery {
  readerId: string | null;
  /** Only points from this moment on count. Null counts all of them. */
  from: Date | null;
  /** Compares only these people, also those without points. Null compares everybody who has points. */
  among: string[] | null;
  limit: number;
  offset: number;
}

export interface BoardEntry {
  userId: string;
  username: string;
  displayName: string;
  isSample: boolean;
  /** Points and solved problems since `from`. */
  xp: number;
  solved: number;
  rank: number | null;
  /** With all points, whatever `from` says. */
  totalXp: number;
  totalRank: number | null;
  /** The place at the moment `from`. Null for somebody who had no points then. */
  rankBefore: number | null;
}

export interface Board {
  /** The best first. With the same points, the one who had them first. */
  entries: BoardEntry[];
  /** The reader, also when it is on another page. */
  own: BoardEntry | null;
  /** How many people are on all pages. */
  total: number;
}

/**
 * Compares the points of learners. Only people inside the scope exist, and among them only those who do not hide
 * their profile. The reader always counts, also with a hidden profile.
 */
export interface RankingRepository {
  /** Null for somebody who cannot be on the leaderboard, like an employer or a hidden person. */
  place(scope: Scope, readerId: string | null, userId: string): Promise<Place | null>;
  board(scope: Scope, query: BoardQuery): Promise<Board>;
}
