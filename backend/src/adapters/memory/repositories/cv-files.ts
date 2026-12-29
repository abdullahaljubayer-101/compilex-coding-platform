import type { CvFile, CvFileRepository } from "../../../ports/cv-file-repository.ts";
import { workspaceToWrite } from "../../../ports/scope.ts";
import { requireUser, type RunStep } from "../store.ts";

export function createMemoryCvFileRepository(run: RunStep): CvFileRepository {
  return {
    create: (scope, file) =>
      run((store) => {
        workspaceToWrite(scope);
        requireUser(store, file.ownerId);
        store.cvFiles.set(file.id, { ...file });
      }),

    list: (ownerId) =>
      run(({ cvFiles }) =>
        [...cvFiles.values()]
          .filter((file): file is CvFile => file.ownerId === ownerId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1))
          .map((file) => ({ ...file })),
      ),

    find: (id) =>
      run(({ cvFiles }) => {
        const file = cvFiles.get(id);
        return file && file.ownerId !== null ? { ...file, ownerId: file.ownerId } : null;
      }),

    totalSize: () => run(({ cvFiles }) => [...cvFiles.values()].reduce((sum, { size }) => sum + size, 0)),

    letGo: (ownerId, id) =>
      run(({ cvFiles, applications }) => {
        const file = cvFiles.get(id);
        if (!file || file.ownerId !== ownerId) return false;
        file.ownerId = null;
        for (const application of applications.values()) if (application.cvFileId === id) application.cvFileId = null;
        return true;
      }),

    listLetGo: (limit) =>
      run(({ cvFiles }) =>
        [...cvFiles.values()]
          .filter(({ ownerId }) => ownerId === null)
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
          .slice(0, limit)
          .map(({ id, storageKey }) => ({ id, storageKey })),
      ),

    forget: (ids) =>
      run(({ cvFiles }) => {
        for (const id of ids) if (cvFiles.get(id)?.ownerId === null) cvFiles.delete(id);
      }),
  };
}
