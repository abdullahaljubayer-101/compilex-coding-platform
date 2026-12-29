import { sql, type Kysely } from "kysely";
import type { NumbersRepository } from "../../../ports/numbers-repository.ts";
import type { Tables } from "../schema.ts";

export function createNumbersRepository(db: Kysely<Tables>): NumbersRepository {
  return {
    async count(scope, since) {
      const workspaces = [...scope.reads];
      const accepted = sql<string>`count(*) filter (where verdict = 'accepted')`;
      const day = sql<string>`to_char(created_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD')`;
      const [people, joined, answers, days, lessons, applications] = await Promise.all([
        db
          .selectFrom("users")
          .where("workspace_id", "in", workspaces)
          .groupBy(["role", "status"])
          .select(({ fn }) => ["role", "status", fn.countAll<string>().as("count")])
          .execute(),
        db
          .selectFrom("users")
          .where("workspace_id", "in", workspaces)
          .where("created_at", ">=", since.joined)
          .select(({ fn }) => fn.countAll<string>().as("count"))
          .executeTakeFirstOrThrow(),
        db
          .selectFrom("submissions")
          .where("workspace_id", "in", workspaces)
          .select(({ fn }) => [fn.countAll<string>().as("total"), accepted.as("accepted")])
          .executeTakeFirstOrThrow(),
        db
          .selectFrom("submissions")
          .where("workspace_id", "in", workspaces)
          .where("created_at", ">=", since.days)
          .groupBy(day)
          .select(({ fn }) => [
            day.as("day"),
            fn.countAll<string>().as("total"),
            accepted.as("accepted"),
          ])
          .orderBy("day")
          .execute(),
        db
          .selectFrom("passed_lessons")
          .where("workspace_id", "in", workspaces)
          .select(({ fn }) => fn.countAll<string>().as("count"))
          .executeTakeFirstOrThrow(),
        db
          .selectFrom("applications")
          .where("workspace_id", "in", workspaces)
          .where("status", "!=", "withdrawn")
          .select(({ fn }) => fn.countAll<string>().as("count"))
          .executeTakeFirstOrThrow(),
      ]);
      return {
        people: people.map(({ role, status, count }) => ({ role, status, count: Number(count) })),
        joined: Number(joined.count),
        answers: { total: Number(answers.total), accepted: Number(answers.accepted) },
        days: days.map(({ day, total, accepted }) => ({ day, total: Number(total), accepted: Number(accepted) })),
        lessonsPassed: Number(lessons.count),
        applications: Number(applications.count),
      };
    },
  };
}
