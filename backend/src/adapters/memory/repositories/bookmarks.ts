import type { BookmarkRepository } from "../../../ports/bookmark-repository.ts";
import { keyOf, requireUser, type RunStep } from "../store.ts";

export function createMemoryBookmarkRepository(run: RunStep): BookmarkRepository {
  return {
    list: (ownerId, wantedType) =>
      run(({ bookmarks }) =>
        [...bookmarks.values()]
          .filter(({ userId, type }) => userId === ownerId && type === wantedType)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1))
          .map(({ id }) => id),
      ),

    add: (userId, type, id, createdAt) =>
      run((store) => {
        requireUser(store, userId);
        const key = keyOf(userId, type, id);
        if (!store.bookmarks.has(key)) store.bookmarks.set(key, { userId, type, id, createdAt });
      }),

    remove: (userId, type, id) =>
      run(({ bookmarks }) => {
        bookmarks.delete(keyOf(userId, type, id));
      }),
  };
}
