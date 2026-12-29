import type { ActivityRepository } from "../../../ports/activity-repository.ts";
import { isSample, keyOf, removeWhere, requireUser, type RunStep } from "../store.ts";

export function createMemoryActivityRepository(run: RunStep): ActivityRepository {
  return {
    add: (userId, day) =>
      run((store) => {
        requireUser(store, userId);
        store.activityDays.set(keyOf(userId, day), { userId, day });
      }),

    days: (userIds) =>
      run(({ activityDays }) => {
        const wanted = [...activityDays.values()].filter(({ userId }) => userIds.includes(userId));
        const byUser = Map.groupBy(wanted, ({ userId }) => userId);
        return new Map([...byUser].map(([userId, rows]) => [userId, rows.map(({ day }) => day).sort()]));
      }),

    replaceSamples: (days) =>
      run((store) => {
        removeWhere(store.activityDays, ({ userId }) => isSample(store, userId));
        for (const { userId, day } of days) store.activityDays.set(keyOf(userId, day), { userId, day });
      }),
  };
}
