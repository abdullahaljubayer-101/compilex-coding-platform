import type { Streak } from "@compilex/shared";

const days = (count: number) => (count === 1 ? "1 day" : `${count} days`);

/** For everybody else. */
export const describeLongest = ({ longest }: Streak) => (longest === 0 ? "No streak yet." : `Longest streak: ${days(longest)}.`);

/** For the person who owns the streak. */
export function describeStreak({ current, longest, isTodayDone }: Streak): string {
  if (current === 0) {
    const start = "A solved problem or a new quiz today starts a streak.";
    return longest > 0 ? `${start} Your longest one was ${days(longest)}.` : start;
  }
  if (isTodayDone) return `You have practiced today, so your streak of ${days(current)} is safe.`;
  return `Your streak of ${days(current)} is alive. A solved problem or a new quiz before midnight in Dhaka keeps it.`;
}
