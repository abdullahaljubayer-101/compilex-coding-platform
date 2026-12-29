import { courseSchema, learningSchema, lessonSchema, quizInputSchema, quizResultSchema, tutorialSchema } from "@compilex/shared";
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
    about: "All paths, courses and tutorials with the own progress",
    answer: learningSchema,
    allow: "learning.read",
    handle: ({ caller }) => learning.overview(caller.scope, readerOf(caller)),
  }),
  route({
    method: "get",
    path: "/courses/:slug",
    about: "The lessons of a course, and who was active in it last",
    answer: courseSchema,
    allow: "learning.read",
    handle: (request) => learning.course(request.caller.scope, readerOf(request.caller), slugOf(request)),
  }),
  route({
    method: "get",
    path: "/courses/:slug/lessons/:lesson",
    about: "A lesson with its questions, without the right answers",
    answer: lessonSchema,
    allow: "learning.read",
    handle: (request) => learning.lesson(request.caller.scope, readerOf(request.caller), slugOf(request), lessonOf(request)),
  }),
  route({
    method: "get",
    path: "/tutorials/:slug",
    about: "A whole tutorial",
    answer: tutorialSchema,
    allow: "learning.read",
    handle: (request) => learning.tutorial(request.caller.scope, readerOf(request.caller), slugOf(request)),
  }),
  route({
    method: "post",
    path: "/courses/:slug/lessons/:lesson/quiz",
    about: "Checks the answers to the quiz of a lesson",
    answer: quizResultSchema,
    allow: "learning.keep",
    body: quizInputSchema,
    handle: (request) =>
      quizzes.attempt(request.caller.scope, userOf(request), slugOf(request), lessonOf(request), request.body),
  }),
  ...(["path", "course"] as const).flatMap((type) => [
    route({
      method: "put",
      path: `/enrollments/${type}/:slug`,
      about: "Starts it",
      allow: "learning.keep",
      handle: (request) => learning.setEnrolled(request.caller.scope, userOf(request), type, slugOf(request), true),
    }),
    route({
      method: "delete",
      path: `/enrollments/${type}/:slug`,
      about: "Leaves it. Passed lessons stay",
      allow: "learning.keep",
      handle: (request) => learning.setEnrolled(request.caller.scope, userOf(request), type, slugOf(request), false),
    }),
  ]),
  ...(["course", "tutorial"] as const).flatMap((type) => [
    route({
      method: "put",
      path: `/bookmarks/${type}/:slug`,
      about: "Saves it for later",
      allow: "learning.keep",
      handle: (request) => learning.setSaved(request.caller.scope, userOf(request), type, slugOf(request), true),
    }),
    route({
      method: "delete",
      path: `/bookmarks/${type}/:slug`,
      about: "Takes it off the list",
      allow: "learning.keep",
      handle: (request) => learning.setSaved(request.caller.scope, userOf(request), type, slugOf(request), false),
    }),
  ]),
];
