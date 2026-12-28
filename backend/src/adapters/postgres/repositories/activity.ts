import type { Kysely } from "kysely";
import type { ActivityRepository } from "../../../ports/activity-repository.ts";
import type { Tables } from "../schema.ts";

export function createActivityRepository(db: Kysely<Tables>): ActivityRepository {
  return {
    async add(userId, day) {
      await db
        .insertInto("activity_days")
        .values({ user_id: userId, day })
        .onConflict((conflict) => conflict.constraint("activity_days_pk").doNothing())
        .execute();
    },

    async days(userIds) {
      if (userIds.length === 0) return new Map();
      const rows = await db.selectFrom("activity_days").selectAll().where("user_id", "in", userIds).orderBy("day").execute();
      const byUser = Map.groupBy(rows, ({ user_id }) => user_id);
      return new Map([...byUser].map(([userId, own]) => [userId, own.map(({ day }) => day)]));
    },
  };
}
