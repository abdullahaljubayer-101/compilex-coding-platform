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

export const badges = [
  "first_solve",
  "streak_7",
  "streak_30",
  "five_languages",
  "all_categories",
  "weekly_winner",
  "xp_1000",
  "course_finisher",
] as const;
export const badgeSchema = z.enum(badges);
export type Badge = z.infer<typeof badgeSchema>;

export const badgeInfo: Record<Badge, { name: string; rule: string }> = {
  first_solve: { name: "First Solve", rule: "Solve your first problem." },
  streak_7: { name: "7 Day Streak", rule: "Hand in a right answer on 7 days in a row." },
  streak_30: { name: "30 Day Streak", rule: "Hand in a right answer on 30 days in a row." },
  five_languages: { name: "Five Languages", rule: "Solve problems in JavaScript, Python, Java, C and C++." },
  all_categories: { name: "All Categories", rule: "Solve a problem in each of the five categories." },
  weekly_winner: { name: "Weekly Winner", rule: "Solve the challenge of a week in that week." },
  xp_1000: { name: "1,000 XP", rule: "Collect 1,000 XP." },
  course_finisher: { name: "Course Finisher", rule: "Finish a course." },
};

/** Badges that nobody can earn yet, because their part of the site is not open. */
export const badgesForLater: readonly Badge[] = ["course_finisher"];

/** `improvers` is about the points of this week. */
export const boardNames = ["all", "month", "friends", "improvers"] as const;
export type BoardName = (typeof boardNames)[number];

export const boardPageSchema = z.object({ page: z.coerce.number().int().min(1).max(10_000).default(1) });
/** Friends have an address of their own, because it is only for people who can follow somebody. */
export const boardQuerySchema = boardPageSchema.extend({ board: z.enum(["all", "month", "improvers"]).default("all") });

const boardRowSchema = z.object({
  /** Null for a friend without points. */
  rank: z.number().nullable(),
  username: z.string(),
  displayName: z.string(),
  isSample: z.boolean(),
  isYou: z.boolean(),
  isFollowed: z.boolean(),
  /** In the time that the board looks at. */
  xp: z.number(),
  solved: z.number(),
  /** Today, with all points. */
  level: z.number(),
  streak: z.number(),
  /** Only for `improvers`: places won on the board of all time since Monday. Null for somebody who is new on it. */
  climbed: z.number().nullable(),
});
export type BoardRow = z.infer<typeof boardRowSchema>;

export const boardSchema = z.object({
  rows: z.array(boardRowSchema),
  /** The reader, also when it is on another page. Null for somebody who is not on this board. */
  you: boardRowSchema.nullable(),
  total: z.number(),
  pageSize: z.number(),
  /** Null when all points count. */
  startsAt: z.iso.datetime().nullable(),
  endsAt: z.iso.datetime().nullable(),
});
export type Board = z.infer<typeof boardSchema>;
