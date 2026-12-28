import { profileSchema, userListQuerySchema, welcomeSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { readerOf, route, sessionOf } from "../route.ts";

export const peopleRoutes = ({ people, follows }: Pick<Services, "people" | "follows">) => [
  route({
    method: "get",
    path: "/people/:username",
    allow: "people.read",
    handle: ({ params, caller }) => people.profile(caller.scope, readerOf(caller), params["username"] ?? ""),
  }),
  route({
    method: "put",
    path: "/people/:username/follow",
    allow: "people.follow",
    handle: ({ params, caller }) => follows.follow(caller.scope, sessionOf(caller).user, params["username"] ?? ""),
  }),
  route({
    method: "delete",
    path: "/people/:username/follow",
    allow: "people.follow",
    handle: ({ params, caller }) => follows.unfollow(caller.scope, sessionOf(caller).user, params["username"] ?? ""),
  }),
  route({
    method: "patch",
    path: "/me/profile",
    allow: "account.edit_profile",
    body: profileSchema,
    handle: ({ body, caller }) => people.saveProfile(caller.scope, sessionOf(caller).user, body),
  }),
  route({
    method: "post",
    path: "/me/welcome",
    allow: "account.edit_profile",
    body: welcomeSchema,
    handle: ({ body, caller }) => people.welcome(caller.scope, sessionOf(caller).user, body),
  }),
  route({
    method: "get",
    path: "/admin/users",
    allow: "admin.users.read",
    query: userListQuerySchema,
    handle: ({ query, caller }) => people.list(caller.scope, query),
  }),
];
