import type { ContentEdit, ContentEditRepository } from "../../../ports/content-edit-repository.ts";
import { keyOf, requireUser, type RunStep, type Store } from "../store.ts";

export function createMemoryContentEditRepository(run: RunStep): ContentEditRepository {
  const keyOfEdit = ({ workspaceId, type, slug }: Pick<ContentEdit, "workspaceId" | "type" | "slug">) => keyOf(workspaceId, type, slug);
  const isAsSeen = ({ contentEdits }: Store, key: string, seen: Date | null) =>
    (contentEdits.get(key)?.updatedAt.getTime() ?? null) === (seen?.getTime() ?? null);

  return {
    list: (workspaceIds) =>
      run(({ contentEdits }) =>
        [...contentEdits]
          .filter(([, { workspaceId }]) => workspaceIds.includes(workspaceId))
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .map(([, edit]) => structuredClone(edit)),
      ),

    save: (edit, seen) =>
      run((store) => {
        if (edit.editedBy) requireUser(store, edit.editedBy);
        if (!isAsSeen(store, keyOfEdit(edit), seen)) return false;
        store.contentEdits.set(keyOfEdit(edit), structuredClone(edit));
        return true;
      }),

    remove: (edit, seen) =>
      run((store) => isAsSeen(store, keyOfEdit(edit), seen) && store.contentEdits.delete(keyOfEdit(edit))),
  };
}
