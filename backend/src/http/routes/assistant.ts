import {
  agreementSchema,
  answeredSchema,
  assistantStatusSchema,
  chatDetailsSchema,
  chatListSchema,
  questionSchema,
} from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, runnerOf, sessionOf, type Caller } from "../route.ts";

const visitorOf = (caller: Caller) => ({ ...runnerOf(caller), country: caller.country });

export const assistantRoutes = ({ assistant }: Pick<Services, "assistant">) => [
  route({
    method: "get",
    path: "/assistant/status",
    about: "Whether the assistant works, and how many questions are left",
    answer: assistantStatusSchema,
    allow: "assistant.use",
    handle: ({ caller }) => assistant.status(visitorOf(caller)),
  }),
  route({
    method: "post",
    path: "/assistant/consent",
    about: "The person has read the notice and is 18 or older",
    allow: "assistant.use",
    body: agreementSchema,
    handle: ({ caller }) => assistant.agree(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/assistant/messages",
    about: "Asks a question. The answer holds both messages",
    answer: answeredSchema,
    allow: "assistant.use",
    body: questionSchema,
    handle: ({ caller, body }) => assistant.ask(visitorOf(caller), body),
  }),
  route({
    method: "get",
    path: "/assistant/chats",
    about: "The own chats",
    answer: chatListSchema,
    allow: "assistant.use",
    handle: ({ caller }) => assistant.chats(sessionOf(caller).user),
  }),
  route({
    method: "get",
    path: "/assistant/chats/:id",
    about: "One own chat",
    answer: chatDetailsSchema,
    allow: "assistant.use",
    handle: ({ caller, params }) => assistant.chat(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "delete",
    path: "/assistant/chats/:id",
    about: "Deletes an own chat",
    allow: "assistant.use",
    handle: ({ caller, params }) => assistant.removeChat(sessionOf(caller).user, params["id"] ?? ""),
  }),
];
