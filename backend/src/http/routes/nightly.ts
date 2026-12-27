import type { Services } from "../../services/index.ts";
import { cronJob, route } from "../route.ts";

export const nightlyRoutes = ({ nightly }: Pick<Services, "nightly">) => [
  // GET, because the scheduler of Vercel can send nothing else.
  route({ method: "get", path: "/cron/nightly", allow: cronJob, handle: () => nightly.run() }),
];
