import { errorBodySchema, healthSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { startSite } from "../helpers/start-site.ts";

function startWith(check: () => Promise<void>) {
  return startSite({ database: { ...createMemoryDatabase(), check }, healthTimeoutMs: 50 });
}

describe("GET /api/health", () => {
  it("asks the database each time and answers ok", async () => {
    let queries = 0;
    const site = await startWith(() => {
      queries += 1;
      return Promise.resolve();
    });

    for (const expected of [1, 2]) {
      const { status, body } = await site.openBrowser().get("/health");
      expect(status).toBe(200);
      expect(healthSchema.parse(body)).toEqual({ status: "ok" });
      expect(queries).toBe(expected);
    }
  });

  it.each([
    ["fails", () => Promise.reject(new Error("connection refused at 10.0.0.1"))],
    ["hangs", () => new Promise<void>(() => {})],
  ])("answers 503 without details when the database %s, and logs the cause", async (_case, check) => {
    const { log, openBrowser } = await startWith(check);
    const { status, body } = await openBrowser().get("/health");

    expect(status).toBe(503);
    expect(errorBodySchema.parse(body).error.code).toBe("unavailable");
    expect(JSON.stringify(body)).not.toContain("10.0.0.1");
    expect(log).toHaveLength(1);
  });
});
