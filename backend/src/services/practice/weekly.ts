import { createHash } from "node:crypto";
import { weeklyBonusXp } from "@compilex/shared";
import type { Repositories } from "../../ports/database.ts";
import type { WeeklyChallenge } from "../../ports/weekly-challenge-repository.ts";
import { daysLater, startOf, weekOf } from "../days.ts";
import type { Catalog } from "./catalog.ts";

export interface ChallengeOfWeek extends WeeklyChallenge {
  startsAt: Date;
  endsAt: Date;
}

export interface WeeklyChallenges {
  /** The one that is open at this moment. The first question of a week decides it for everyone. */
  at(time: Date): Promise<ChallengeOfWeek>;
}

/** A week runs from Monday 00:00 to Sunday 24:00 in Dhaka. */
export function createWeeklyChallenges(catalog: Catalog, { weeklyChallenges }: Pick<Repositories, "weeklyChallenges">): WeeklyChallenges {
  return {
    async at(time) {
      const weekStart = weekOf(time);
      const before = await weeklyChallenges.list(catalog.all.length);
      const challenge =
        before.find((known) => known.weekStart === weekStart) ??
        (await weeklyChallenges.save({ weekStart, problemSlug: pick(weekStart, before), bonusXp: weeklyBonusXp }));
      return { ...challenge, startsAt: startOf(weekStart), endsAt: startOf(daysLater(weekStart, 7)) };
    },
  };

  /** Each problem gets its turn before one comes back. The date decides which one, so it looks mixed. */
  function pick(weekStart: string, before: WeeklyChallenge[]): string {
    const used = new Set(before.slice(0, catalog.all.length - 1).map(({ problemSlug }) => problemSlug));
    const free = catalog.all.filter(({ slug }) => !used.has(slug));
    return free[createHash("sha256").update(weekStart).digest().readUInt32BE() % free.length]!.slug;
  }
}
