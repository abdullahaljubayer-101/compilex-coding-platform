import type { Streak } from "@compilex/shared";
import { daysLater } from "../days.ts";

/**
 * Counts days in a row. `days` are dates in Dhaka, the oldest first and each one once.
 * Yesterday is enough to keep a streak, because today is not over yet.
 */
export function streakOf(days: readonly string[], today: string): Streak {
  const lengths = runs(days);
  const last = days.at(-1);
  const isTodayDone = last === today;
  const isAlive = isTodayDone || last === daysLater(today, -1);
  return { current: isAlive ? lengths.at(-1)! : 0, longest: Math.max(0, ...lengths), isTodayDone };
}

/** The length of the streak on each of these days. After a gap it starts at 1 again. */
export function runs(days: readonly string[]): number[] {
  const lengths: number[] = [];
  for (const [index, day] of days.entries()) {
    const goesOn = index > 0 && days[index - 1] === daysLater(day, -1);
    lengths.push(goesOn ? lengths[index - 1]! + 1 : 1);
  }
  return lengths;
}
