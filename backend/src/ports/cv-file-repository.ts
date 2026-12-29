import type { Scope } from "./scope.ts";

/** What we know about an uploaded file. The file itself is in the file storage. */
export interface CvFile {
  id: string;
  ownerId: string;
  /** Random, so it says nothing about the person. */
  storageKey: string;
  name: string;
  size: number;
  sha256: string;
  createdAt: Date;
}

/**
 * A file that was let go belongs to nobody and is found nowhere. Its row stays until the storage has removed the file,
 * so nothing is forgotten when that fails.
 */
export interface CvFileRepository {
  create(scope: Scope, file: CvFile): Promise<void>;
  /** The newest first. */
  list(ownerId: string): Promise<CvFile[]>;
  /** The file of an application. Whoever asks must have checked that the reader may see it. */
  find(id: string): Promise<CvFile | null>;
  /** Of all files together, also those that the storage has not removed yet. */
  totalSize(): Promise<number>;
  /** False when it belongs to somebody else. */
  letGo(ownerId: string, id: string): Promise<boolean>;

  /** Files that belong to nobody any more, also those of deleted accounts and old demo visits. */
  listLetGo(limit: number): Promise<{ id: string; storageKey: string }[]>;
  /** Call it when the storage has removed them. */
  forget(ids: string[]): Promise<void>;
}
