import {
  draftInputSchema,
  draftListSchema,
  judgeResultSchema,
  problemListSchema,
  problemSchema,
  solutionSchema,
  submissionListSchema,
  submissionResultSchema,
  submissionSchema,
} from "@compilex/shared";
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
    about: "All problems, the challenge of the week, and the own progress",
    answer: problemListSchema,
    allow: "practice.read",
    handle: ({ caller }) => practice.list(caller.scope, readerOf(caller)),
  }),
  route({
    method: "get",
    path: "/problems/:slug",
    about: "One problem with its examples. Of the hidden tests only their number",
    answer: problemSchema,
    allow: "practice.read",
    handle: (request) => practice.read(request.caller.scope, readerOf(request.caller), slugOf(request)),
  }),
  route({
    method: "post",
    path: "/problems/:slug/run",
    about: "Runs the code with the visible examples. Nothing is kept",
    events: judgeResultSchema,
    allow: "practice.solve",
    body: solutionSchema,
    handle: (request) => solutions.run(request.caller.scope, runnerOf(request.caller), slugOf(request), request.body),
  }),
  route({
    method: "post",
    path: "/problems/:slug/submissions",
    about: "Judges the code with all tests, keeps the answer and gives points",
    events: submissionResultSchema,
    allow: "practice.solve",
    body: solutionSchema,
    handle: (request) =>
      solutions.submit(request.caller.scope, runnerOf(request.caller), slugOf(request), request.body),
  }),
  route({
    method: "get",
    path: "/problems/:slug/submissions",
    about: "The last 20 own answers, without the code",
    answer: submissionListSchema,
    allow: "practice.keep",
    handle: (request) => solutions.list(request.caller.scope, userOf(request), slugOf(request)),
  }),
  route({
    method: "get",
    path: "/submissions/:id",
    about: "One own answer with its code and result",
    answer: submissionSchema,
    allow: "practice.keep",
    handle: (request) => solutions.read(userOf(request), request.params["id"] ?? ""),
  }),
  route({
    method: "get",
    path: "/problems/:slug/drafts",
    about: "The own drafts for a problem",
    answer: draftListSchema,
    allow: "practice.keep",
    handle: (request) => ownWork.drafts(request.caller.scope, userOf(request), slugOf(request)),
  }),
  route({
    method: "put",
    path: "/problems/:slug/drafts/:language",
    about: "Saves a draft",
    allow: "practice.keep",
    body: draftInputSchema,
    handle: (request) =>
      ownWork.saveDraft(request.caller.scope, userOf(request), slugOf(request), { language: languageOf(request), code: request.body.code }),
  }),
  route({
    method: "delete",
    path: "/problems/:slug/drafts/:language",
    about: "Removes a draft",
    allow: "practice.keep",
    handle: (request) => ownWork.removeDraft(userOf(request), slugOf(request), languageOf(request)),
  }),
  route({
    method: "put",
    path: "/bookmarks/problem/:slug",
    about: "Saves a problem for later",
    allow: "practice.keep",
    handle: (request) => ownWork.setBookmark(request.caller.scope, userOf(request), slugOf(request), true),
  }),
  route({
    method: "delete",
    path: "/bookmarks/problem/:slug",
    about: "Takes a problem off the list",
    allow: "practice.keep",
    handle: (request) => ownWork.setBookmark(request.caller.scope, userOf(request), slugOf(request), false),
  }),
];
