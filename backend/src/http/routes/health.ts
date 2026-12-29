import { healthSchema, type Health } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import type { HealthService } from "../../services/health.ts";
import { route } from "../route.ts";

export const healthRoutes = (health: HealthService) => [
  /** A cron job calls this several times a day. The query keeps a free database from falling asleep. */
  route({
    method: "get",
    path: "/health",
    about: "Says whether the API and its database answer",
    answer: healthSchema,
    allow: "health.check",
    async handle(): Promise<Health> {
      try {
        await health.check();
      } catch (cause) {
        throw new AppError("unavailable", "The database does not answer right now.", { cause });
      }
      return { status: "ok" };
    },
  }),
];
