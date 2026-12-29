import type { Insertable, Kysely } from "kysely";
import { sampleWorkspace, workspaceToWrite } from "../../../ports/scope.ts";
import type { XpEvent, XpRepository } from "../../../ports/xp-repository.ts";
import type { Tables, XpTable } from "../schema.ts";

export function createXpRepository(db: Kysely<Tables>): XpRepository {
  return {
    async add(scope, event) {
      const { numInsertedOrUpdatedRows } = await db
        .insertInto("xp_events")
        .values(toRow(event, workspaceToWrite(scope)))
        .onConflict((conflict) => conflict.constraint("xp_events_pk").doNothing())
        .executeTakeFirst();
      return numInsertedOrUpdatedRows === 1n;
    },

    async has(userId, reason, ref) {
      const row = await db
        .selectFrom("xp_events")
        .select("amount")
        .where("user_id", "=", userId)
        .where("reason", "=", reason)
        .where("ref", "=", ref)
        .executeTakeFirst();
      return row !== undefined;
    },

    async total(userId) {
      const { total } = await db
        .selectFrom("xp_events")
        .select(({ fn }) => fn.sum<string | null>("amount").as("total"))
        .where("user_id", "=", userId)
        .executeTakeFirstOrThrow();
      return Number(total);
    },

    async list(userId) {
      const rows = await db
        .selectFrom("xp_events")
        .select(["reason", "ref", "amount", "created_at"])
        .where("user_id", "=", userId)
        .orderBy("created_at")
        .orderBy("ref")
        .execute();
      return rows.map(({ created_at, ...row }) => ({ ...row, userId, createdAt: created_at }));
    },

    async count(scope, reason, ref, since) {
      const { people } = await db
        .selectFrom("xp_events")
        .select(({ fn }) => fn.countAll<string>().as("people"))
        .where("workspace_id", "in", [...scope.reads])
        .where("reason", "=", reason)
        .where("ref", "=", ref)
        .where("created_at", ">=", since)
        .executeTakeFirstOrThrow();
      return Number(people);
    },

    async replaceSamples(events) {
      await db.deleteFrom("xp_events").where("workspace_id", "=", sampleWorkspace).execute();
      if (events.length === 0) return;
      await db
        .insertInto("xp_events")
        .values(events.map((event) => toRow(event, sampleWorkspace)))
        .onConflict((conflict) => conflict.doNothing())
        .execute();
    },
  };
}

const toRow = ({ userId, reason, ref, amount, createdAt }: XpEvent, workspaceId: string): Insertable<XpTable> => ({
  ...{ user_id: userId, reason, ref, workspace_id: workspaceId, amount, created_at: createdAt },
});
