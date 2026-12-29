import { applicationPageSchema, decisionSchema, reviewQuerySchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const reviewRoutes = ({ reviews }: Pick<Services, "reviews">) => [
  route({
    method: "get",
    path: "/admin/companies",
    allow: "admin.jobs.read",
    query: reviewQuerySchema,
    handle: ({ query, caller }) => reviews.companies(sessionOf(caller).user, query),
  }),
  route({
    method: "post",
    path: "/admin/companies/:id/decision",
    allow: "admin.jobs.decide",
    body: decisionSchema,
    handle: ({ params, body, caller }) => reviews.decideCompany(sessionOf(caller).user, params["id"] ?? "", body),
  }),
  route({
    method: "get",
    path: "/admin/jobs",
    allow: "admin.jobs.read",
    query: reviewQuerySchema,
    handle: ({ query, caller }) => reviews.jobs(sessionOf(caller).user, query),
  }),
  route({
    method: "get",
    path: "/admin/jobs/:id",
    allow: "admin.jobs.read",
    query: applicationPageSchema,
    handle: ({ params, query, caller }) => reviews.job(sessionOf(caller).user, params["id"] ?? "", query.page),
  }),
  route({
    method: "post",
    path: "/admin/jobs/:id/decision",
    allow: "admin.jobs.decide",
    body: decisionSchema,
    handle: ({ params, body, caller }) => reviews.decideJob(sessionOf(caller).user, params["id"] ?? "", body),
  }),
];
