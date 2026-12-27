/** One visitor of the demo. Its id is also the workspace that holds the private copy. */
export interface DemoVisit {
  id: string;
  visitorHash: string;
  createdAt: Date;
  lastSeenAt: Date;
}

export interface DemoVisitRepository {
  create(visit: DemoVisit): Promise<void>;
  findByVisitor(visitorHash: string): Promise<DemoVisit | null>;
  touch(id: string, now: Date): Promise<void>;
  count(): Promise<number>;

  /**
   * Removes visits with everything inside them: those that started before one time or were quiet since the other.
   * Call it in a transaction, so a visit never leaves people behind.
   */
  removeOld(limits: { startedBefore: Date; quietSince: Date }): Promise<number>;
}
