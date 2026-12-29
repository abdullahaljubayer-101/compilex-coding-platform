import { z } from "zod";
import { answerSchema, languageSchema } from "./judge.ts";
import { textSchema } from "./text.ts";

/** What people can ask the assistant for. A hint belongs to a problem and never holds the whole solution. */
export const assistantTasks = ["chat", "explain", "review", "convert", "hint"] as const;
export const assistantTaskSchema = z.enum(assistantTasks);
export type AssistantTask = z.infer<typeof assistantTaskSchema>;

/** Goes up when the notice changes in a way that people have to agree to again. */
export const noticeVersion = 2;

/** Every company that can get a question, in the order in which they are asked. The notice names all of them, also those without a key right now. */
export const assistantCompanies = ["Vercel", "Groq", "Cloudflare", "OpenRouter", "Google"] as const;

/** All parts of one question together. */
export const maxQuestionLength = 8_000;
export const maxMessagesPerChat = 40;
/** A new chat takes the place of the oldest one. */
export const maxChats = 30;

const questionTextSchema = textSchema(1, 4_000);
const optionalTextSchema = textSchema(0, 4_000).default("");
/** The first line keeps its spaces, because in Python they mean something. */
const codeSchema = z
  .string()
  .transform((text) => text.replaceAll(/\r\n?/g, "\n").trimEnd())
  .pipe(
    z
      .string()
      .min(1, "Put your code in here")
      .max(maxQuestionLength, `Use at most ${maxQuestionLength} characters`)
      .refine((text) => text.isWellFormed() && !text.includes("\0"), "This holds a broken character. Please remove it"),
  );
const codeLanguageSchema = answerSchema.shape.language;
const chatId = z.uuid().optional();

export const questionSchema = z
  .discriminatedUnion("task", [
    z.object({ task: z.literal("chat"), chatId, text: questionTextSchema }),
    z.object({ task: z.literal("explain"), chatId, language: codeLanguageSchema, code: codeSchema, error: textSchema(1, 4_000), text: optionalTextSchema }),
    z.object({ task: z.literal("review"), chatId, language: codeLanguageSchema, code: codeSchema, text: optionalTextSchema }),
    z.object({ task: z.literal("convert"), chatId, language: languageSchema, to: languageSchema, code: codeSchema }),
    z.object({
      task: z.literal("hint"),
      chatId,
      problem: z.string().max(60),
      language: codeLanguageSchema,
      code: codeSchema.or(z.literal("")),
      text: optionalTextSchema,
    }),
  ])
  .superRefine((question, context) => {
    if (question.task === "convert" && question.to === question.language) {
      context.addIssue({ code: "custom", path: ["to"], message: "Choose another language than the one of the code" });
    }
    const parts = ["text", "code", "error"].map((name) => (question as Record<string, unknown>)[name]);
    const length = parts.reduce<number>((sum, part) => sum + (typeof part === "string" ? part.length : 0), 0);
    if (length > maxQuestionLength) {
      const message = `This is too long. All parts together can have ${maxQuestionLength.toLocaleString("en")} characters`;
      context.addIssue({ code: "custom", path: ["code" in question ? "code" : "text"], message });
    }
  });
export type Question = z.input<typeof questionSchema>;

/** The person has read the notice of this version and is old enough for the terms of the AI companies. */
export const agreementSchema = z.object({
  version: z.literal(noticeVersion, "The notice has changed. Please load the page again"),
  isAdult: z.literal(true, "The assistant is only for people who are 18 or older"),
});

export const assistantStatusSchema = z.object({
  /** "off": nobody has set it up here. "waiting": all free answers are used up, or no company answers. */
  state: z.enum(["ready", "waiting", "off"]),
  /** Why it does not work right now, and when it works again. */
  message: z.string().nullable(),
  backAt: z.iso.datetime().nullable(),
  hasAgreed: z.boolean(),
  /** Messages of this person or this demo visit. */
  leftToday: z.number().int(),
  perDay: z.number().int(),
});
export type AssistantStatus = z.infer<typeof assistantStatusSchema>;

export const chatSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** Set when the chat is about a problem. */
  problem: z.object({ slug: z.string(), title: z.string() }).nullable(),
  updatedAt: z.iso.datetime(),
});
export type ChatSummary = z.infer<typeof chatSchema>;

export const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  /** Simple Markdown. It can come from an AI, so it is never used as HTML. */
  text: z.string(),
  /** Who has answered. */
  company: z.string().nullable(),
  /** The answer was too long and stops in the middle. */
  isCut: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const chatListSchema = z.object({ chats: z.array(chatSchema) });
export const chatDetailsSchema = chatSchema.extend({ messages: z.array(chatMessageSchema) });
export type ChatDetails = z.infer<typeof chatDetailsSchema>;
/** The question and its answer. */
export const answeredSchema = z.object({ chat: chatSchema, messages: z.array(chatMessageSchema) });
export type Answered = z.infer<typeof answeredSchema>;
