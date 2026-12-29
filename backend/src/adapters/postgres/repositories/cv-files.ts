import type { Kysely, Selectable } from "kysely";
import type { CvFile, CvFileRepository } from "../../../ports/cv-file-repository.ts";
import { workspaceToWrite } from "../../../ports/scope.ts";
import type { FileTable, Tables } from "../schema.ts";

export function createCvFileRepository(db: Kysely<Tables>): CvFileRepository {
  return {
    async create(scope, { id, ownerId, storageKey, name, size, sha256, createdAt }) {
      await db
        .insertInto("files")
        .values({
          ...{ id, workspace_id: workspaceToWrite(scope), owner_id: ownerId, storage_key: storageKey },
          ...{ original_name: name, size, sha256, created_at: createdAt },
        })
        .execute();
    },

    async list(ownerId) {
      const rows = await db
        .selectFrom("files")
        .selectAll()
        .where("owner_id", "=", ownerId)
        .orderBy("created_at", "desc")
        .orderBy("id")
        .execute();
      return rows.flatMap(toFile);
    },

    async find(id) {
      const row = await db.selectFrom("files").selectAll().where("id", "=", id).executeTakeFirst();
      return (row && toFile(row)[0]) ?? null;
    },

    async totalSize() {
      const { size } = await db
        .selectFrom("files")
        .select(({ fn }) => fn.sum<string | null>("size").as("size"))
        .executeTakeFirstOrThrow();
      return Number(size ?? 0);
    },

    async letGo(ownerId, id) {
      const { numUpdatedRows } = await db
        .updateTable("files")
        .set({ owner_id: null })
        .where("id", "=", id)
        .where("owner_id", "=", ownerId)
        .executeTakeFirst();
      if (numUpdatedRows !== 1n) return false;
      await db.updateTable("applications").set({ cv_file_id: null }).where("cv_file_id", "=", id).execute();
      return true;
    },

    async listLetGo(limit) {
      const rows = await db
        .selectFrom("files")
        .select(["id", "storage_key"])
        .where("owner_id", "is", null)
        .orderBy("created_at")
        .limit(limit)
        .execute();
      return rows.map(({ id, storage_key }) => ({ id, storageKey: storage_key }));
    },

    async forget(ids) {
      if (ids.length > 0) await db.deleteFrom("files").where("id", "in", ids).where("owner_id", "is", null).execute();
    },
  };
}

/** Nothing for a file that belongs to nobody any more. */
const toFile = (row: Selectable<FileTable>): CvFile[] =>
  row.owner_id === null
    ? []
    : [
        {
          ...{ id: row.id, ownerId: row.owner_id, storageKey: row.storage_key, name: row.original_name },
          ...{ size: row.size, sha256: row.sha256, createdAt: row.created_at },
        },
      ];
