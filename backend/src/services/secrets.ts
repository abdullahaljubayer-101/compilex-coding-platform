import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export interface SecretKeys {
  /** Makes hashes that nobody can calculate without it. */
  hashKey: string;
  /** 32 bytes. */
  encryptionKey: Buffer;
}

export interface Secrets {
  /** A hash of something that could be guessed, like a code or an email address. `kind` keeps the uses apart. */
  readonly hash: (kind: string, ...parts: string[]) => string;
  readonly encrypt: (text: string) => string;
  /** Throws when the text was changed or belongs to another key. */
  readonly decrypt: (sealed: string) => string;
}

export function createSecrets({ hashKey, encryptionKey }: SecretKeys): Secrets {
  return {
    hash: (kind, ...parts) => createHmac("sha256", hashKey).update(JSON.stringify([kind, ...parts])).digest("hex"),

    encrypt(text) {
      const nonce = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", encryptionKey, nonce);
      const content = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
      return Buffer.concat([nonce, cipher.getAuthTag(), content]).toString("base64url");
    },

    decrypt(sealed) {
      const bytes = Buffer.from(sealed, "base64url");
      const decipher = createDecipheriv("aes-256-gcm", encryptionKey, bytes.subarray(0, 12), { authTagLength: 16 });
      decipher.setAuthTag(bytes.subarray(12, 28));
      return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8");
    },
  };
}

/** 256 random bits, so nobody can guess it and a plain hash is enough to store it. */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const newCode = () => String(randomInt(1_000_000)).padStart(6, "0");

/** Takes the same time wherever the difference is. */
export function isSame(a: string, b: string): boolean {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
}
