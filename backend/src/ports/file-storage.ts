/** Private files. Nothing here has a public address: the API reads a file and checks who asks. */
export interface FileStorage {
  /** Replaces the file if the key is already used. */
  put(key: string, content: Uint8Array, contentType: string): Promise<void>;

  read(key: string): Promise<StoredFile | null>;

  /** Keys without a file are ignored, so a clean-up can safely run again. */
  remove(keys: string[]): Promise<void>;
}

export interface StoredFile {
  content: Uint8Array;
  contentType: string;
}
