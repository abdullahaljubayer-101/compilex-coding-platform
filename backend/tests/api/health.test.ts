import { errorBodySchema, healthSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { healthRoutes } from "../../src/http/routes/health.ts";
import { createHealthService } from "../../src/services/health.ts";
import { startApp } from "../helpers/start-app.ts";

function startWith(check: () => Promise<void>) {
  const database = { ...createMemoryDatabase(), check };
  return startApp([healthRoutes(createHealthService(database, 50))]);
}

describe("GET /api/health", () => {
  it("asks the database each time and answers ok", async () => {
    let queries = 0;
    const { call } = await startWith(() => {
      queries += 1;
      return Promise.resolve();
    });

    for (const expected of [1, 2]) {
      const response = await call("/health");
      expect(response.status).toBe(200);
      expect(healthSchema.parse(await response.json())).toEqual({ status: "ok" });
      expect(queries).toBe(expected);
    }
  });

  it.each([
    ["fails", () => Promise.reject(new Error("connection refused at 10.0.0.1"))],
    ["hangs", () => new Promise<void>(() => {})],
  ])("answers 503 without details when the database %s, and logs the cause", async (_case, check) => {
    const { call, log } = await startWith(check);
    const response = await call("/health");
    const text = await response.text();

    expect(response.status).toBe(503);
    expect(errorBodySchema.parse(JSON.parse(text)).error.code).toBe("unavailable");
    expect(text).not.toContain("10.0.0.1");
    expect(log).toHaveLength(1);
  });
});
