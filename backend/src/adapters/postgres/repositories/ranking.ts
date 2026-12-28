import { sql, type Kysely } from "kysely";
import type { BoardEntry, RankingRepository } from "../../../ports/ranking-repository.ts";
import type { Scope } from "../../../ports/scope.ts";
import type { Tables } from "../schema.ts";

export function createRankingRepository(db: Kysely<Tables>): RankingRepository {
  /** The points of everybody who can be on the leaderboard. The one place that keeps all others out. */
  function pointsOfLearners(scope: Scope, readerId: string | null, from: Date | null, among: string[] | null) {
    let learners = db
      .selectFrom("users")
      .leftJoin("xp_events", "xp_events.user_id", "users.id")
      .where("users.workspace_id", "in", [...scope.reads])
      .where("users.role", "=", "learner")
      .where("users.status", "=", "active")
      .where((is) => is.or([is("users.is_public", "=", true), ...(readerId ? [is("users.id", "=", readerId)] : [])]));
    if (among) learners = learners.where("users.id", "in", among);
    const counts = from ? sql<boolean>`xp_events.created_at >= ${from}` : sql<boolean>`true`;
    return learners.groupBy("users.id").select([
      ...(["users.id", "users.username", "users.display_name", "users.is_sample"] as const),
      sql<number>`coalesce(sum(xp_events.amount), 0)::int`.as("total_xp"),
      sql<number>`coalesce(sum(xp_events.amount) filter (where ${counts}), 0)::int`.as("xp"),
      sql<number>`(count(*) filter (where ${counts} and xp_events.reason = 'problem_solved'))::int`.as("solved"),
      sql<Date | null>`max(xp_events.created_at) filter (where ${counts})`.as("reached_at"),
    ]);
  }

  /** Adds the places. The database compares everybody, so only the wanted rows travel to us. */
  const ranked = (...parts: Parameters<typeof pointsOfLearners>) =>
    db.selectFrom(pointsOfLearners(...parts).as("points")).selectAll().select([
      sql<number>`(rank() over (order by xp desc))::int`.as("rank"),
      sql<number>`(rank() over (order by total_xp desc))::int`.as("total_rank"),
      sql<number>`(rank() over (order by total_xp - xp desc))::int`.as("rank_before"),
      sql<number>`(row_number() over (order by xp desc, reached_at, id))::int`.as("position"),
      sql<number>`(count(*) filter (where xp > 0) over ())::int`.as("people"),
      sql<number>`(count(*) over ())::int`.as("everybody"),
    ]);

  return {
    async place(scope, readerId, userId) {
      const everyone = ranked(scope, readerId, null, null);
      const own = await db.selectFrom(everyone.as("places")).selectAll().where("id", "=", userId).executeTakeFirst();
      return own ? { xp: own.xp, rank: own.xp > 0 ? own.rank : null, people: own.people } : null;
    },

    async board(scope, { readerId, from, among, limit, offset }) {
      if (among?.length === 0) return { entries: [], own: null, total: 0 };
      let listed = db.selectFrom(ranked(scope, readerId, from, among).as("places")).selectAll();
      if (!among) listed = listed.where("xp", ">", 0);
      const rows = await listed
        .where((is) =>
          is.or([
            is.and([is("position", ">", offset), is("position", "<=", offset + limit)]),
            ...(readerId ? [is("id", "=", readerId)] : []),
          ]),
        )
        .orderBy("position")
        .execute();
      const toEntry = (row: (typeof rows)[number]): BoardEntry => ({
        userId: row.id,
        username: row.username,
        displayName: row.display_name,
        isSample: row.is_sample,
        xp: row.xp,
        solved: row.solved,
        rank: row.xp > 0 ? row.rank : null,
        totalXp: row.total_xp,
        totalRank: row.total_xp > 0 ? row.total_rank : null,
        rankBefore: row.total_xp > row.xp ? row.rank_before : null,
      });
      const own = rows.find(({ id }) => id === readerId);
      return {
        entries: rows.filter(({ position }) => position > offset && position <= offset + limit).map(toEntry),
        own: own ? toEntry(own) : null,
        // Zero on a page after the last one, where nobody is left to tell it.
        total: (among ? rows[0]?.everybody : rows[0]?.people) ?? 0,
      };
    },
  };
}
