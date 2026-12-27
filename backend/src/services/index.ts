import type { Clock } from "../ports/clock.ts";
import type { Database } from "../ports/database.ts";
import { createHealthService, type HealthService } from "./health.ts";
import { createSessionService, type SessionService } from "./sessions.ts";

/** Everything outside the business rules. `container.ts` picks the real ones and the tests bring their own. */
export interface Adapters {
  database: Database;
  clock: Clock;
  healthTimeoutMs?: number;
}

export interface Services {
  health: HealthService;
  sessions: SessionService;
}

export function createServices({ database, clock, healthTimeoutMs }: Adapters): Services {
  return {
    health: createHealthService(database, healthTimeoutMs),
    sessions: createSessionService(database, clock),
  };
}
