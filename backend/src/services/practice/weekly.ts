import { createHash } from "node:crypto";
import { weeklyBonusXp } from "@compilex/shared";
import type { Repositories } from "../../ports/database.ts";
import { everyonesContent } from "../../ports/content-edit-repository.ts";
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
export function createWeeklyChallenges(catalog: Catalog, { weeklyChallenges, contentEdits }: Pick<Repositories, "weeklyChallenges" | "contentEdits">): WeeklyChallenges {
  return {
    async at(time) {
      const weekStart = weekOf(time);
      const before = await weeklyChallenges.list(catalog.all.length);
      const challenge = before.find((known) => known.weekStart === weekStart) ?? (await start(weekStart, before));
      return { ...challenge, startsAt: startOf(weekStart), endsAt: startOf(daysLater(weekStart, 7)) };
    },
  };

  async function start(weekStart: string, before: WeeklyChallenge[]): Promise<WeeklyChallenge> {
    const hidden = (await contentEdits.list([everyonesContent])).filter(({ type, isHidden }) => type === "problem" && isHidden);
    const shown = catalog.all.map(({ slug }) => slug).filter((slug) => !hidden.some((edit) => edit.slug === slug));
    const problemSlug = pick(weekStart, before, shown.length > 0 ? shown : catalog.all.map(({ slug }) => slug));
    return weeklyChallenges.save({ weekStart, problemSlug, bonusXp: weeklyBonusXp });
  }

  /** Each problem gets its turn before one comes back. The date decides which one, so it looks mixed. */
  function pick(weekStart: string, before: WeeklyChallenge[], shown: string[]): string {
    // Of those that are shown, the one whose turn was longest ago is always free.
    const turns = [...new Set(before.map(({ problemSlug }) => problemSlug))].filter((slug) => shown.includes(slug));
    const used = new Set(turns.slice(0, shown.length - 1));
    const free = shown.filter((slug) => !used.has(slug));
    return free[createHash("sha256").update(weekStart).digest().readUInt32BE() % free.length]!;
  }
}
