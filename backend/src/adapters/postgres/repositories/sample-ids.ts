import type { Kysely } from "kysely";
import { sampleWorkspace } from "../../../ports/scope.ts";
import type { Tables } from "../schema.ts";

/** For tables that belong to a person and have no workspace of their own. */
export const sampleIds = (db: Kysely<Tables>) => db.selectFrom("users").select("id").where("workspace_id", "=", sampleWorkspace);
