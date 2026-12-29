import type { Kysely } from "kysely";
import type { ContentEditRepository } from "../../../ports/content-edit-repository.ts";
import type { Tables } from "../schema.ts";

export function createContentEditRepository(db: Kysely<Tables>): ContentEditRepository {
  return {
    async list(workspaceIds) {
      const rows = await db
        .selectFrom("content_edits")
        .selectAll()
        .where("workspace_id", "in", [...workspaceIds])
        .orderBy("workspace_id")
        .orderBy("type")
        .orderBy("slug")
        .execute();
      return rows.map((row) => ({
        ...{ workspaceId: row.workspace_id, type: row.type, slug: row.slug, texts: row.texts },
        ...{ isHidden: row.is_hidden, editedBy: row.edited_by, updatedAt: row.updated_at },
      }));
    },

    async save({ workspaceId, type, slug, texts, isHidden, editedBy, updatedAt }, seen) {
      const values = { texts: JSON.stringify(texts), is_hidden: isHidden, edited_by: editedBy, updated_at: updatedAt };
      if (seen === null) {
        const { numInsertedOrUpdatedRows } = await db
          .insertInto("content_edits")
          .values({ workspace_id: workspaceId, type, slug, ...values })
          .onConflict((conflict) => conflict.columns(["workspace_id", "type", "slug"]).doNothing())
          .executeTakeFirst();
        return Number(numInsertedOrUpdatedRows) === 1;
      }
      const { numUpdatedRows } = await db
        .updateTable("content_edits")
        .set(values)
        .where("workspace_id", "=", workspaceId)
        .where("type", "=", type)
        .where("slug", "=", slug)
        .where("updated_at", "=", seen)
        .executeTakeFirst();
      return Number(numUpdatedRows) === 1;
    },

    async remove({ workspaceId, type, slug }, seen) {
      const { numDeletedRows } = await db
        .deleteFrom("content_edits")
        .where("workspace_id", "=", workspaceId)
        .where("type", "=", type)
        .where("slug", "=", slug)
        .where("updated_at", "=", seen)
        .executeTakeFirst();
      return Number(numDeletedRows) === 1;
    },
  };
}
