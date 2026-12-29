import { storableTextSchema, type draftListSchema, type Solution } from "@compilex/shared";
import type { z } from "zod";
import { AppError, fieldError } from "../../app-error.ts";
import { draftLimits, limits } from "../../policies/limits.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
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
  database: Database;
  limiter: Limiter;
  clock: Clock;
}

export function createOwnWorkService({ content, database, limiter, clock }: Parts): OwnWorkService {
  const { drafts, bookmarks } = database.repositories;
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
      const most = isDemoUser(user) ? draftLimits.perDemoUser : draftLimits.perUser;
      await database.transaction(async (repositories) => {
        // Many requests at the same moment wait for each other, so none can slip past the limit.
        await repositories.users.lock(user.id);
        if ((await repositories.drafts.sizeOfOthers(user.id, slug, language)) + Buffer.byteLength(code) > most) {
          throw new AppError("too_large", "Your drafts for all problems together are too large to be saved. This one stays in this tab.");
        }
        await repositories.drafts.save(user.id, slug, { language, code, updatedAt: clock() });
      });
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
