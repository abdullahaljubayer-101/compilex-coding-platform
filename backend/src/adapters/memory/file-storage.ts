import type { FileStorage, StoredFile } from "../../ports/file-storage.ts";

export function createMemoryFileStorage(): FileStorage {
  const files = new Map<string, StoredFile>();

  return {
    put(key, content, contentType) {
      files.set(key, { content: content.slice(), contentType });
      return Promise.resolve();
    },
    read(key) {
      const file = files.get(key);
      return Promise.resolve(file ? { ...file, content: file.content.slice() } : null);
    },
    remove(keys) {
      for (const key of keys) files.delete(key);
      return Promise.resolve();
    },
  };
}
