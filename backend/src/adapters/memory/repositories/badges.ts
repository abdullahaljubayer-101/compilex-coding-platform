import type { BadgeRepository } from "../../../ports/badge-repository.ts";
import { isSample, keyOf, removeWhere, requireUser, type RunStep } from "../store.ts";

export function createMemoryBadgeRepository(run: RunStep): BadgeRepository {
  return {
    add: (userId, { badge, earnedAt }) =>
      run((store) => {
        requireUser(store, userId);
        const key = keyOf(userId, badge);
        if (!store.badges.has(key)) store.badges.set(key, { userId, badge, earnedAt });
      }),

    list: (ownerId) =>
      run(({ badges }) =>
        [...badges.values()]
          .filter(({ userId }) => userId === ownerId)
          .sort((a, b) => a.earnedAt.getTime() - b.earnedAt.getTime() || (a.badge < b.badge ? -1 : 1))
          .map(({ badge, earnedAt }) => ({ badge, earnedAt })),
      ),

    replaceSamples: (earned) =>
      run((store) => {
        removeWhere(store.badges, ({ userId }) => isSample(store, userId));
        for (const entry of earned) store.badges.set(keyOf(entry.userId, entry.badge), entry);
      }),
  };
}
