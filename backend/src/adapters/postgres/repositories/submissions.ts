import type { Insertable, Kysely, Selectable } from "kysely";
import { sampleWorkspace, workspaceToWrite } from "../../../ports/scope.ts";
import type { Submission, SubmissionRepository } from "../../../ports/submission-repository.ts";
import type { SubmissionTable, Tables } from "../schema.ts";

export function createSubmissionRepository(db: Kysely<Tables>): SubmissionRepository {
  return {
    async save(scope, submission) {
      const row = toRow(submission, workspaceToWrite(scope));
      const { id, workspace_id, ...newest } = row;
      const saved = await db
        .insertInto("submissions")
        .values(row)
        .onConflict((conflict) =>
          conflict.constraint("submissions_same_code").doUpdateSet(newest).where("submissions.verdict", "!=", "accepted"),
        )
        .returning("id")
        .executeTakeFirst();
      if (saved) return saved.id;

      const known = await db
        .selectFrom("submissions")
        .select("id")
        .where("user_id", "=", submission.userId)
        .where("problem_slug", "=", submission.problemSlug)
        .where("code_hash", "=", submission.codeHash)
        .executeTakeFirstOrThrow();
      return known.id;
    },

    async find(userId, id) {
      const row = await db
        .selectFrom("submissions")
        .selectAll()
        .where("id", "=", id)
        .where("user_id", "=", userId)
        .executeTakeFirst();
      return row ? toSubmission(row) : null;
    },

    async list(userId, problemSlug, limit) {
      const rows = await db
        .selectFrom("submissions")
        .select(["id", "language", "verdict", "passed", "total", "created_at"])
        .where("user_id", "=", userId)
        .where("problem_slug", "=", problemSlug)
        .orderBy("created_at", "desc")
        .orderBy("id")
        .limit(limit)
        .execute();
      return rows.map(({ created_at, ...row }) => ({ ...row, createdAt: created_at }));
    },

    async progress(userId) {
      const rows = await db
        .selectFrom("submissions")
        .select(({ fn, eb }) => ["problem_slug", fn.agg<boolean>("bool_or", [eb("verdict", "=", "accepted")]).as("is_solved")])
        .where("user_id", "=", userId)
        .groupBy("problem_slug")
        .execute();
      return rows.map(({ problem_slug, is_solved }) => ({ problemSlug: problem_slug, isSolved: is_solved }));
    },

    async accepted(userId) {
      const rows = await db
        .selectFrom("submissions")
        .select(["problem_slug", "language", "created_at"])
        .where("user_id", "=", userId)
        .where("verdict", "=", "accepted")
        .orderBy("created_at")
        .orderBy("id")
        .execute();
      return rows.map(({ problem_slug, language, created_at }) => ({ problemSlug: problem_slug, language, createdAt: created_at }));
    },

    async acceptedCode(userId, problemSlug) {
      const rows = await db
        .selectFrom("submissions")
        .select("code")
        .where("user_id", "=", userId)
        .where("problem_slug", "=", problemSlug)
        .where("verdict", "=", "accepted")
        .execute();
      return rows.map(({ code }) => code);
    },

    async countSolvers(scope) {
      const rows = await db
        .selectFrom("submissions")
        .select(({ fn }) => ["problem_slug", fn.count<string>("user_id").distinct().as("solvers")])
        .where("workspace_id", "in", [...scope.reads])
        .where("verdict", "=", "accepted")
        .groupBy("problem_slug")
        .execute();
      return new Map(rows.map(({ problem_slug, solvers }) => [problem_slug, Number(solvers)]));
    },

    async lastSolvers(scope, problemSlug, limit) {
      const rows = await db
        .selectFrom("submissions")
        .innerJoin("users", "users.id", "submissions.user_id")
        .select(({ fn }) => [
          "users.username",
          "users.display_name",
          "users.is_sample",
          fn.min("submissions.created_at").as("solved_at"),
        ])
        .where("submissions.workspace_id", "in", [...scope.reads])
        .where("submissions.problem_slug", "=", problemSlug)
        .where("submissions.verdict", "=", "accepted")
        .where("users.is_public", "=", true)
        .where("users.status", "=", "active")
        .groupBy("users.id")
        .orderBy("solved_at", "desc")
        .orderBy("users.id")
        .limit(limit)
        .execute();
      return rows.map(({ username, display_name, is_sample, solved_at }) => ({
        username,
        displayName: display_name,
        isSample: is_sample,
        solvedAt: solved_at,
      }));
    },

    async replaceSamples(submissions) {
      await db.deleteFrom("submissions").where("workspace_id", "=", sampleWorkspace).execute();
      if (submissions.length === 0) return;
      await db
        .insertInto("submissions")
        .values(submissions.map((submission) => toRow(submission, sampleWorkspace)))
        .onConflict((conflict) => conflict.doNothing())
        .execute();
    },
  };
}

function toRow(submission: Submission, workspaceId: string): Insertable<SubmissionTable> {
  return {
    id: submission.id,
    workspace_id: workspaceId,
    user_id: submission.userId,
    problem_slug: submission.problemSlug,
    problem_version: submission.problemVersion,
    language: submission.language,
    code: submission.code,
    code_hash: submission.codeHash,
    verdict: submission.verdict,
    passed: submission.passed,
    total: submission.total,
    result: submission.result,
    created_at: submission.createdAt,
  };
}

function toSubmission(row: Selectable<SubmissionTable>): Submission {
  return {
    id: row.id,
    userId: row.user_id,
    problemSlug: row.problem_slug,
    problemVersion: row.problem_version,
    language: row.language,
    code: row.code,
    codeHash: row.code_hash,
    verdict: row.verdict,
    passed: row.passed,
    total: row.total,
    result: row.result,
    createdAt: row.created_at,
  };
}
