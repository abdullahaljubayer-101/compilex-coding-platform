import { createClient } from "@supabase/supabase-js";
import type { FileStorage } from "../../ports/file-storage.ts";
import type { SupabaseOptions } from "./auth-provider.ts";

/** What the library gives back. It does not export the type. */
type StorageError = Error & { status?: number | undefined; statusCode?: string | undefined };

/** Keeps files in one private bucket. The bucket must exist, because it belongs to the settings of the shared project. */
export function createSupabaseFileStorage({ url, secretKey }: SupabaseOptions, bucket: string): FileStorage {
  const files = createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } }).storage.from(bucket);

  return {
    async put(key, content, contentType) {
      const { error } = await files.upload(key, content, { contentType, upsert: true });
      if (error) throw failure("save a file", error);
    },

    async read(key) {
      const { data, error } = await files.download(key);
      if (error) {
        if (isMissing(error)) return null;
        throw failure("read a file", error);
      }
      return { content: new Uint8Array(await data.arrayBuffer()), contentType: data.type };
    },

    async remove(keys) {
      if (keys.length === 0) return;
      const { error } = await files.remove(keys);
      if (error) throw failure("remove files", error);
    },
  };
}

const isMissing = ({ statusCode, message }: StorageError) => statusCode === "404" && message === "Object not found";

/** Without the message of the service, which could repeat the name of a file. */
const failure = (step: string, { name, status, statusCode }: StorageError) =>
  new Error(`Supabase Storage could not ${step} (${name}, status ${statusCode ?? status ?? "none"})`);
