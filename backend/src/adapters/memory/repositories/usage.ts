import type { UsageRepository } from "../../../ports/usage-repository.ts";
import { keyOf, removeWhere, type RunStep } from "../store.ts";

export function createMemoryUsageRepository(run: RunStep): UsageRepository {
  return {
    // Transactions in memory already run one after the other.
    lock: () => Promise.resolve(),

    add: (buckets, day, { runs, cpuMs }) =>
      run(({ usage }) => {
        for (const bucket of buckets) {
          const known = usage.get(keyOf(bucket, day)) ?? { bucket, day, runs: 0, cpuMs: 0 };
          usage.set(keyOf(bucket, day), { ...known, runs: known.runs + runs, cpuMs: known.cpuMs + cpuMs });
        }
      }),

    read: (buckets, since) =>
      run(({ usage }) =>
        [...usage.values()].filter(({ bucket, day }) => buckets.includes(bucket) && day >= since).map((entry) => ({ ...entry })),
      ),

    removeBefore: (before) => run(({ usage }) => removeWhere(usage, ({ day }) => day < before)),
  };
}
