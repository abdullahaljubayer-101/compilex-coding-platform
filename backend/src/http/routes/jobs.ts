import { jobDetailsSchema, jobFilterSchema, jobListSchema, jobQuerySchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { Download, readerOf, route } from "../route.ts";

export const jobRoutes = ({ jobBoard }: Pick<Services, "jobBoard">) => [
  route({
    method: "get",
    path: "/jobs",
    about: "Open jobs, 10 on a page",
    answer: jobListSchema,
    allow: "jobs.read",
    query: jobQuerySchema,
    handle: ({ query, caller }) => jobBoard.list(caller.scope, readerOf(caller), query),
  }),
  // Before the route of a single job, which would take the name for an id.
  route({
    method: "get",
    path: "/jobs/export.csv",
    about: "All jobs that fit the filters, as a table",
    sends: "text/csv",
    allow: "jobs.read",
    query: jobFilterSchema,
    async handle({ query, caller }) {
      const { name, content } = await jobBoard.export(caller.scope, caller.ip, query);
      return new Download(name, "text/csv; charset=utf-8", content);
    },
  }),
  route({
    method: "get",
    path: "/jobs/:id",
    about: "One open job with its company",
    answer: jobDetailsSchema,
    allow: "jobs.read",
    handle: ({ params, caller }) => jobBoard.read(caller.scope, readerOf(caller), params["id"] ?? ""),
  }),
];
