import type { Kysely } from "kysely";
import type { Tables } from "../schema.ts";

/**
 * Removes what lies in private workspaces: old demo visits, and the practice copy of a deleted account.
 * Their companies can belong to sample people, who stay, so deleting the people alone would leave them behind.
 */
export async function removeWorkspaces(db: Kysely<Tables>, ids: string[]): Promise<void> {
  for (const table of ["applications", "companies", "audit_log", "content_edits"] as const) {
    await db.deleteFrom(table).where("workspace_id", "in", ids).execute();
  }
}
