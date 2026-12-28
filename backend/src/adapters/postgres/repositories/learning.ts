import { sql, type Insertable, type Kysely } from "kysely";
import type { Enrollment, LearningRepository, PassedLesson } from "../../../ports/learning-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import type { EnrollmentTable, PassedLessonTable, Tables } from "../schema.ts";

export function createLearningRepository(db: Kysely<Tables>): LearningRepository {
  /** People in courses. The one place that keeps all others out. */
  const learners = (scope: Scope, readerId: string | null) =>
    db
      .selectFrom("enrollments")
      .innerJoin("users", "users.id", "enrollments.user_id")
      .where("enrollments.target_type", "=", "course")
      .where("enrollments.workspace_id", "in", [...scope.reads])
      .where((is) =>
        is.or([
          is.and([is("users.is_public", "=", true), is("users.status", "=", "active")]),
          ...(readerId ? [is("users.id", "=", readerId)] : []),
        ]),
      );

  return {
    async enroll(scope, enrollment) {
      await db
        .insertInto("enrollments")
        .values(toEnrollmentRow(enrollment, workspaceToWrite(scope)))
        .onConflict((conflict) => conflict.constraint("enrollments_pk").doNothing())
        .execute();
    },

    async leave(userId, type, slug) {
      await db
        .deleteFrom("enrollments")
        .where("user_id", "=", userId)
        .where("target_type", "=", type)
        .where("target_slug", "=", slug)
        .execute();
    },

    async enrollments(userId) {
      const rows = await db
        .selectFrom("enrollments")
        .select(["target_type", "target_slug", "created_at"])
        .where("user_id", "=", userId)
        .orderBy("created_at", "desc")
        .orderBy("target_slug")
        .execute();
      return rows.map(({ target_type, target_slug, created_at }) => ({ userId, type: target_type, slug: target_slug, createdAt: created_at }));
    },

    async pass(scope, lesson) {
      const { numInsertedOrUpdatedRows } = await db
        .insertInto("passed_lessons")
        .values(toLessonRow(lesson, workspaceToWrite(scope)))
        .onConflict((conflict) => conflict.constraint("passed_lessons_pk").doNothing())
        .executeTakeFirst();
      return numInsertedOrUpdatedRows === 1n;
    },

    async passed(userId) {
      const rows = await db
        .selectFrom("passed_lessons")
        .select(["course_slug", "lesson_slug", "passed_at"])
        .where("user_id", "=", userId)
        .orderBy("passed_at")
        .orderBy("lesson_slug")
        .execute();
      return rows.map(({ course_slug, lesson_slug, passed_at }) => ({ userId, course: course_slug, lesson: lesson_slug, passedAt: passed_at }));
    },

    async countLearners(scope, readerId) {
      const rows = await learners(scope, readerId)
        .select(({ fn }) => ["enrollments.target_slug", fn.countAll<string>().as("people")])
        .groupBy("enrollments.target_slug")
        .execute();
      return new Map(rows.map(({ target_slug, people }) => [target_slug, Number(people)]));
    },

    async lastLearners(scope, readerId, course, limit) {
      const rows = await learners(scope, readerId)
        .leftJoin("passed_lessons", (join) =>
          join
            .onRef("passed_lessons.user_id", "=", "enrollments.user_id")
            .onRef("passed_lessons.course_slug", "=", "enrollments.target_slug"),
        )
        .where("enrollments.target_slug", "=", course)
        .groupBy(["users.id", "enrollments.created_at"])
        .select(({ fn }) => [
          ...(["users.username", "users.display_name", "users.is_sample"] as const),
          fn.count<string>("passed_lessons.lesson_slug").as("passed"),
          sql<Date>`greatest(enrollments.created_at, max(passed_lessons.passed_at))`.as("active_at"),
        ])
        .orderBy("active_at", "desc")
        .orderBy("users.username")
        .limit(limit)
        .execute();
      return rows.map(({ username, display_name, is_sample, passed, active_at }) => ({
        ...{ username, displayName: display_name, isSample: is_sample },
        ...{ passed: Number(passed), activeAt: active_at },
      }));
    },

    async replaceSamples(enrollments, passed) {
      for (const table of ["enrollments", "passed_lessons"] as const) {
        await db.deleteFrom(table).where("workspace_id", "=", sampleWorkspace).execute();
      }
      if (enrollments.length > 0) {
        await db.insertInto("enrollments").values(enrollments.map((entry) => toEnrollmentRow(entry, sampleWorkspace))).execute();
      }
      if (passed.length > 0) {
        await db.insertInto("passed_lessons").values(passed.map((entry) => toLessonRow(entry, sampleWorkspace))).execute();
      }
    },
  };
}

const toEnrollmentRow = ({ userId, type, slug, createdAt }: Enrollment, workspaceId: string): Insertable<EnrollmentTable> => ({
  ...{ user_id: userId, target_type: type, target_slug: slug, workspace_id: workspaceId, created_at: createdAt },
});

const toLessonRow = ({ userId, course, lesson, passedAt }: PassedLesson, workspaceId: string): Insertable<PassedLessonTable> => ({
  ...{ user_id: userId, course_slug: course, lesson_slug: lesson, workspace_id: workspaceId, passed_at: passedAt },
});
