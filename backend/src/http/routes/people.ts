import { profileSchema, userListQuerySchema, welcomeSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const peopleRoutes = ({ people }: Pick<Services, "people">) => [
  route({
    method: "get",
    path: "/people/:username",
    allow: "people.read",
    handle: ({ params, caller }) => {
      const reader = caller.kind === "half_signed_in" ? null : (caller.current?.user ?? null);
      return people.profile(caller.scope, reader, params["username"] ?? "");
    },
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
