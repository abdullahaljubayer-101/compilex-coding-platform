import { sql, type Kysely } from "kysely";
import type { DraftRepository } from "../../../ports/draft-repository.ts";
import type { Tables } from "../schema.ts";

export function createDraftRepository(db: Kysely<Tables>): DraftRepository {
  return {
    async list(userId, problemSlug) {
      const rows = await db
        .selectFrom("drafts")
        .select(["language", "code", "updated_at"])
        .where("user_id", "=", userId)
        .where("problem_slug", "=", problemSlug)
        .orderBy("updated_at", "desc")
        .execute();
      return rows.map(({ updated_at, ...row }) => ({ ...row, updatedAt: updated_at }));
    },

    async sizeOfOthers(userId, problemSlug, language) {
      const { size } = await db
        .selectFrom("drafts")
        .select(sql<string>`coalesce(sum(octet_length(code)), 0)`.as("size"))
        .where("user_id", "=", userId)
        .where((is) => is.or([is("problem_slug", "!=", problemSlug), is("language", "!=", language)]))
        .executeTakeFirstOrThrow();
      return Number(size);
    },

    async save(userId, problemSlug, { language, code, updatedAt }) {
      const changes = { code, updated_at: updatedAt };
      await db
        .insertInto("drafts")
        .values({ user_id: userId, problem_slug: problemSlug, language, ...changes })
        .onConflict((conflict) => conflict.constraint("drafts_pk").doUpdateSet(changes))
        .execute();
    },

    async remove(userId, problemSlug, language) {
      await db
        .deleteFrom("drafts")
        .where("user_id", "=", userId)
        .where("problem_slug", "=", problemSlug)
        .where("language", "=", language)
        .execute();
    },
  };
}
