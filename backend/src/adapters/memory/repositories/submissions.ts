import { sampleWorkspace, workspaceToWrite } from "../../../ports/scope.ts";
import type { SubmissionRepository } from "../../../ports/submission-repository.ts";
import { removeWhere, requireUser, type RunStep, type SavedSubmission, type Store } from "../store.ts";

export function createMemorySubmissionRepository(run: RunStep): SubmissionRepository {
  return {
    save: (scope, submission) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        requireUser(store, submission.userId);
        const known = [...store.submissions.values()].find(
          ({ userId, problemSlug, codeHash }) =>
            userId === submission.userId && problemSlug === submission.problemSlug && codeHash === submission.codeHash,
        );
        if (!known) store.submissions.set(submission.id, { ...submission, workspaceId });
        else if (known.verdict !== "accepted") Object.assign(known, submission, { id: known.id });
        return known?.id ?? submission.id;
      }),

    find: (ownerId, id) =>
      run(({ submissions }) => {
        const found = submissions.get(id);
        if (found?.userId !== ownerId) return null;
        const { workspaceId, ...submission } = found;
        return submission;
      }),

    list: (ownerId, slug, limit) =>
      run(({ submissions }) =>
        [...submissions.values()]
          .filter(({ userId, problemSlug }) => userId === ownerId && problemSlug === slug)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1))
          .slice(0, limit)
          .map(({ id, language, verdict, passed, total, createdAt }) => ({ id, language, verdict, passed, total, createdAt })),
      ),

    progress: (ownerId) =>
      run(({ submissions }) => {
        const own = [...submissions.values()].filter(({ userId }) => userId === ownerId);
        return [...new Set(own.map(({ problemSlug }) => problemSlug))].map((problemSlug) => ({
          problemSlug,
          isSolved: own.some((submission) => submission.problemSlug === problemSlug && submission.verdict === "accepted"),
        }));
      }),

    accepted: (ownerId) =>
      run(({ submissions }) =>
        [...submissions.values()]
          .filter(({ userId, verdict }) => userId === ownerId && verdict === "accepted")
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1))
          .map(({ problemSlug, language, createdAt }) => ({ problemSlug, language, createdAt })),
      ),

    acceptedCode: (ownerId, slug) =>
      run(({ submissions }) =>
        [...submissions.values()]
          .filter(({ userId, problemSlug, verdict }) => userId === ownerId && problemSlug === slug && verdict === "accepted")
          .map(({ code }) => code),
      ),

    countSolvers: (scope) =>
      run((store) => {
        const people = Map.groupBy(accepted(store, scope.reads), ({ problemSlug }) => problemSlug);
        return new Map([...people].map(([slug, list]) => [slug, new Set(list.map(({ userId }) => userId)).size]));
      }),

    lastSolvers: (scope, slug, limit) =>
      run((store) => {
        const first = new Map<string, Date>();
        for (const { userId, problemSlug, createdAt } of accepted(store, scope.reads)) {
          const known = first.get(userId);
          if (problemSlug === slug && (!known || createdAt < known)) first.set(userId, createdAt);
        }
        return [...first]
          .map(([userId, solvedAt]) => ({ user: store.users.get(userId)!, solvedAt }))
          .filter(({ user }) => user.isPublic && user.status === "active")
          .sort((a, b) => b.solvedAt.getTime() - a.solvedAt.getTime() || (a.user.id < b.user.id ? -1 : 1))
          .slice(0, limit)
          .map(({ user: { username, displayName, isSample }, solvedAt }) => ({ username, displayName, isSample, solvedAt }));
      }),

    replaceSamples: (samples) =>
      run((store) => {
        removeWhere(store.submissions, ({ workspaceId }) => workspaceId === sampleWorkspace);
        for (const sample of samples) store.submissions.set(sample.id, { ...sample, workspaceId: sampleWorkspace });
      }),
  };
}

const accepted = (store: Store, workspaces: readonly string[]): SavedSubmission[] =>
  [...store.submissions.values()].filter(
    ({ workspaceId, verdict }) => workspaces.includes(workspaceId) && verdict === "accepted",
  );
