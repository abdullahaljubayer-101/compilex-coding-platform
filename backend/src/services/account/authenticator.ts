import { randomInt } from "node:crypto";
import { Secret, TOTP } from "otpauth";

/** The standard of all authenticator apps: 6 digits that change every 30 seconds (RFC 6238). */
const period = 30;
const issuer = "CompileX";

export const newAuthenticatorSecret = () => new Secret({ size: 20 }).base32;

/** What the QR code holds. */
export const authenticatorUri = (secret: string, email: string) => totp(secret, email).toString();

/**
 * Returns the 30-second step that a code belongs to, or null when it is wrong.
 * One step before and after is fine, because clocks differ and people type slowly.
 */
export function stepOfCode(secret: string, code: string, now: Date): number | null {
  const difference = totp(secret).validate({ token: code, timestamp: now.getTime(), window: 1 });
  return difference === null ? null : Math.floor(now.getTime() / 1000 / period) + difference;
}

function totp(secret: string, label = "account"): TOTP {
  return new TOTP({ issuer, label, algorithm: "SHA1", digits: 6, period, secret: Secret.fromBase32(secret) });
}

/** Without 0, O, 1, I and L, which look alike on paper. */
const letters = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** 8 codes like "7KQ2M-X4TPD", each with more than 49 random bits. */
export function newRecoveryCodes(): string[] {
  const part = () => Array.from({ length: 5 }, () => letters[randomInt(letters.length)]).join("");
  return Array.from({ length: 8 }, () => `${part()}-${part()}`);
}
