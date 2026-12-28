import type { Kysely } from "kysely";
import type { RankingRepository } from "../../../ports/ranking-repository.ts";
import type { Scope } from "../../../ports/scope.ts";
import type { Tables } from "../schema.ts";

export function createRankingRepository(db: Kysely<Tables>): RankingRepository {
  /** The points of everybody who can be on the leaderboard. The one place that keeps all others out. */
  const pointsOfLearners = (scope: Scope, readerId: string | null) =>
    db
      .selectFrom("users")
      .leftJoin("xp_events", "xp_events.user_id", "users.id")
      .where("users.workspace_id", "in", [...scope.reads])
      .where("users.role", "=", "learner")
      .where("users.status", "=", "active")
      .where((is) => is.or([is("users.is_public", "=", true), ...(readerId ? [is("users.id", "=", readerId)] : [])]))
      .groupBy("users.id")
      .select((as) => ["users.id as user_id", as.fn.coalesce(as.fn.sum<string>("xp_events.amount"), as.val("0")).as("xp")]);

  return {
    async place(scope, readerId, userId) {
      const everyone = db
        .selectFrom(pointsOfLearners(scope, readerId).as("points"))
        .select(({ fn }) => [
          "user_id",
          "xp",
          fn.agg<string>("rank").over((over) => over.orderBy("xp", "desc")).as("rank"),
          fn.countAll<string>().filterWhere("xp", ">", "0").over().as("people"),
        ]);
      const own = await db.selectFrom(everyone.as("places")).selectAll().where("user_id", "=", userId).executeTakeFirst();
      if (!own) return null;
      const xp = Number(own.xp);
      return { xp, rank: xp > 0 ? Number(own.rank) : null, people: Number(own.people) };
    },
  };
}
