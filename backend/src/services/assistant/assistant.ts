import { randomUUID } from "node:crypto";
import {
  maxChats,
  maxMessagesPerChat,
  noticeVersion,
  type Answered,
  type AssistantStatus,
  type ChatDetails,
  type ChatMessage as ShownMessage,
  type ChatSummary,
} from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import { scopeOf } from "../../policies/scope.ts";
import type { Payer } from "../../policies/run-budgets.ts";
import type { Chat, ChatMessage } from "../../ports/chat-repository.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { User } from "../../ports/user-repository.ts";
import type { ContentView, ContentViews } from "../content/views.ts";
import type { Limiter } from "../limiter.ts";
import { poolOf, type Allowance, type Asker, type UsedUp } from "./allowance.ts";
import { titleOf, toAiQuestion, writeQuestion, type CheckedQuestion } from "./questions.ts";
import type { NotFound, Resting, Switchboard } from "./switchboard.ts";

export interface Visitor extends Asker {
  /** Some companies may not be used everywhere. */
  country: string | null;
}

export interface AssistantService {
  status(visitor: Visitor): Promise<AssistantStatus>;
  agree(user: User): Promise<void>;
  ask(visitor: Visitor, question: CheckedQuestion): Promise<Answered>;
  chats(user: User): Promise<{ chats: ChatSummary[] }>;
  chat(user: User, id: string): Promise<ChatDetails>;
  removeChat(user: User, id: string): Promise<void>;
}

interface Dependencies {
  database: Database;
  switchboard: Switchboard;
  allowance: Allowance;
  limiter: Limiter;
  content: ContentViews;
  clock: Clock;
}

const isOff = "The assistant is not available here right now. Everything else on this site works as usual.";

export function createAssistantService({ database, switchboard, allowance, limiter, content, clock }: Dependencies): AssistantService {
  const { chats } = database.repositories;

  function summarize({ problems }: ContentView, { id, title, problemSlug, updatedAt }: Chat): ChatSummary {
    const problem = problems.find(({ slug }) => slug === problemSlug) ?? null;
    return { id, title, updatedAt: updatedAt.toISOString(), problem: problem && { slug: problem.slug, title: problem.title } };
  }

  async function findChat(user: User, id: string): Promise<Chat> {
    const chat = isUuid(id) ? await chats.find(user.id, id) : null;
    if (!chat) throw new AppError("not_found", "This chat does not exist.");
    return chat;
  }

  const whyNot = ({ user }: Asker, { payer, backAt }: UsedUp) => `${reasons[payer]({ isDemo: poolOf(user) === "demo" })} ${comeBack(backAt, clock())}`;

  function explain({ why }: NotFound): AppError {
    if (why === "off") return new AppError("assistant_unavailable", isOff);
    if (why === null) {
      return new AppError("assistant_unavailable", "The assistant has no answer to this. Your text is still here, so please try it in another way.");
    }
    const code = why.isUsedUp ? "assistant_used_up" : "assistant_unavailable";
    return new AppError(code, describeRest(why, clock()), { retryAfterSeconds: secondsUntil(why.backAt, clock()) });
  }

  return {
    async status(visitor) {
      const [agreed, { left, perDay, usedUp }, line] = await Promise.all([
        chats.agreedTo(visitor.user.id),
        allowance.look(visitor),
        switchboard.look(visitor.country),
      ]);
      const base = { hasAgreed: agreed === noticeVersion, leftToday: left, perDay };
      if (line === "off") return { ...base, state: "off", message: isOff, backAt: null };
      if (usedUp) return { ...base, state: "waiting", message: whyNot(visitor, usedUp), backAt: usedUp.backAt.toISOString() };
      if (line !== "ready") return { ...base, state: "waiting", message: describeRest(line, clock()), backAt: line.backAt.toISOString() };
      return { ...base, state: "ready", message: null, backAt: null };
    },

    agree: (user) => chats.agree(user.id, noticeVersion, clock()),

    async ask(visitor, question) {
      const { user, country } = visitor;
      if ((await chats.agreedTo(user.id)) !== noticeVersion) {
        throw new AppError("agreement_needed", "Please read the notice about the assistant first.");
      }
      const old = question.chatId ? await findChat(user, question.chatId) : null;
      const earlier = old ? await chats.messages(old.id) : [];
      if (earlier.length >= maxMessagesPerChat) throw new AppError("invalid_input", "This chat is long enough. Please start a new one.");
      const slug = old ? old.problemSlug : question.task === "hint" ? question.problem : null;
      const view = await content.of(scopeOf(user));
      const problem = slug ? view.findProblem(slug) : null;
      // What a demo admin has written into the own copy stays here, because nobody has checked it.
      const checkedProblem = slug ? (await content.of(scopeOf(null))).findAnyProblem(slug) : null;

      await limiter.take(limits.questionsPerUser, user.id);
      const usedUp = await allowance.take(visitor);
      if (usedUp) {
        const code = usedUp.payer === "everyone" ? "assistant_used_up" : "too_many_requests";
        throw new AppError(code, whyNot(visitor, usedUp), { retryAfterSeconds: secondsUntil(usedUp.backAt, clock()) });
      }

      const text = writeQuestion(question);
      const askedAt = clock();
      const result = await switchboard.ask(toAiQuestion(question.task, checkedProblem, earlier, text, user.displayName), country);
      if (!("answer" in result)) {
        await allowance.giveBack(visitor, result.wasAsked);
        throw explain(result);
      }

      const { answer, company } = result;
      const now = clock();
      const chat = old ?? { id: randomUUID(), userId: user.id, title: titleOf(question, problem), problemSlug: slug, createdAt: askedAt, updatedAt: now };
      const both: ChatMessage[] = [
        { id: randomUUID(), role: "user", task: question.task, text, company: null, isCut: false, createdAt: askedAt },
        { id: randomUUID(), role: "assistant", task: question.task, text: answer.text, company, isCut: answer.isCut, createdAt: now },
      ];
      await database.transaction(async ({ chats }) => {
        if (!old) {
          await chats.create(chat);
          for (const { id } of (await chats.list(user.id)).slice(maxChats)) await chats.remove(user.id, id);
        } else if (!(await chats.find(user.id, chat.id))) {
          throw new AppError("not_found", "This chat was deleted, so there is no place for the answer.");
        }
        await chats.addMessages(chat.id, both, now);
      });
      return { chat: summarize(view, { ...chat, updatedAt: now }), messages: both.map(show) };
    },

    async chats(user) {
      const [view, found] = await Promise.all([content.of(scopeOf(user)), chats.list(user.id)]);
      return { chats: found.map((chat) => summarize(view, chat)) };
    },

    async chat(user, id) {
      const chat = await findChat(user, id);
      return { ...summarize(await content.of(scopeOf(user)), chat), messages: (await chats.messages(chat.id)).map(show) };
    },

    async removeChat(user, id) {
      await findChat(user, id);
      await chats.remove(user.id, id);
    },
  };
}

const show = ({ id, role, text, company, isCut, createdAt }: ChatMessage): ShownMessage => ({ id, role, text, company, isCut, createdAt: createdAt.toISOString() });

const isUuid = (id: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);

const reasons: Record<Payer, (asker: { isDemo: boolean }) => string> = {
  each: ({ isDemo }) => (isDemo ? "This demo visit has used up its questions for today." : "You have used up your questions for today."),
  address: () => "Your network has used up its questions for today.",
  everyone: ({ isDemo }) => (isDemo ? "The free AI credit of the demo is used up for now." : "The free AI credit is used up for now."),
};

const describeRest = ({ isUsedUp, backAt }: Resting, now: Date) =>
  `${isUsedUp ? "The free AI credit is used up for now." : "The AI companies do not answer right now."} ${comeBack(backAt, now)}`;

const secondsUntil = (time: Date, now: Date) => Math.max(1, Math.ceil((time.getTime() - now.getTime()) / 1000));

function comeBack(backAt: Date, now: Date): string {
  const minutes = Math.ceil(secondsUntil(backAt, now) / 60);
  const [count, unit] = minutes > 90 ? [Math.ceil(minutes / 60), "hour"] : [minutes, "minute"];
  return `Please try again in ${count} ${unit}${count === 1 ? "" : "s"}.`;
}
