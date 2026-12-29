import type { Kysely } from "kysely";
import type { BookmarkRepository } from "../../../ports/bookmark-repository.ts";
import type { Tables } from "../schema.ts";

export function createBookmarkRepository(db: Kysely<Tables>): BookmarkRepository {
  return {
    async list(userId, type) {
      const rows = await db
        .selectFrom("bookmarks")
        .select("target_id")
        .where("user_id", "=", userId)
        .where("target_type", "=", type)
        .orderBy("created_at", "desc")
        .orderBy("target_id")
        .execute();
      return rows.map(({ target_id }) => target_id);
    },

    async add(userId, type, id, createdAt) {
      await db
        .insertInto("bookmarks")
        .values({ user_id: userId, target_type: type, target_id: id, created_at: createdAt })
        .onConflict((conflict) => conflict.constraint("bookmarks_pk").doNothing())
        .execute();
    },

    async remove(userId, type, id) {
      await db
        .deleteFrom("bookmarks")
        .where("user_id", "=", userId)
        .where("target_type", "=", type)
        .where("target_id", "=", id)
        .execute();
    },
  };
}
