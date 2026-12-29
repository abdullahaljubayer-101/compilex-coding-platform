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
      EMAIL_FOLDER: ".emails",
    });
  });

  it("names a wrong variable, but never prints its value", () => {
    const read = () => readEnvironment({ DATABASE_URL: "my-secret" });
    expect(read).toThrow("DATABASE_URL");
    expect(read).not.toThrow("my-secret");
  });

  describe("in production", () => {
    const complete = {
      NODE_ENV: "production",
      DATABASE_URL: local,
      SUPABASE_URL: "https://project.example.com",
      SUPABASE_SECRET_KEY: "sb_secret_example",
      SESSION_SECRET: "x".repeat(32),
      ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
      GMAIL_USER: "team@example.com",
      GMAIL_APP_PASSWORD: "app password",
      APP_URL: "https://compilex.example.com",
      CRON_SECRET: "x".repeat(16),
    };

    it("starts with all settings, and with none of them left out", () => {
      expect(readEnvironment(complete).ENCRYPTION_KEY).toEqual(Buffer.alloc(32, 1));
      for (const name of Object.keys(complete).filter((name) => name !== "NODE_ENV")) {
        expect(() => readEnvironment({ ...complete, [name]: "" })).toThrow(name);
      }
    });

    it("starts without a judge, but not with a judge whose hidden tests everybody could make", () => {
      const judge = { JUDGE_SNAPSHOT_ID: "snap_1", JUDGE_TEST_SEED: "x".repeat(32) };
      expect(readEnvironment({ ...complete, ...judge })).toMatchObject(judge);
      expect(() => readEnvironment({ ...complete, ...judge, JUDGE_TEST_SEED: "" })).toThrow("JUDGE_TEST_SEED");
    });

    it("starts without the assistant, and takes the two parts of Cloudflare only together", () => {
      const cloudflare = { CLOUDFLARE_ACCOUNT_ID: "a1".repeat(16), CLOUDFLARE_AI_TOKEN: "token" };
      expect(readEnvironment({ ...complete, ...cloudflare, GROQ_API_KEY: "key" })).toMatchObject({ ...cloudflare, GROQ_API_KEY: "key" });
      expect(() => readEnvironment({ ...complete, ...cloudflare, CLOUDFLARE_AI_TOKEN: "" })).toThrow("CLOUDFLARE_AI_TOKEN");
      expect(() => readEnvironment({ ...complete, ...cloudflare, CLOUDFLARE_ACCOUNT_ID: "../other" })).toThrow("CLOUDFLARE_ACCOUNT_ID");
    });

    it("refuses keys that are too short", () => {
      expect(() => readEnvironment({ ...complete, SESSION_SECRET: "short" })).toThrow("SESSION_SECRET");
      expect(() => readEnvironment({ ...complete, ENCRYPTION_KEY: "c2hvcnQ=" })).toThrow("ENCRYPTION_KEY");
    });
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
