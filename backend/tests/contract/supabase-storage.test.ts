import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSupabaseFileStorage } from "../../src/adapters/supabase/file-storage.ts";
import { startGateway, storageServerUrl, testServerKey } from "../helpers/supabase-servers.ts";
import { describeFileStorage } from "./file-storage.contract.ts";

describe.skipIf(!storageServerUrl)("with a real file server", () => {
  let gateway: Awaited<ReturnType<typeof startGateway>>;
  beforeAll(async () => {
    gateway = await startGateway({ storage: storageServerUrl });
  });
  afterAll(() => gateway.close());

  const options = () => ({ url: gateway.url, secretKey: testServerKey });

  /** The way the person who deploys makes it: private, small files, only PDF files. The contract also saves other types. */
  async function createBucket(allowedMimeTypes = ["application/pdf", "text/plain"]) {
    const bucket = `test-${crypto.randomUUID()}`;
    const { error } = await createClient(gateway.url, testServerKey).storage.createBucket(bucket, {
      public: false,
      fileSizeLimit: 2 * 1024 * 1024,
      allowedMimeTypes,
    });
    if (error) throw error;
    return bucket;
  }

  describeFileStorage("Supabase Storage", async () => createSupabaseFileStorage(options(), await createBucket()));

  it("gives a file to nobody without the key", async () => {
    const bucket = await createBucket();
    const storage = createSupabaseFileStorage(options(), bucket);
    await storage.put("cv/one", new Uint8Array([1]), "application/pdf");
    for (const path of ["public", "authenticated"]) {
      const { ok } = await fetch(`${gateway.url}/storage/v1/object/${path}/${bucket}/cv/one`);
      expect([path, ok]).toEqual([path, false]);
    }
  });

  it("says that something is wrong when the bucket is missing, and not that the file is gone", async () => {
    const storage = createSupabaseFileStorage(options(), "no-such-bucket");
    await expect(storage.read("cv/one")).rejects.toThrow("could not read a file");
    await expect(storage.put("cv/one", new Uint8Array([1]), "application/pdf")).rejects.toThrow("could not save a file");
  });

  it("does not repeat the name of a file when something fails", async () => {
    const storage = createSupabaseFileStorage(options(), await createBucket(["application/pdf"]));
    await expect(storage.put("cv/secret-name", new Uint8Array([1]), "text/plain")).rejects.not.toThrow("secret-name");
  });
});
