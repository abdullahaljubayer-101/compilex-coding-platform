import type { LearningRepository } from "../../../ports/learning-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import { keyOf, removeWhere, requireUser, type RunStep, type Store } from "../store.ts";

export function createMemoryLearningRepository(run: RunStep): LearningRepository {
  return {
    enroll: (scope, enrollment) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        requireUser(store, enrollment.userId);
        const key = keyOf(enrollment.userId, enrollment.type, enrollment.slug);
        if (!store.enrollments.has(key)) store.enrollments.set(key, { ...enrollment, workspaceId });
      }),

    leave: (userId, type, slug) => run(({ enrollments }) => void enrollments.delete(keyOf(userId, type, slug))),

    enrollments: (ownerId) =>
      run(({ enrollments }) =>
        [...enrollments.values()]
          .filter(({ userId }) => userId === ownerId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.slug < b.slug ? -1 : 1))
          .map(({ workspaceId, ...enrollment }) => enrollment),
      ),

    pass: (scope, lesson) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        requireUser(store, lesson.userId);
        const key = keyOf(lesson.userId, lesson.course, lesson.lesson);
        if (store.passedLessons.has(key)) return false;
        store.passedLessons.set(key, { ...lesson, workspaceId });
        return true;
      }),

    passed: (ownerId) =>
      run(({ passedLessons }) =>
        [...passedLessons.values()]
          .filter(({ userId }) => userId === ownerId)
          .sort((a, b) => a.passedAt.getTime() - b.passedAt.getTime() || (a.lesson < b.lesson ? -1 : 1))
          .map(({ workspaceId, ...lesson }) => lesson),
      ),

    countLearners: (scope, readerId) =>
      run((store) => {
        const byCourse = Map.groupBy(courseEnrollments(store, scope, readerId), ({ slug }) => slug);
        return new Map([...byCourse].map(([slug, people]) => [slug, people.length]));
      }),

    lastLearners: (scope, readerId, course, limit) =>
      run((store) =>
        courseEnrollments(store, scope, readerId)
          .filter(({ slug }) => slug === course)
          .map(({ userId, createdAt }) => {
            const { username, displayName, isSample } = store.users.get(userId)!;
            const passed = [...store.passedLessons.values()].filter((lesson) => lesson.userId === userId && lesson.course === course);
            const activeAt = new Date(Math.max(createdAt.getTime(), ...passed.map(({ passedAt }) => passedAt.getTime())));
            return { username, displayName, isSample, passed: passed.length, activeAt };
          })
          .sort((a, b) => b.activeAt.getTime() - a.activeAt.getTime() || (a.username < b.username ? -1 : 1))
          .slice(0, limit),
      ),

    replaceSamples: (enrollments, passed) =>
      run((store) => {
        for (const map of [store.enrollments, store.passedLessons]) {
          removeWhere<{ workspaceId: string }>(map, ({ workspaceId }) => workspaceId === sampleWorkspace);
        }
        for (const entry of enrollments) {
          store.enrollments.set(keyOf(entry.userId, entry.type, entry.slug), { ...entry, workspaceId: sampleWorkspace });
        }
        for (const entry of passed) {
          store.passedLessons.set(keyOf(entry.userId, entry.course, entry.lesson), { ...entry, workspaceId: sampleWorkspace });
        }
      }),
  };
}

/** The one place that keeps all others out. */
const courseEnrollments = (store: Store, scope: Scope, readerId: string | null) =>
  [...store.enrollments.values()].filter(({ type, userId, workspaceId }) => {
    const user = store.users.get(userId)!;
    const isShown = (user.isPublic && user.status === "active") || userId === readerId;
    return type === "course" && scope.reads.includes(workspaceId) && isShown;
  });
