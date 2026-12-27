import type { TaskRunRepository } from "../../../ports/task-run-repository.ts";
import { keyOf, type RunStep } from "../store.ts";

export function createMemoryTaskRunRepository(run: RunStep): TaskRunRepository {
  return {
    start: ({ task, runKey, startedAt }) =>
      run(({ taskRuns }) => {
        const key = keyOf(task, runKey);
        if (taskRuns.has(key)) return false;
        taskRuns.set(key, { startedAt, finishedAt: null, result: null });
        return true;
      }),

    finish: ({ task, runKey, finishedAt, result }) =>
      run(({ taskRuns }) => {
        const taskRun = taskRuns.get(keyOf(task, runKey));
        if (taskRun) Object.assign(taskRun, { finishedAt, result });
      }),

    find: (task, runKey) =>
      run(({ taskRuns }) => {
        const taskRun = taskRuns.get(keyOf(task, runKey));
        return taskRun ? { ...taskRun } : null;
      }),
  };
}
