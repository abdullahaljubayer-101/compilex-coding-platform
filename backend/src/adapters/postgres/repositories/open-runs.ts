import type { Kysely, Selectable } from "kysely";
import type { OpenRun, OpenRunRepository } from "../../../ports/open-run-repository.ts";
import type { Tables } from "../schema.ts";

export function createOpenRunRepository(db: Kysely<Tables>): OpenRunRepository {
  return {
    async create({ id, buckets, day, endsBy }) {
      await db
        .insertInto("open_runs")
        .values({ id, buckets: JSON.stringify(buckets), day, ends_by: endsBy })
        .execute();
    },

    async list() {
      return (await db.selectFrom("open_runs").selectAll().execute()).map(toRun);
    },

    async remove(id) {
      const row = await db.deleteFrom("open_runs").where("id", "=", id).returningAll().executeTakeFirst();
      return row ? toRun(row) : null;
    },
  };
}

function toRun({ id, buckets, day, ends_by }: Selectable<Tables["open_runs"]>): OpenRun {
  return { id, buckets: JSON.parse(buckets) as string[], day, endsBy: ends_by };
}
