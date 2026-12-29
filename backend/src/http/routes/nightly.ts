import { z } from "zod";
import type { Services } from "../../services/index.ts";
import { cronJob, route } from "../route.ts";

export const nightlyRoutes = ({ nightly }: Pick<Services, "nightly">) => [
  // GET, because the scheduler of Vercel can send nothing else.
  route({
    method: "get",
    path: "/cron/nightly",
    about: "The work of the night: new sample dates, old demo visits, sessions and files",
    answer: z.object({ status: z.enum(["done", "already_done"]) }),
    allow: cronJob,
    handle: () => nightly.run(),
  }),
];
