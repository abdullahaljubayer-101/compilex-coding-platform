import type { ContentType } from "@compilex/shared";
import type { WorkspaceId } from "./scope.ts";

/** Changes of real admins. Everyone reads them, demo visitors too. */
export const everyonesContent: WorkspaceId = "everyone";

/**
 * What admins have changed in one problem, course, lesson or tutorial. The files keep the original, and this lies on
 * top of it.
 */
export interface ContentEdit {
  /** `everyonesContent`, or a demo visit. */
  workspaceId: WorkspaceId;
  type: ContentType;
  /** For a lesson with its course: "introduction-to-python.lists". */
  slug: string;
  /** `was` is the text of the file at the time of the change. When the file changes later, the edit no longer counts. */
  texts: Record<string, { was: string; now: string }>;
  isHidden: boolean;
  editedBy: string | null;
  updatedAt: Date;
}

export interface ContentEditRepository {
  list(workspaceIds: readonly WorkspaceId[]): Promise<ContentEdit[]>;

  /** `seen` is the time of the edit that the admin has read, or null for none. Returns false when it is another one now. */
  save(edit: ContentEdit, seen: Date | null): Promise<boolean>;

  /** Back to the original. Returns false like `save`. */
  remove(edit: Pick<ContentEdit, "workspaceId" | "type" | "slug">, seen: Date): Promise<boolean>;
}
