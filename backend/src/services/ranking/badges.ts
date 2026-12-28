import { categories, languages, type Badge, type Category } from "@compilex/shared";
import type { EarnedBadge } from "../../ports/badge-repository.ts";
import type { AcceptedAnswer } from "../../ports/submission-repository.ts";
import type { XpEvent } from "../../ports/xp-repository.ts";
import { startOf } from "../days.ts";
import { runs } from "./streaks.ts";

/** Everything that badges are given for, the oldest first. */
export interface History {
  answers: (Pick<AcceptedAnswer, "language" | "createdAt"> & { category: Category | undefined })[];
  xp: Pick<XpEvent, "reason" | "amount" | "createdAt">[];
  /** Dates in Dhaka. */
  days: string[];
  finishedCourses: { finishedAt: Date }[];
}

/** One rule for each badge: the moment when it was earned, or nothing. */
const rules: Record<Badge, (history: History) => Date | undefined> = {
  first_solve: ({ answers }) => answers[0]?.createdAt,
  streak_7: ({ days }) => whenStreak(days, 7),
  streak_30: ({ days }) => whenStreak(days, 30),
  five_languages: ({ answers }) => whenComplete(answers, languages, ({ language }) => language),
  all_categories: ({ answers }) => whenComplete(answers, categories, ({ category }) => category),
  weekly_winner: ({ xp }) => xp.find(({ reason }) => reason === "weekly_bonus")?.createdAt,
  xp_1000: ({ xp }) => whenPoints(xp, 1000),
  course_finisher: ({ finishedCourses }) => finishedCourses[0]?.finishedAt,
};

export function earnedBadges(history: History): EarnedBadge[] {
  return Object.entries(rules).flatMap(([badge, rule]) => {
    const earnedAt = rule(history);
    return earnedAt ? { badge: badge as Badge, earnedAt } : [];
  });
}

/** A day has no time, so its start stands for it. */
function whenStreak(days: string[], length: number): Date | undefined {
  const day = days[runs(days).indexOf(length)];
  return day === undefined ? undefined : startOf(day);
}

function whenComplete<T extends { createdAt: Date }>(events: T[], needed: readonly string[], kindOf: (event: T) => string | undefined) {
  const missing = new Set(needed);
  return events.find((event) => missing.delete(kindOf(event) ?? "") && missing.size === 0)?.createdAt;
}

function whenPoints(events: History["xp"], wanted: number): Date | undefined {
  let total = 0;
  return events.find(({ amount }) => (total += amount) >= wanted)?.createdAt;
}
