import { runCodeSchema, runResultSchema, runsLeftSchema } from "@compilex/shared";
import type { Services } from "../../services/index.ts";
import { route, runnerOf } from "../route.ts";

export const codeRoutes = ({ codeRuns }: Pick<Services, "codeRuns">) => [
  route({
    method: "get",
    path: "/compiler/runs-left",
    about: "How many runs are left today",
    answer: runsLeftSchema,
    allow: "code.run",
    handle: async ({ caller }) => ({ runsLeftToday: await codeRuns.runsLeftToday(runnerOf(caller)) }),
  }),
  route({
    method: "post",
    path: "/compiler/run",
    about: "Runs any program with its input",
    events: runResultSchema,
    allow: "code.run",
    body: runCodeSchema,
    handle: ({ body, caller }) => codeRuns.run(runnerOf(caller), body),
  }),
];
