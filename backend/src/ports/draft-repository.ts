import type { Answer } from "@compilex/shared";

/** Code that somebody has not handed in yet. One for each person, problem and language. */
export interface Draft {
  language: Answer["language"];
  code: string;
  updatedAt: Date;
}

/** Nobody but the owner ever reads a draft, so there is no scope, only the person of the session. */
export interface DraftRepository {
  list(userId: string, problemSlug: string): Promise<Draft[]>;
  /** The size in bytes of all drafts of a person but this one. */
  sizeOfOthers(userId: string, problemSlug: string, language: Draft["language"]): Promise<number>;
  save(userId: string, problemSlug: string, draft: Draft): Promise<void>;
  remove(userId: string, problemSlug: string, language: Draft["language"]): Promise<void>;
}
