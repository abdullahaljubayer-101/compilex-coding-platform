import type { draftListSchema, Solution } from "@compilex/shared";
import type { z } from "zod";
import { fieldError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { User } from "../../ports/user-repository.ts";
import { languagesOf } from "../judge/judge.ts";
import type { Limiter } from "../limiter.ts";
import type { Catalog } from "./catalog.ts";

/** Drafts and bookmarks. Every method works with the rows of the person who asks and with no others. */
export interface OwnWorkService {
  drafts(user: User, slug: string): Promise<z.infer<typeof draftListSchema>>;
  saveDraft(user: User, slug: string, draft: Solution): Promise<void>;
  removeDraft(user: User, slug: string, language: Solution["language"]): Promise<void>;
  setBookmark(user: User, slug: string, isMarked: boolean): Promise<void>;
}

interface Parts {
  catalog: Catalog;
  repositories: Pick<Repositories, "drafts" | "bookmarks">;
  limiter: Limiter;
  clock: Clock;
}

export function createOwnWorkService({ catalog, repositories: { drafts, bookmarks }, limiter, clock }: Parts): OwnWorkService {
  const countSave = (user: User) => limiter.take(limits.savesPerUser, user.id);

  return {
    async drafts(user, slug) {
      catalog.find(slug);
      const found = await drafts.list(user.id, slug);
      return { drafts: found.map((draft) => ({ ...draft, updatedAt: draft.updatedAt.toISOString() })) };
    },

    async saveDraft(user, slug, { language, code }) {
      // Without this, somebody could keep any number of texts under invented names.
      if (!languagesOf(catalog.find(slug)).includes(language)) {
        throw fieldError("language", "This problem does not offer this language.");
      }
      await countSave(user);
      await drafts.save(user.id, slug, { language, code, updatedAt: clock() });
    },

    async removeDraft(user, slug, language) {
      await countSave(user);
      await drafts.remove(user.id, slug, language);
    },

    async setBookmark(user, slug, isMarked) {
      catalog.find(slug);
      await countSave(user);
      if (isMarked) await bookmarks.add(user.id, "problem", slug, clock());
      else await bookmarks.remove(user.id, "problem", slug);
    },
  };
}
