import type { DraftRepository } from "../../../ports/draft-repository.ts";
import { keyOf, requireUser, type RunStep } from "../store.ts";

export function createMemoryDraftRepository(run: RunStep): DraftRepository {
  return {
    list: (ownerId, slug) =>
      run(({ drafts }) =>
        [...drafts.values()]
          .filter(({ userId, problemSlug }) => userId === ownerId && problemSlug === slug)
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .map(({ language, code, updatedAt }) => ({ language, code, updatedAt })),
      ),

    save: (userId, problemSlug, draft) =>
      run((store) => {
        requireUser(store, userId);
        store.drafts.set(keyOf(userId, problemSlug, draft.language), { ...draft, userId, problemSlug });
      }),

    remove: (userId, problemSlug, language) =>
      run(({ drafts }) => {
        drafts.delete(keyOf(userId, problemSlug, language));
      }),
  };
}
