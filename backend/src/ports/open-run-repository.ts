/** A job that uses a machine right now. */
export interface OpenRun {
  id: string;
  /** Everything that this job counts for, like the person, the address and everyone. */
  buckets: string[];
  day: string;
  /** After this time the machine is gone for sure, also when the API stopped in the middle. */
  endsBy: Date;
}

export interface OpenRunRepository {
  create(run: OpenRun): Promise<void>;
  list(): Promise<OpenRun[]>;
  /** Returns the job for exactly one caller, so it is never counted twice. */
  remove(id: string): Promise<OpenRun | null>;
}
