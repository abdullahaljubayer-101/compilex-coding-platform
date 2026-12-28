import type { Badge } from "@compilex/shared";

export interface EarnedBadge {
  badge: Badge;
  earnedAt: Date;
}

export interface BadgeRepository {
  /** Gives a badge once. The first date stays. */
  add(userId: string, badge: EarnedBadge): Promise<void>;
  /** The oldest first. */
  list(userId: string): Promise<EarnedBadge[]>;

  /** Puts these in the place of all badges that sample people had before. */
  replaceSamples(badges: (EarnedBadge & { userId: string })[]): Promise<void>;
}
