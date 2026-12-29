import { quizInputSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { readerOf, route, sessionOf, type RouteContext } from "../route.ts";

type Request = Pick<RouteContext<unknown, unknown>, "params" | "caller">;
const slugOf = ({ params }: Request) => params["slug"] ?? "";
const lessonOf = ({ params }: Request) => params["lesson"] ?? "";
const userOf = ({ caller }: Request) => sessionOf(caller).user;

export const learningRoutes = ({ learning, quizzes }: Pick<Services, "learning" | "quizzes">) => [
  route({
    method: "get",
    path: "/learning",
    allow: "learning.read",
    handle: ({ caller }) => learning.overview(caller.scope, readerOf(caller)),
  }),
  route({
    method: "get",
    path: "/courses/:slug",
    allow: "learning.read",
    handle: (request) => learning.course(request.caller.scope, readerOf(request.caller), slugOf(request)),
  }),
  route({
    method: "get",
    path: "/courses/:slug/lessons/:lesson",
    allow: "learning.read",
    handle: (request) => learning.lesson(request.caller.scope, readerOf(request.caller), slugOf(request), lessonOf(request)),
  }),
  route({
    method: "get",
    path: "/tutorials/:slug",
    allow: "learning.read",
    handle: (request) => learning.tutorial(request.caller.scope, readerOf(request.caller), slugOf(request)),
  }),
  route({
    method: "post",
    path: "/courses/:slug/lessons/:lesson/quiz",
    allow: "learning.keep",
    body: quizInputSchema,
    handle: (request) =>
      quizzes.attempt(request.caller.scope, userOf(request), slugOf(request), lessonOf(request), request.body),
  }),
  ...(["path", "course"] as const).flatMap((type) => [
    route({
      method: "put",
      path: `/enrollments/${type}/:slug`,
      allow: "learning.keep",
      handle: (request) => learning.setEnrolled(request.caller.scope, userOf(request), type, slugOf(request), true),
    }),
    route({
      method: "delete",
      path: `/enrollments/${type}/:slug`,
      allow: "learning.keep",
      handle: (request) => learning.setEnrolled(request.caller.scope, userOf(request), type, slugOf(request), false),
    }),
  ]),
  ...(["course", "tutorial"] as const).flatMap((type) => [
    route({
      method: "put",
      path: `/bookmarks/${type}/:slug`,
      allow: "learning.keep",
      handle: (request) => learning.setSaved(request.caller.scope, userOf(request), type, slugOf(request), true),
    }),
    route({
      method: "delete",
      path: `/bookmarks/${type}/:slug`,
      allow: "learning.keep",
      handle: (request) => learning.setSaved(request.caller.scope, userOf(request), type, slugOf(request), false),
    }),
  ]),
];
