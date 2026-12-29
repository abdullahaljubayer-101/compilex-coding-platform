import { agreementSchema, questionSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, runnerOf, sessionOf, type Caller } from "../route.ts";

const visitorOf = (caller: Caller) => ({ ...runnerOf(caller), country: caller.country });

export const assistantRoutes = ({ assistant }: Pick<Services, "assistant">) => [
  route({
    method: "get",
    path: "/assistant/status",
    allow: "assistant.use",
    handle: ({ caller }) => assistant.status(visitorOf(caller)),
  }),
  route({
    method: "post",
    path: "/assistant/consent",
    allow: "assistant.use",
    body: agreementSchema,
    handle: ({ caller }) => assistant.agree(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/assistant/messages",
    allow: "assistant.use",
    body: questionSchema,
    handle: ({ caller, body }) => assistant.ask(visitorOf(caller), body),
  }),
  route({
    method: "get",
    path: "/assistant/chats",
    allow: "assistant.use",
    handle: ({ caller }) => assistant.chats(sessionOf(caller).user),
  }),
  route({
    method: "get",
    path: "/assistant/chats/:id",
    allow: "assistant.use",
    handle: ({ caller, params }) => assistant.chat(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "delete",
    path: "/assistant/chats/:id",
    allow: "assistant.use",
    handle: ({ caller, params }) => assistant.removeChat(sessionOf(caller).user, params["id"] ?? ""),
  }),
];
