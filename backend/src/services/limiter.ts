import { AppError } from "../app-error.ts";
import type { Limit } from "../policies/limits.ts";
import type { RateLimitRepository } from "../ports/rate-limit-repository.ts";
import type { Clock } from "../ports/clock.ts";
import type { Secrets } from "./secrets.ts";

export interface Limiter {
  /** Counts one use and throws when there were too many. `who` is stored only as a hash. */
  take(limit: Limit, who: string): Promise<void>;
}

/** The counters are in the database, because the instances of the API share no memory. */
export function createLimiter(rateLimits: RateLimitRepository, secrets: Secrets, clock: Clock): Limiter {
  return {
    async take({ name, max, seconds }, who) {
      const now = clock().getTime();
      const length = seconds * 1000;
      const windowStart = new Date(now - (now % length));
      const expiresAt = new Date(windowStart.getTime() + length);

      const bucket = `${name}:${secrets.hash("limit", name, who)}`;
      const hits = await rateLimits.hit({ bucket, windowStart, expiresAt });
      if (hits > max) throw tooMany(Math.ceil((expiresAt.getTime() - now) / 1000));
    },
  };
}

function tooMany(retryAfterSeconds: number): AppError {
  return new AppError("too_many_requests", `This was too often. Please try again in ${inWords(retryAfterSeconds)}.`, {
    retryAfterSeconds,
  });
}

function inWords(seconds: number): string {
  const [count, unit] = seconds > 5400 ? [Math.ceil(seconds / 3600), "hour"] : [Math.ceil(seconds / 60), "minute"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}
