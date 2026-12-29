import { applicationListSchema, applySchema, createdSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const applicationRoutes = ({ applications }: Pick<Services, "applications">) => [
  route({
    method: "post",
    path: "/jobs/:id/applications",
    about: "Applies for a job, once",
    answer: createdSchema,
    allow: "jobs.apply",
    body: applySchema,
    handle: ({ params, body, caller }) => applications.apply(sessionOf(caller).user, caller.ip, params["id"] ?? "", body),
  }),
  route({
    method: "get",
    path: "/me/applications",
    about: "The own applications with every step",
    answer: applicationListSchema,
    allow: "jobs.apply",
    handle: ({ caller }) => applications.list(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/applications/:id/withdraw",
    about: "Takes an application back, with its note and CV",
    allow: "jobs.apply",
    handle: ({ params, caller }) => applications.withdraw(sessionOf(caller).user, params["id"] ?? ""),
  }),
];
