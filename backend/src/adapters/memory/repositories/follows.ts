import type { FollowRepository } from "../../../ports/follow-repository.ts";
import type { Scope } from "../../../ports/scope.ts";
import { isSample, keyOf, removeWhere, requireUser, type RunStep, type Store } from "../store.ts";

export function createMemoryFollowRepository(run: RunStep): FollowRepository {
  return {
    add: (followerId, followedId, createdAt) =>
      run((store) => {
        requireUser(store, followerId);
        requireUser(store, followedId);
        const key = keyOf(followerId, followedId);
        if (!store.follows.has(key)) store.follows.set(key, { followerId, followedId, createdAt });
      }),

    remove: (followerId, followedId) => run(({ follows }) => void follows.delete(keyOf(followerId, followedId))),

    followedBy: (scope, readerId) =>
      run((store) =>
        [...store.follows.values()]
          .filter(({ followerId, followedId }) => followerId === readerId && canBeSeen(store, scope, readerId, followedId))
          .filter(({ followedId }) => store.users.get(followedId)?.role === "learner")
          .map(({ followedId }) => followedId),
      ),

    replaceSamples: (all) =>
      run((store) => {
        removeWhere(store.follows, ({ followerId }) => isSample(store, followerId));
        for (const follow of all) store.follows.set(keyOf(follow.followerId, follow.followedId), follow);
      }),

    count: (scope, readerId, userId) =>
      run((store) => {
        const follows = [...store.follows.values()];
        const countSeen = (ids: string[]) => ids.filter((id) => canBeSeen(store, scope, readerId, id)).length;
        return {
          followers: countSeen(follows.filter(({ followedId }) => followedId === userId).map(({ followerId }) => followerId)),
          following: countSeen(follows.filter(({ followerId }) => followerId === userId).map(({ followedId }) => followedId)),
        };
      }),
  };
}

function canBeSeen(store: Store, scope: Scope, readerId: string | null, id: string): boolean {
  const user = store.users.get(id);
  if (!user || !scope.reads.includes(user.workspaceId)) return false;
  return id === readerId || (user.isPublic && user.status === "active");
}
