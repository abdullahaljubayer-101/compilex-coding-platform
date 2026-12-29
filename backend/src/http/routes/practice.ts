import { draftInputSchema, solutionSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { readerOf, route, runnerOf, sessionOf, type RouteContext } from "../route.ts";

type Request = Pick<RouteContext<unknown, unknown>, "params" | "caller">;
const slugOf = ({ params }: Request) => params["slug"] ?? "";
const userOf = ({ caller }: Request) => sessionOf(caller).user;
const languageOf = ({ params }: Request) => solutionSchema.shape.language.parse(params["language"]);

export const practiceRoutes = ({ practice, solutions, ownWork }: Pick<Services, "practice" | "solutions" | "ownWork">) => [
  route({
    method: "get",
    path: "/problems",
    allow: "practice.read",
    handle: ({ caller }) => practice.list(caller.scope, readerOf(caller)),
  }),
  route({
    method: "get",
    path: "/problems/:slug",
    allow: "practice.read",
    handle: (request) => practice.read(request.caller.scope, readerOf(request.caller), slugOf(request)),
  }),
  route({
    method: "post",
    path: "/problems/:slug/run",
    allow: "practice.solve",
    body: solutionSchema,
    handle: (request) => solutions.run(request.caller.scope, runnerOf(request.caller), slugOf(request), request.body),
  }),
  route({
    method: "post",
    path: "/problems/:slug/submissions",
    allow: "practice.solve",
    body: solutionSchema,
    handle: (request) =>
      solutions.submit(request.caller.scope, runnerOf(request.caller), slugOf(request), request.body),
  }),
  route({
    method: "get",
    path: "/problems/:slug/submissions",
    allow: "practice.keep",
    handle: (request) => solutions.list(request.caller.scope, userOf(request), slugOf(request)),
  }),
  route({
    method: "get",
    path: "/submissions/:id",
    allow: "practice.keep",
    handle: (request) => solutions.read(userOf(request), request.params["id"] ?? ""),
  }),
  route({
    method: "get",
    path: "/problems/:slug/drafts",
    allow: "practice.keep",
    handle: (request) => ownWork.drafts(request.caller.scope, userOf(request), slugOf(request)),
  }),
  route({
    method: "put",
    path: "/problems/:slug/drafts/:language",
    allow: "practice.keep",
    body: draftInputSchema,
    handle: (request) =>
      ownWork.saveDraft(request.caller.scope, userOf(request), slugOf(request), { language: languageOf(request), code: request.body.code }),
  }),
  route({
    method: "delete",
    path: "/problems/:slug/drafts/:language",
    allow: "practice.keep",
    handle: (request) => ownWork.removeDraft(userOf(request), slugOf(request), languageOf(request)),
  }),
  route({
    method: "put",
    path: "/bookmarks/problem/:slug",
    allow: "practice.keep",
    handle: (request) => ownWork.setBookmark(request.caller.scope, userOf(request), slugOf(request), true),
  }),
  route({
    method: "delete",
    path: "/bookmarks/problem/:slug",
    allow: "practice.keep",
    handle: (request) => ownWork.setBookmark(request.caller.scope, userOf(request), slugOf(request), false),
  }),
];
