/** The days on which somebody handed in a right answer that was new. Streaks are counted from them. */
export interface ActivityRepository {
  /** `day` is a date in Dhaka, like "2027-01-31". The same day again changes nothing. */
  add(userId: string, day: string): Promise<void>;

  /** The oldest first. People without any day are not in it. */
  days(userIds: string[]): Promise<Map<string, string[]>>;

  /** Puts these in the place of all days that sample people had before. */
  replaceSamples(days: { userId: string; day: string }[]): Promise<void>;
}
