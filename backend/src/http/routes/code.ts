import { answerSchema, runCodeSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, sessionOf, type Caller } from "../route.ts";

const runnerOf = (caller: Caller) => ({ user: sessionOf(caller).user, ip: caller.ip });

export const codeRoutes = ({ codeRuns, tasks }: Pick<Services, "codeRuns" | "tasks">) => [
  route({
    method: "get",
    path: "/compiler/runs-left",
    allow: "code.run",
    handle: async ({ caller }) => ({ runsLeftToday: await codeRuns.runsLeftToday(runnerOf(caller)) }),
  }),
  route({
    method: "post",
    path: "/compiler/run",
    allow: "code.run",
    body: runCodeSchema,
    handle: ({ body, caller }) => codeRuns.run(runnerOf(caller), body),
  }),
  route({
    method: "get",
    path: "/tasks",
    allow: "tasks.read",
    handle: () => Promise.resolve(tasks.list()),
  }),
  route({
    method: "get",
    path: "/tasks/:slug",
    allow: "tasks.read",
    handle: async ({ params }) => Promise.resolve(tasks.read(params["slug"] ?? "")),
  }),
  route({
    method: "post",
    path: "/tasks/:slug/run",
    allow: "code.run",
    body: answerSchema,
    handle: ({ body, params, caller }) => tasks.judge(runnerOf(caller), params["slug"] ?? "", body, "examples"),
  }),
  route({
    method: "post",
    path: "/tasks/:slug/submit",
    allow: "code.run",
    body: answerSchema,
    handle: ({ body, params, caller }) => tasks.judge(runnerOf(caller), params["slug"] ?? "", body, "all"),
  }),
];
