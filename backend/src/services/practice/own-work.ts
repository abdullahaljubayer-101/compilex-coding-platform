import { storableTextSchema, type draftListSchema, type Solution } from "@compilex/shared";
import type { z } from "zod";
import { AppError, fieldError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import type { ContentViews } from "../content/views.ts";
import { languagesOf } from "../judge/judge.ts";
import type { Limiter } from "../limiter.ts";

/** Drafts and bookmarks. Every method works with the rows of the person who asks and with no others. */
export interface OwnWorkService {
  drafts(scope: Scope, user: User, slug: string): Promise<z.infer<typeof draftListSchema>>;
  saveDraft(scope: Scope, user: User, slug: string, draft: Solution): Promise<void>;
  removeDraft(user: User, slug: string, language: Solution["language"]): Promise<void>;
  setBookmark(scope: Scope, user: User, slug: string, isMarked: boolean): Promise<void>;
}

interface Parts {
  content: ContentViews;
  repositories: Pick<Repositories, "drafts" | "bookmarks">;
  limiter: Limiter;
  clock: Clock;
}

export function createOwnWorkService({ content, repositories: { drafts, bookmarks }, limiter, clock }: Parts): OwnWorkService {
  const countSave = (user: User) => limiter.take(limits.savesPerUser, user.id);

  return {
    async drafts(scope, user, slug) {
      (await content.of(scope)).findProblem(slug);
      const found = await drafts.list(user.id, slug);
      return { drafts: found.map((draft) => ({ ...draft, updatedAt: draft.updatedAt.toISOString() })) };
    },

    async saveDraft(scope, user, slug, { language, code }) {
      // Without this, somebody could keep any number of texts under invented names.
      if (!languagesOf((await content.of(scope)).findProblem(slug)).includes(language)) {
        throw fieldError("language", "This problem does not offer this language.");
      }
      await countSave(user);
      await drafts.save(user.id, slug, { language, code, updatedAt: clock() });
    },

    async removeDraft(user, slug, language) {
      // Also for a problem that is hidden now, but not for a name that no database can hold.
      if (!storableTextSchema.safeParse(slug).success) throw new AppError("not_found", "This problem does not exist.");
      await countSave(user);
      await drafts.remove(user.id, slug, language);
    },

    async setBookmark(scope, user, slug, isMarked) {
      (await content.of(scope)).findProblem(slug);
      await countSave(user);
      if (isMarked) await bookmarks.add(user.id, "problem", slug, clock());
      else await bookmarks.remove(user.id, "problem", slug);
    },
  };
}
