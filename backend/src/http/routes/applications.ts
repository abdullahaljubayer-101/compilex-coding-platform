import { applySchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const applicationRoutes = ({ applications }: Pick<Services, "applications">) => [
  route({
    method: "post",
    path: "/jobs/:id/applications",
    allow: "jobs.apply",
    body: applySchema,
    handle: ({ params, body, caller }) => applications.apply(sessionOf(caller).user, caller.ip, params["id"] ?? "", body),
  }),
  route({
    method: "get",
    path: "/me/applications",
    allow: "jobs.apply",
    handle: ({ caller }) => applications.list(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/applications/:id/withdraw",
    allow: "jobs.apply",
    handle: ({ params, caller }) => applications.withdraw(sessionOf(caller).user, params["id"] ?? ""),
  }),
];
