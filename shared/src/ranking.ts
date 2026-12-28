import { z } from "zod";

/** Level 1 starts at 0 XP, level 2 at 100, level 3 at 300 and level 5 at 1,000. Each one is a bit longer than the last. */
export const levelStartsAt = (level: number) => 50 * level * (level - 1);

export function levelOf(xp: number): number {
  let level = 1;
  while (levelStartsAt(level + 1) <= xp) level++;
  return level;
}

export const streakSchema = z.object({
  /** Days in a row, up to today or up to yesterday. */
  current: z.number(),
  longest: z.number(),
  /** While it is false, the streak is not lost. There is time until midnight in Dhaka. */
  isTodayDone: z.boolean(),
});
export type Streak = z.infer<typeof streakSchema>;

/** Where a learner stands, among everybody whom the reader can see. */
export const standingSchema = z.object({
  xp: z.number(),
  /** People with the same points share a place. Null without any points. */
  rank: z.number().nullable(),
  /** How many people have a place. */
  people: z.number(),
  streak: streakSchema,
});
export type Standing = z.infer<typeof standingSchema>;
