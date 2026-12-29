import {
  profileSchema,
  publicProfileSchema,
  userChangeSchema,
  userListQuerySchema,
  userListSchema,
  welcomeSchema,
} from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { readerOf, route, sessionOf } from "../route.ts";

export const peopleRoutes = ({ people, follows, userAdmin }: Pick<Services, "people" | "follows" | "userAdmin">) => [
  route({
    method: "get",
    path: "/people/:username",
    about: "A public profile. For learners also points, badges and progress",
    answer: publicProfileSchema,
    allow: "people.read",
    handle: ({ params, caller }) => people.profile(caller.scope, readerOf(caller), params["username"] ?? ""),
  }),
  route({
    method: "put",
    path: "/people/:username/follow",
    about: "Follows a learner",
    allow: "people.follow",
    handle: ({ params, caller }) => follows.follow(caller.scope, sessionOf(caller).user, params["username"] ?? ""),
  }),
  route({
    method: "delete",
    path: "/people/:username/follow",
    about: "Stops following",
    allow: "people.follow",
    handle: ({ params, caller }) => follows.unfollow(caller.scope, sessionOf(caller).user, params["username"] ?? ""),
  }),
  route({
    method: "patch",
    path: "/me/profile",
    about: "Changes the own profile",
    allow: "account.edit_profile",
    body: profileSchema,
    handle: ({ body, caller }) => people.saveProfile(caller.scope, sessionOf(caller).user, body),
  }),
  route({
    method: "post",
    path: "/me/welcome",
    about: "Name and role after the first sign-in with a login from another app",
    allow: "account.edit_profile",
    body: welcomeSchema,
    handle: ({ body, caller }) => people.welcome(caller.scope, sessionOf(caller).user, body),
  }),
  route({
    method: "get",
    path: "/admin/users",
    about: "The people that this admin may see",
    answer: userListSchema,
    allow: "admin.users.read",
    query: userListQuerySchema,
    handle: ({ query, caller }) => userAdmin.list(sessionOf(caller).user, query),
  }),
  route({
    method: "patch",
    path: "/admin/users/:id",
    about: "Changes the role, or suspends an account",
    allow: "admin.users.change",
    body: userChangeSchema,
    handle: ({ params, body, caller }) => userAdmin.change(sessionOf(caller).user, params["id"] ?? "", body),
  }),
];
