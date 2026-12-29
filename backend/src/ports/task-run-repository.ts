export interface TaskRunRepository {
  /**
   * Claims a task for one run key, for example the nightly job for one date.
   * Returns true for exactly one caller, so a task that is called twice does its work once.
   */
  start(run: { task: string; runKey: string; startedAt: Date }): Promise<boolean>;

  finish(run: { task: string; runKey: string; finishedAt: Date; result: string }): Promise<void>;

  find(task: string, runKey: string): Promise<TaskRun | null>;
}

export interface TaskRun {
  startedAt: Date;
  finishedAt: Date | null;
  result: string | null;
}
