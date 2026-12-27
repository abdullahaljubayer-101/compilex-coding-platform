/** How much was used of something that is free only up to a point, for each day. */
export interface UsageRepository {
  /**
   * Makes every other caller of this method wait until the end of the transaction. So nobody else can read the same
   * numbers and start something with them at the same moment. Call it first, and only in a transaction.
   */
  lock(): Promise<void>;

  /** Adds to the numbers of a day, for each bucket. Negative numbers give something back. */
  add(buckets: string[], day: string, usage: Usage): Promise<void>;

  /** The days from `since` on that have an entry, for these buckets. */
  read(buckets: string[], since: string): Promise<DayOfUsage[]>;

  removeBefore(day: string): Promise<number>;
}

export interface Usage {
  runs: number;
  cpuMs: number;
}

export interface DayOfUsage extends Usage {
  bucket: string;
  /** Like "2027-01-31". */
  day: string;
}
