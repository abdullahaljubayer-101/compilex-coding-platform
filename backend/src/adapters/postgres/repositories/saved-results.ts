import type { Kysely } from "kysely";
import type { SavedResultRepository } from "../../../ports/saved-result-repository.ts";
import type { Tables } from "../schema.ts";

export function createSavedResultRepository(db: Kysely<Tables>): SavedResultRepository {
  return {
    async find(key) {
      const row = await db.selectFrom("saved_results").select("result").where("key", "=", key).executeTakeFirst();
      return row?.result ?? null;
    },

    async save(key, result, createdAt) {
      await db
        .insertInto("saved_results")
        .values({ key, result, created_at: createdAt })
        .onConflict((conflict) => conflict.column("key").doNothing())
        .execute();
    },

    async removeBefore(time) {
      const { numDeletedRows } = await db.deleteFrom("saved_results").where("created_at", "<", time).executeTakeFirst();
      return Number(numDeletedRows);
    },
  };
}
