import { PGlite } from "@electric-sql/pglite";
import { PGliteDialect } from "kysely";
import { createKysely } from "../../src/adapters/postgres/connection.ts";

/** A real Postgres inside this process. It needs no server and no internet, and starts empty. */
export function createPgliteKysely() {
  return createKysely(new PGliteDialect({ pglite: new PGlite() }));
}
