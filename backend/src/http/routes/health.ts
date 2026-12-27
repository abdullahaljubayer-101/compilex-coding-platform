import type { Health } from "@compilex/shared";
import { Router } from "express";
import type { HealthService } from "../../services/health.ts";
import { AppError } from "../../app-error.ts";

/** A cron job calls this several times a day. The query keeps a free database from falling asleep. */
export function healthRoutes(health: HealthService): Router {
  return Router().get("/health", async (_request, response) => {
    try {
      await health.check();
    } catch (cause) {
      throw new AppError("unavailable", "The database does not answer right now.", { cause });
    }
    const body: Health = { status: "ok" };
    response.json(body);
  });
}
