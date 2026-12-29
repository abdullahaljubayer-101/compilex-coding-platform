import { applicationAnswerSchema, applicationPageSchema, companyInputSchema, jobInputSchema, postJobSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf } from "../route.ts";

export const employerRoutes = ({ employer }: Pick<Services, "employer">) => [
  route({
    method: "get",
    path: "/me/jobs",
    allow: "jobs.post",
    handle: ({ caller }) => employer.overview(sessionOf(caller).user),
  }),
  route({
    method: "post",
    path: "/me/companies",
    allow: "jobs.post",
    body: companyInputSchema,
    handle: ({ body, caller }) => employer.addCompany(sessionOf(caller).user, body),
  }),
  route({
    method: "patch",
    path: "/me/companies/:id",
    allow: "jobs.post",
    body: companyInputSchema,
    handle: ({ params, body, caller }) => employer.saveCompany(sessionOf(caller).user, params["id"] ?? "", body),
  }),
  route({
    method: "post",
    path: "/me/jobs",
    allow: "jobs.post",
    body: postJobSchema,
    handle: ({ body: { companyId, ...job }, caller }) => employer.addJob(sessionOf(caller).user, companyId, job),
  }),
  route({
    method: "get",
    path: "/me/jobs/:id",
    allow: "jobs.post",
    query: applicationPageSchema,
    handle: ({ params, query, caller }) => employer.readJob(sessionOf(caller).user, params["id"] ?? "", query.page),
  }),
  route({
    method: "patch",
    path: "/me/jobs/:id",
    allow: "jobs.post",
    body: jobInputSchema,
    handle: ({ params, body, caller }) => employer.saveJob(sessionOf(caller).user, params["id"] ?? "", body),
  }),
  route({
    method: "post",
    path: "/me/jobs/:id/close",
    allow: "jobs.post",
    handle: ({ params, caller }) => employer.closeJob(sessionOf(caller).user, params["id"] ?? ""),
  }),
  route({
    method: "patch",
    path: "/applications/:id/status",
    allow: "jobs.post",
    body: applicationAnswerSchema,
    handle: ({ params, body, caller }) => employer.answer(sessionOf(caller).user, params["id"] ?? "", body.status),
  }),
];
