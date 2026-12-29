import type { AssistantTask } from "@compilex/shared";

/** A conversation with the assistant. Only its owner ever reads it. */
export interface Chat {
  id: string;
  userId: string;
  title: string;
  /** Set for a chat about a problem, where the assistant gives hints only. */
  problemSlug: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  /** What the person asked for. The answer has the same. */
  task: AssistantTask;
  text: string;
  /** Who has answered, like "Groq". Null for what the person wrote. */
  company: string | null;
  isCut: boolean;
  createdAt: Date;
}

export interface ChatRepository {
  /** The version of the notice that this person has agreed to. */
  agreedTo(userId: string): Promise<number | null>;
  agree(userId: string, version: number, at: Date): Promise<void>;

  /** The one with the newest message first. */
  list(userId: string): Promise<Chat[]>;
  /** Null when there is no such chat, or when it belongs to somebody else. */
  find(userId: string, id: string): Promise<Chat | null>;
  create(chat: Chat): Promise<void>;
  /** Says whether there was one. */
  remove(userId: string, id: string): Promise<boolean>;

  /** Oldest first. */
  messages(chatId: string): Promise<ChatMessage[]>;
  /** Puts them at the end, and the chat to the top of the list. Call it in a transaction. Throws when the chat is gone. */
  addMessages(chatId: string, messages: ChatMessage[], at: Date): Promise<void>;
}
