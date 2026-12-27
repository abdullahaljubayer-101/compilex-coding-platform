import { describe, expect, it } from "vitest";
import { readEnvironment } from "../../src/config/environment.ts";

describe("environment", () => {
  it("has working defaults for development", () => {
    expect(readEnvironment({})).toMatchObject({ NODE_ENV: "development", PORT: 3001 });
  });

  it("names a wrong variable, but never prints its value", () => {
    const read = () => readEnvironment({ PORT: "my-secret" });
    expect(read).toThrow("PORT");
    expect(read).not.toThrow("my-secret");
  });
});
