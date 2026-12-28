import { runCodeSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, runnerOf } from "../route.ts";

export const codeRoutes = ({ codeRuns }: Pick<Services, "codeRuns">) => [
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
];
