import { randomBytes } from "node:crypto";
import pg from "pg";
import { afterAll } from "vitest";
import { createKyselyForPool, createPool } from "../../src/adapters/postgres/connection.ts";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Database } from "../../src/ports/database.ts";

/** Address of a Postgres server where a test may create databases and roles. Without it, those tests are skipped. */
export const testServerUrl = process.env["TEST_DATABASE_URL"];

/**
 * Creates a new database the way the live one is prepared: an empty schema `compilex`
 * and a role that owns this schema and nothing else.
 */
export async function createPreparedDatabase(serverUrl: string) {
  const name = `compilex_test_${randomBytes(6).toString("hex")}`;
  const password = randomBytes(12).toString("hex");

  await runAsAdmin(serverUrl, [`create database ${name}`, `create role ${name} login password '${password}'`]);
  const adminUrl = addressWith(serverUrl, { database: name });
  await runAsAdmin(adminUrl, [
    `create schema compilex authorization ${name}`,
    "create schema another_app",
    "create table another_app.people (email text)",
  ]);

  return {
    adminUrl,
    appUrl: addressWith(serverUrl, { database: name, user: name, password }),
    drop: () => runAsAdmin(serverUrl, [`drop database ${name} with (force)`, `drop role ${name}`]),
  };
}

/** For tests of the whole API that run once in memory and once on a real server. Each `open` gives a new, empty database. */
export function useDatabases(kind: string) {
  const prepared: Awaited<ReturnType<typeof createPreparedDatabase>>[] = [];
  afterAll(() => Promise.all(prepared.map(({ drop }) => drop())));
  return {
    async open(): Promise<{ database?: Database }> {
      if (kind !== "Postgres") return {};
      const one = await createPreparedDatabase(testServerUrl!);
      prepared.push(one);
      const db = createKyselyForPool(createPool({ url: one.appUrl, caCertificate: undefined, maxConnections: 5, onIdleError: () => {} }));
      await migrateToLatest(db);
      return { database: createPostgresDatabase(db) };
    },
  };
}

async function runAsAdmin(url: string, statements: string[]): Promise<void> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    for (const statement of statements) await client.query(statement);
  } finally {
    await client.end();
  }
}

function addressWith(url: string, change: { database: string; user?: string; password?: string }): string {
  const address = new URL(url);
  address.pathname = `/${change.database}`;
  if (change.user) address.username = change.user;
  if (change.password) address.password = change.password;
  return address.toString();
}
