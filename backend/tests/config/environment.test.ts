import { describe, expect, it } from "vitest";
import { readEnvironment, readMigrationEnvironment } from "../../src/config/environment.ts";

const local = "postgresql://app:pass@localhost:5432/compilex";
const remote = "postgresql://app:pass@db.example.com:6543/postgres";
const certificate = "-----BEGIN CERTIFICATE-----\\nabc\\n-----END CERTIFICATE-----";

describe("environment", () => {
  it("has working defaults for development, also when lines are left empty", () => {
    expect(readEnvironment({ DATABASE_URL: "" })).toEqual({
      NODE_ENV: "development",
      PORT: 3001,
      DATABASE_MAX_CONNECTIONS: 1,
    });
  });

  it("names a wrong variable, but never prints its value", () => {
    const read = () => readEnvironment({ DATABASE_URL: "my-secret" });
    expect(read).toThrow("DATABASE_URL");
    expect(read).not.toThrow("my-secret");
  });

  it("does not start in production without a database", () => {
    expect(() => readEnvironment({ NODE_ENV: "production" })).toThrow("DATABASE_URL");
  });

  it("needs the certificate for a remote database only", () => {
    expect(readEnvironment({ DATABASE_URL: local }).DATABASE_URL).toBe(local);
    expect(() => readEnvironment({ DATABASE_URL: remote })).toThrow("DATABASE_CA_CERT");
    expect(() => readMigrationEnvironment({ MIGRATION_DATABASE_URL: remote })).toThrow("DATABASE_CA_CERT");
  });

  it("accepts a certificate that was stored on one line", () => {
    const { DATABASE_CA_CERT } = readEnvironment({ DATABASE_URL: remote, DATABASE_CA_CERT: certificate });
    expect(DATABASE_CA_CERT).toBe("-----BEGIN CERTIFICATE-----\nabc\n-----END CERTIFICATE-----");
  });
});
