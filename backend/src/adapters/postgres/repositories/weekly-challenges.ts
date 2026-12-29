import type { Kysely, Selectable } from "kysely";
import type { WeeklyChallenge, WeeklyChallengeRepository } from "../../../ports/weekly-challenge-repository.ts";
import type { Tables } from "../schema.ts";

export function createWeeklyChallengeRepository(db: Kysely<Tables>): WeeklyChallengeRepository {
  return {
    async list(limit) {
      const rows = await db.selectFrom("weekly_challenges").selectAll().orderBy("week_start", "desc").limit(limit).execute();
      return rows.map(toChallenge);
    },

    async save({ weekStart, problemSlug, bonusXp }) {
      await db
        .insertInto("weekly_challenges")
        .values({ week_start: weekStart, problem_slug: problemSlug, bonus_xp: bonusXp })
        .onConflict((conflict) => conflict.column("week_start").doNothing())
        .execute();
      const row = await db
        .selectFrom("weekly_challenges")
        .selectAll()
        .where("week_start", "=", weekStart)
        .executeTakeFirstOrThrow();
      return toChallenge(row);
    },
  };
}

const toChallenge = (row: Selectable<Tables["weekly_challenges"]>): WeeklyChallenge => ({
  weekStart: row.week_start,
  problemSlug: row.problem_slug,
  bonusXp: row.bonus_xp,
});
