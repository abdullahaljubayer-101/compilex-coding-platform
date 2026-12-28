import { levelOf, type Board, type BoardName, type Standing } from "@compilex/shared";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { BoardEntry } from "../../ports/ranking-repository.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { dayOf, daysLater, monthAfter, monthOf, startOf, weekOf } from "../days.ts";
import { streakOf } from "./streaks.ts";

/** Points, places and streaks. Everything is counted when somebody asks, and nothing of it is stored. */
export interface RankingService {
  /** Null for somebody who cannot get points, like an employer. */
  standing(scope: Scope, reader: User | null, person: User): Promise<Standing | null>;
  /** `friends` needs a reader. */
  board(scope: Scope, reader: User | null, name: BoardName, page: number): Promise<Board>;
}

const pageSize = 20;

export function createRankingService(
  { ranking, activity, follows }: Pick<Repositories, "ranking" | "activity" | "follows">,
  clock: Clock,
): RankingService {
  /** The part of time that a board looks at, by the calendar of Dhaka. */
  function periodOf(name: BoardName): { from: Date | null; until: Date | null } {
    const now = clock();
    if (name === "month") return { from: startOf(monthOf(now)), until: startOf(monthAfter(now)) };
    if (name === "improvers") return { from: startOf(weekOf(now)), until: startOf(daysLater(weekOf(now), 7)) };
    return { from: null, until: null };
  }

  return {
    async standing(scope, reader, { id }) {
      const place = await ranking.place(scope, reader?.id ?? null, id);
      if (!place) return null;
      const days = await activity.days([id]);
      return { ...place, streak: streakOf(days.get(id) ?? [], dayOf(clock())) };
    },

    async board(scope, reader, name, page) {
      const readerId = reader?.id ?? null;
      const { from, until } = periodOf(name);
      const followed = readerId ? await follows.followedBy(scope, readerId) : [];
      const among = name === "friends" && readerId ? [...followed, readerId] : null;
      const { entries, own, total } = await ranking.board(scope, {
        ...{ readerId, from, among },
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      const today = dayOf(clock());
      const days = await activity.days([...entries, ...(own ? [own] : [])].map(({ userId }) => userId));

      const toRow = ({ userId, username, displayName, isSample, xp, solved, rank, totalXp, totalRank, rankBefore }: BoardEntry) => ({
        ...{ username, displayName, isSample, xp, solved, rank },
        isYou: userId === readerId,
        isFollowed: followed.includes(userId),
        level: levelOf(totalXp),
        streak: streakOf(days.get(userId) ?? [], today).current,
        climbed: name === "improvers" && rankBefore !== null && totalRank !== null ? rankBefore - totalRank : null,
      });
      return {
        rows: entries.map(toRow),
        you: own && toRow(own),
        ...{ total, pageSize },
        startsAt: from?.toISOString() ?? null,
        endsAt: until?.toISOString() ?? null,
      };
    },
  };
}
