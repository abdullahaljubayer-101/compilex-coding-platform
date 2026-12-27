import { describe, expect, it } from "vitest";
import { createPool } from "../../src/adapters/postgres/connection.ts";

const remote = "postgresql://app:pass@db.example.com:6543/postgres";
const options = { caCertificate: "certificate", maxConnections: 1, onIdleError: () => {} };

describe("connection", () => {
  it.each(["", "?sslmode=no-verify", "?sslmode=disable", "?uselibpqcompat=true&sslmode=require"])(
    "always checks the server of a remote database, also with %j in the address",
    async (settings) => {
      const pool = createPool({ ...options, url: remote + settings });

      expect(pool.options.ssl).toEqual({ ca: "certificate", rejectUnauthorized: true });
      expect(pool.options.connectionString).toBe(remote);
      await pool.end();
    },
  );
});
