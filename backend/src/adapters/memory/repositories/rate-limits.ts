import type { RateLimitRepository } from "../../../ports/rate-limit-repository.ts";
import { keyOf, type RunStep } from "../store.ts";

export function createMemoryRateLimitRepository(run: RunStep): RateLimitRepository {
  return {
    hit: ({ bucket, windowStart, expiresAt }) =>
      run(({ rateLimits }) => {
        const key = keyOf(bucket, windowStart);
        const window = rateLimits.get(key) ?? { hits: 0, expiresAt };
        window.hits += 1;
        rateLimits.set(key, window);
        return window.hits;
      }),

    deleteExpired: (now) =>
      run(({ rateLimits }) => {
        const expired = [...rateLimits].filter(([, window]) => window.expiresAt <= now);
        for (const [key] of expired) rateLimits.delete(key);
        return expired.length;
      }),
  };
}
