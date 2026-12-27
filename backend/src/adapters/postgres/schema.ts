/** The Postgres schema that holds every table of this app. Nothing outside it is ever touched. */
export const schemaName = "compilex";

export interface Tables {
  rate_limits: RateLimitTable;
  task_runs: TaskRunTable;
}

interface RateLimitTable {
  bucket: string;
  window_start: Date;
  hits: number;
  expires_at: Date;
}

interface TaskRunTable {
  task: string;
  run_key: string;
  started_at: Date;
  finished_at: Date | null;
  result: string | null;
}
