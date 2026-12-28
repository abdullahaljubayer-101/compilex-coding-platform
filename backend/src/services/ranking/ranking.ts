import type { Standing } from "@compilex/shared";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { dayOf } from "../days.ts";
import { streakOf } from "./streaks.ts";

/** Points, places and streaks. Everything is counted when somebody asks, and nothing of it is stored. */
export interface RankingService {
  /** Null for somebody who cannot get points, like an employer. */
  standing(scope: Scope, reader: User | null, person: User): Promise<Standing | null>;
}

export function createRankingService({ ranking, activity }: Pick<Repositories, "ranking" | "activity">, clock: Clock): RankingService {
  return {
    async standing(scope, reader, { id }) {
      const place = await ranking.place(scope, reader?.id ?? null, id);
      if (!place) return null;
      const days = await activity.days([id]);
      return { ...place, streak: streakOf(days.get(id) ?? [], dayOf(clock())) };
    },
  };
}
