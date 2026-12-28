import type { Kysely, Selectable } from "kysely";
import type { DemoVisit, DemoVisitRepository } from "../../../ports/demo-visit-repository.ts";
import type { Tables } from "../schema.ts";
import { removeWorkspaces } from "./workspaces.ts";

export function createDemoVisitRepository(db: Kysely<Tables>): DemoVisitRepository {
  return {
    async create(visit) {
      await db
        .insertInto("demo_visits")
        .values({
          id: visit.id,
          visitor_hash: visit.visitorHash,
          created_at: visit.createdAt,
          last_seen_at: visit.lastSeenAt,
        })
        .execute();
    },

    async findByVisitor(visitorHash) {
      const row = await db
        .selectFrom("demo_visits")
        .selectAll()
        .where("visitor_hash", "=", visitorHash)
        .executeTakeFirst();
      return row ? toVisit(row) : null;
    },

    async touch(id, now) {
      await db.updateTable("demo_visits").set({ last_seen_at: now }).where("id", "=", id).execute();
    },

    async count() {
      const { total } = await db
        .selectFrom("demo_visits")
        .select(({ fn }) => fn.countAll<string>().as("total"))
        .executeTakeFirstOrThrow();
      return Number(total);
    },

    async removeOld({ startedBefore, quietSince }) {
      const old = await db
        .deleteFrom("demo_visits")
        .where((is) => is.or([is("created_at", "<", startedBefore), is("last_seen_at", "<", quietSince)]))
        .returning("id")
        .execute();
      if (old.length > 0) {
        const ids = old.map(({ id }) => id);
        await db.deleteFrom("users").where("workspace_id", "in", ids).execute();
        await removeWorkspaces(db, ids);
      }
      return old.length;
    },
  };
}

function toVisit(row: Selectable<Tables["demo_visits"]>): DemoVisit {
  return { id: row.id, visitorHash: row.visitor_hash, createdAt: row.created_at, lastSeenAt: row.last_seen_at };
}
