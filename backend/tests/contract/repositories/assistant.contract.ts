import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Chat, ChatMessage } from "../../../src/ports/chat-repository.ts";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import type { NewUser } from "../../../src/ports/user-repository.ts";
import { aUser, demoScope, realScope } from "../../helpers/people.ts";

const at = (minute: number) => new Date(Date.UTC(2027, 0, 10, 12, minute));

export function describeAssistant(database: () => Database) {
  describe("the assistant", () => {
    let repositories: Repositories;
    let nadia: NewUser;
    let omar: NewUser;
    beforeEach(async () => {
      repositories = database().repositories;
      [nadia, omar] = [aUser({ username: "nadia" }), aUser({ username: "omar" })];
      await repositories.users.create(realScope, nadia);
      await repositories.users.create(realScope, omar);
    });

    const aChat = (user: NewUser, minute: number, changes: Partial<Chat> = {}): Chat => ({
      ...{ id: randomUUID(), userId: user.id, title: "Loops", problemSlug: null },
      ...{ createdAt: at(minute), updatedAt: at(minute), ...changes },
    });
    const aMessage = (text: string, changes: Partial<ChatMessage> = {}): ChatMessage => ({
      ...{ id: randomUUID(), role: "user", task: "chat", text, company: null, isCut: false, createdAt: at(0) },
      ...changes,
    });
    const inTransaction = (chatId: string, messages: ChatMessage[], minute: number) =>
      database().transaction(({ chats }) => chats.addMessages(chatId, messages, at(minute)));

    it("remembers which notice somebody has agreed to", async () => {
      const { chats } = repositories;
      expect(await chats.agreedTo(nadia.id)).toBeNull();
      await chats.agree(nadia.id, 1, at(0));
      await chats.agree(nadia.id, 2, at(1));
      expect(await chats.agreedTo(nadia.id)).toBe(2);
      expect(await chats.agreedTo(omar.id)).toBeNull();
      await expect(chats.agree(aUser().id, 1, at(0))).rejects.toThrow();
    });

    it("shows chats to their owner only, the one with the newest message first", async () => {
      const { chats } = repositories;
      const [first, second, other] = [aChat(nadia, 1), aChat(nadia, 2, { problemSlug: "two-sum" }), aChat(omar, 3)];
      for (const chat of [first, second, other]) await chats.create(chat);
      expect(await chats.list(nadia.id)).toEqual([second, first]);
      await inTransaction(first.id, [aMessage("Hello")], 5);
      expect((await chats.list(nadia.id)).map(({ id }) => id)).toEqual([first.id, second.id]);
      expect(await chats.find(nadia.id, second.id)).toEqual(second);
      expect(await chats.find(nadia.id, other.id)).toBeNull();
      expect(await chats.find(nadia.id, randomUUID())).toBeNull();
    });

    it("keeps the order of the messages, also when they have the same time or arrive together", async () => {
      const { chats } = repositories;
      const chat = aChat(nadia, 0);
      await chats.create(chat);
      const answer = aMessage("A loop", { role: "assistant", company: "Groq", isCut: true });
      await inTransaction(chat.id, [aMessage("1"), answer], 1);
      await Promise.all(["2", "3", "4"].map((text) => inTransaction(chat.id, [aMessage(text), aMessage(`${text}!`)], 2)));
      const all = await chats.messages(chat.id);
      expect(all[1]).toEqual(answer);
      expect(all).toHaveLength(8);
      for (const index of [2, 4, 6]) expect(all[index + 1]!.text).toBe(`${all[index]!.text}!`);
    });

    it("deletes a chat with its messages, for the owner only", async () => {
      const { chats } = repositories;
      const chat = aChat(nadia, 0);
      await chats.create(chat);
      await inTransaction(chat.id, [aMessage("Hello")], 1);
      expect(await chats.remove(omar.id, chat.id)).toBe(false);
      expect(await chats.messages(chat.id)).toHaveLength(1);
      expect(await chats.remove(nadia.id, chat.id)).toBe(true);
      expect(await chats.messages(chat.id)).toEqual([]);
      await expect(inTransaction(chat.id, [aMessage("Too late")], 2)).rejects.toThrow();
    });

    it("disappears with an account and with a demo visit", async () => {
      const { chats, users, demoVisits } = repositories;
      const visit = { id: randomUUID(), visitorHash: "x", createdAt: at(0), lastSeenAt: at(0) };
      await demoVisits.create(visit);
      const visitor = aUser({ username: "visitor" });
      await users.create(demoScope(visit.id), visitor);
      for (const user of [nadia, visitor]) {
        const chat = aChat(user, 0);
        await chats.create(chat);
        await chats.agree(user.id, 1, at(0));
        await inTransaction(chat.id, [aMessage("Hello")], 1);
      }
      await users.remove(realScope, nadia.id);
      await demoVisits.removeOld({ startedBefore: at(1), quietSince: at(1) });
      for (const user of [nadia, visitor]) {
        expect(await chats.list(user.id)).toEqual([]);
        expect(await chats.agreedTo(user.id)).toBeNull();
      }
    });

    it("remembers which company rests, and the newest reason", async () => {
      const { aiRests } = repositories;
      const rest = { provider: "groq/a", until: at(5), reason: "slow" as const, detail: "No answer" };
      await aiRests.save(rest);
      await aiRests.save({ ...rest, provider: "cloudflare/b" });
      await aiRests.save({ ...rest, until: at(30), reason: "used_up", detail: "It answered with the error 429" });
      expect(await aiRests.list()).toEqual([
        { ...rest, provider: "cloudflare/b" },
        { ...rest, until: at(30), reason: "used_up", detail: "It answered with the error 429" },
      ]);
    });
  });
}
