import type { ChatRepository } from "../../../ports/chat-repository.ts";
import { removeChats, requireUser, type RunStep } from "../store.ts";

export function createMemoryChatRepository(run: RunStep): ChatRepository {
  return {
    agreedTo: (userId) => run(({ aiConsents }) => aiConsents.get(userId)?.version ?? null),

    agree: (userId, version, at) =>
      run((store) => {
        requireUser(store, userId);
        store.aiConsents.set(userId, { userId, version, at });
      }),

    list: (ownerId) =>
      run(({ chats }) =>
        [...chats.values()]
          .filter(({ userId }) => userId === ownerId)
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || (a.id < b.id ? -1 : 1))
          .map((chat) => ({ ...chat })),
      ),

    find: (userId, id) =>
      run(({ chats }) => {
        const chat = chats.get(id);
        return chat?.userId === userId ? { ...chat } : null;
      }),

    create: (chat) =>
      run((store) => {
        requireUser(store, chat.userId);
        store.chats.set(chat.id, { ...chat });
      }),

    remove: (ownerId, id) => run((store) => removeChats(store, (chat) => chat.userId === ownerId && chat.id === id) > 0),

    messages: (id) =>
      run(({ chatMessages }) =>
        [...chatMessages.values()].filter(({ chatId }) => chatId === id).map(({ chatId, ...message }) => message),
      ),

    addMessages: (chatId, messages, at) =>
      run(({ chats, chatMessages }) => {
        const chat = chats.get(chatId);
        if (!chat) throw new Error("This chat does not exist");
        chat.updatedAt = at;
        // A map keeps the order in which the messages came.
        for (const message of messages) chatMessages.set(message.id, { ...message, chatId });
      }),
  };
}
