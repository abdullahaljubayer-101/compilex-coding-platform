/** Results of the judge. The same code with the same tests always gives the same result. */
export interface SavedResultRepository {
  find(key: string): Promise<string | null>;
  /** Keeps the first one when two arrive together. */
  save(key: string, result: string, createdAt: Date): Promise<void>;
  removeBefore(time: Date): Promise<number>;
}
