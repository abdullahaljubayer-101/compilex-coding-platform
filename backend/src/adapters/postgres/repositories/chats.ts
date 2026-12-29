import type { Kysely, Selectable } from "kysely";
import type { Chat, ChatRepository } from "../../../ports/chat-repository.ts";
import type { ChatTable, Tables } from "../schema.ts";

export function createChatRepository(db: Kysely<Tables>): ChatRepository {
  return {
    async agreedTo(userId) {
      const row = await db.selectFrom("ai_consents").select("notice_version").where("user_id", "=", userId).executeTakeFirst();
      return row?.notice_version ?? null;
    },

    async agree(userId, version, at) {
      const row = { notice_version: version, accepted_at: at };
      await db
        .insertInto("ai_consents")
        .values({ user_id: userId, ...row })
        .onConflict((conflict) => conflict.column("user_id").doUpdateSet(row))
        .execute();
    },

    async list(userId) {
      const rows = await db
        .selectFrom("ai_chats")
        .selectAll()
        .where("user_id", "=", userId)
        .orderBy("updated_at", "desc")
        .orderBy("id")
        .execute();
      return rows.map(toChat);
    },

    async find(userId, id) {
      const row = await db.selectFrom("ai_chats").selectAll().where("user_id", "=", userId).where("id", "=", id).executeTakeFirst();
      return row ? toChat(row) : null;
    },

    async create({ id, userId, title, problemSlug, createdAt, updatedAt }) {
      const row = { id, user_id: userId, title, problem_slug: problemSlug, created_at: createdAt, updated_at: updatedAt };
      await db.insertInto("ai_chats").values(row).execute();
    },

    async remove(userId, id) {
      const { numDeletedRows } = await db.deleteFrom("ai_chats").where("user_id", "=", userId).where("id", "=", id).executeTakeFirst();
      return numDeletedRows > 0n;
    },

    async messages(chatId) {
      const rows = await db.selectFrom("ai_messages").selectAll().where("chat_id", "=", chatId).orderBy("place").execute();
      return rows.map(({ id, role, task, text, company, is_cut, created_at }) => ({
        ...{ id, role, task, text, company },
        isCut: is_cut,
        createdAt: created_at,
      }));
    },

    async addMessages(chatId, messages, at) {
      // It also locks the chat, so two answers at the same moment get their places one after the other.
      const { numUpdatedRows } = await db.updateTable("ai_chats").set({ updated_at: at }).where("id", "=", chatId).executeTakeFirst();
      if (numUpdatedRows === 0n) throw new Error("This chat does not exist");
      const last = await db
        .selectFrom("ai_messages")
        .select((is) => is.fn.max("place").as("place"))
        .where("chat_id", "=", chatId)
        .executeTakeFirst();
      const next = (last?.place ?? 0) + 1;
      const rows = messages.map(({ id, role, task, text, company, isCut, createdAt }, index) => ({
        ...{ id, role, task, text, company },
        chat_id: chatId,
        place: next + index,
        is_cut: isCut,
        created_at: createdAt,
      }));
      await db.insertInto("ai_messages").values(rows).execute();
    },
  };
}

const toChat = ({ id, user_id, title, problem_slug, created_at, updated_at }: Selectable<ChatTable>): Chat => ({
  ...{ id, title },
  userId: user_id,
  problemSlug: problem_slug,
  createdAt: created_at,
  updatedAt: updated_at,
});
