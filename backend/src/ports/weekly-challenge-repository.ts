/** The problem of a week. It is the same for everyone and written down once, so new problems never change a week. */
export interface WeeklyChallenge {
  /** The date of the Monday, like "2027-01-04". */
  weekStart: string;
  problemSlug: string;
  bonusXp: number;
}

export interface WeeklyChallengeRepository {
  /** The newest first. */
  list(limit: number): Promise<WeeklyChallenge[]>;
  /** Keeps the first one when two arrive for the same week, and returns the one that counts. */
  save(challenge: WeeklyChallenge): Promise<WeeklyChallenge>;
}
