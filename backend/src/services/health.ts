import type { Database } from "../ports/database.ts";

export interface HealthService {
  /** Throws when the database does not answer in time. */
  check(): Promise<void>;
}

export function createHealthService(database: Database, timeoutMs = 5_000): HealthService {
  return {
    async check() {
      const timeout = Promise.withResolvers<never>();
      const timer = setTimeout(() => timeout.reject(new Error("The database did not answer in time")), timeoutMs);
      try {
        await Promise.race([database.check(), timeout.promise]);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
