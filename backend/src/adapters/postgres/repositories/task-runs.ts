import type { Kysely } from "kysely";
import type { TaskRunRepository } from "../../../ports/task-run-repository.ts";
import type { Tables } from "../schema.ts";

export function createTaskRunRepository(db: Kysely<Tables>): TaskRunRepository {
  return {
    async start({ task, runKey, startedAt }) {
      const { numInsertedOrUpdatedRows } = await db
        .insertInto("task_runs")
        .values({ task, run_key: runKey, started_at: startedAt, finished_at: null, result: null })
        .onConflict((conflict) => conflict.columns(["task", "run_key"]).doNothing())
        .executeTakeFirst();
      return numInsertedOrUpdatedRows === 1n;
    },

    async finish({ task, runKey, finishedAt, result }) {
      await db
        .updateTable("task_runs")
        .set({ finished_at: finishedAt, result })
        .where("task", "=", task)
        .where("run_key", "=", runKey)
        .execute();
    },

    async find(task, runKey) {
      const row = await db
        .selectFrom("task_runs")
        .select(["started_at", "finished_at", "result"])
        .where("task", "=", task)
        .where("run_key", "=", runKey)
        .executeTakeFirst();
      return row ? { startedAt: row.started_at, finishedAt: row.finished_at, result: row.result } : null;
    },
  };
}
