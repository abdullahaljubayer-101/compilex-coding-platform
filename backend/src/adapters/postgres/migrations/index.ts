import type { Migration } from "kysely/migration";
import * as foundation from "./0001-foundation.ts";
import * as people from "./0002-people.ts";
import * as judge from "./0003-judge.ts";

/** Runs in this order. Add new ones at the end and never change one that has run on the live database. */
export const migrations: Record<string, Migration> = {
  "0001-foundation": foundation,
  "0002-people": people,
  "0003-judge": judge,
};
