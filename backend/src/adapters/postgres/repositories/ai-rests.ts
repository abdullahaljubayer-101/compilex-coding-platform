import type { Kysely } from "kysely";
import type { AiRestRepository } from "../../../ports/ai-rest-repository.ts";
import type { Tables } from "../schema.ts";

export function createAiRestRepository(db: Kysely<Tables>): AiRestRepository {
  return {
    async list() {
      const rows = await db.selectFrom("ai_provider_state").selectAll().orderBy("provider").execute();
      return rows.map(({ provider, blocked_until, reason, detail }) => ({ provider, until: blocked_until, reason, detail }));
    },

    async save({ provider, until, reason, detail }) {
      const row = { blocked_until: until, reason, detail };
      await db
        .insertInto("ai_provider_state")
        .values({ provider, ...row })
        .onConflict((conflict) => conflict.column("provider").doUpdateSet(row))
        .execute();
    },
  };
}
