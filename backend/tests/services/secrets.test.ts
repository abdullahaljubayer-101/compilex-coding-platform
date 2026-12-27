import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createSecrets, newCode } from "../../src/services/secrets.ts";

const keys = { hashKey: "a hash key for tests", encryptionKey: randomBytes(32) };

describe("secrets", () => {
  it("come back from encryption, look different each time, and break when someone changes them", () => {
    const { encrypt, decrypt } = createSecrets(keys);
    const sealed = encrypt("Nadia, নাদিয়া");
    expect(decrypt(sealed)).toBe("Nadia, নাদিয়া");
    expect(encrypt("Nadia, নাদিয়া")).not.toBe(sealed);

    const changed = Buffer.from(sealed, "base64url");
    changed[changed.length - 1]! ^= 1;
    expect(() => decrypt(changed.toString("base64url"))).toThrow();
    expect(() => createSecrets({ ...keys, encryptionKey: randomBytes(32) }).decrypt(sealed)).toThrow();
  });

  it("have a different hash for each use and each key", () => {
    const { hash } = createSecrets(keys);
    expect(hash("code", "a", "bc")).toBe(hash("code", "a", "bc"));
    const others = [hash("email", "a", "bc"), hash("code", "ab", "c"), createSecrets({ ...keys, hashKey: "b" }).hash("code", "a", "bc")];
    for (const other of others) expect(other).not.toBe(hash("code", "a", "bc"));
  });

  it("have codes of exactly 6 digits", () => {
    for (let count = 0; count < 2000; count++) expect(newCode()).toMatch(/^\d{6}$/);
  });
});
