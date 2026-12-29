import { sql, type Kysely } from "kysely";
import type { UsageRepository } from "../../../ports/usage-repository.ts";
import type { Tables } from "../schema.ts";

/** Any number that no other app uses for the same purpose in this database. */
const lockNumber = 7_204_118_532;

export function createUsageRepository(db: Kysely<Tables>): UsageRepository {
  return {
    async lock() {
      // It belongs to the transaction and not to the connection, so it also works behind a transaction pooler.
      await sql`select pg_advisory_xact_lock(${sql.lit(lockNumber)})`.execute(db);
    },

    async add(buckets, day, { runs, cpuMs }) {
      if (buckets.length === 0) return;
      await db
        .insertInto("usage_counters")
        .values(buckets.map((bucket) => ({ bucket, day, runs, cpu_ms: cpuMs })))
        .onConflict((conflict) =>
          conflict.columns(["bucket", "day"]).doUpdateSet({
            runs: sql`usage_counters.runs + excluded.runs`,
            cpu_ms: sql`usage_counters.cpu_ms + excluded.cpu_ms`,
          }),
        )
        .execute();
    },

    async read(buckets, since) {
      if (buckets.length === 0) return [];
      const rows = await db
        .selectFrom("usage_counters")
        .selectAll()
        .where("bucket", "in", buckets)
        .where("day", ">=", since)
        .execute();
      return rows.map(({ bucket, day, runs, cpu_ms }) => ({ bucket, day, runs, cpuMs: Number(cpu_ms) }));
    },

    async removeBefore(day) {
      const { numDeletedRows } = await db.deleteFrom("usage_counters").where("day", "<", day).executeTakeFirst();
      return Number(numDeletedRows);
    },
  };
}
