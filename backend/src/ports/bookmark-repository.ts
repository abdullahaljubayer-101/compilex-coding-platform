/** Courses and tutorials will follow. */
export type BookmarkType = "problem";

/** Nobody but the owner ever sees a bookmark, so there is no scope, only the person of the session. */
export interface BookmarkRepository {
  /** The ids of everything that is marked, the newest first. */
  list(userId: string, type: BookmarkType): Promise<string[]>;
  /** Marking something twice changes nothing. */
  add(userId: string, type: BookmarkType, id: string, createdAt: Date): Promise<void>;
  remove(userId: string, type: BookmarkType, id: string): Promise<void>;
}
