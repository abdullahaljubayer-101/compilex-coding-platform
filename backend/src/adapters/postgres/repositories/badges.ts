import type { Kysely } from "kysely";
import type { BadgeRepository } from "../../../ports/badge-repository.ts";
import type { Tables } from "../schema.ts";
import { sampleIds } from "./sample-ids.ts";

export function createBadgeRepository(db: Kysely<Tables>): BadgeRepository {
  return {
    async add(userId, { badge, earnedAt }) {
      await db
        .insertInto("user_badges")
        .values({ user_id: userId, badge, earned_at: earnedAt })
        .onConflict((conflict) => conflict.constraint("user_badges_pk").doNothing())
        .execute();
    },

    async list(userId) {
      const rows = await db
        .selectFrom("user_badges")
        .select(["badge", "earned_at"])
        .where("user_id", "=", userId)
        .orderBy("earned_at")
        .orderBy("badge")
        .execute();
      return rows.map(({ badge, earned_at }) => ({ badge, earnedAt: earned_at }));
    },

    async replaceSamples(badges) {
      await db.deleteFrom("user_badges").where("user_id", "in", sampleIds(db)).execute();
      if (badges.length === 0) return;
      const rows = badges.map(({ userId, badge, earnedAt }) => ({ user_id: userId, badge, earned_at: earnedAt }));
      await db.insertInto("user_badges").values(rows).execute();
    },
  };
}
