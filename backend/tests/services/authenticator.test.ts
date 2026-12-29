import { describe, expect, it } from "vitest";
import { authenticatorUri, newRecoveryCodes, stepOfCode } from "../../src/services/account/authenticator.ts";

/** "12345678901234567890", the secret of the examples in RFC 6238. */
const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const at = (seconds: number) => new Date(seconds * 1000);

describe("the authenticator", () => {
  // The examples in the RFC have 8 digits, and 6 digits are the end of them.
  it.each([
    [59, "287082"],
    [1111111109, "081804"],
    [1234567890, "005924"],
    [2000000000, "279037"],
  ])("follows the standard at %i seconds", (seconds, code) => {
    expect(stepOfCode(secret, code, at(seconds))).toBe(Math.floor(seconds / 30));
  });

  it("accepts the code before and after, and names the step it belongs to", () => {
    const step = Math.floor(1234567890 / 30);
    expect(stepOfCode(secret, "005924", at((step + 1) * 30))).toBe(step);
    expect(stepOfCode(secret, "005924", at((step - 1) * 30))).toBe(step);
    expect(stepOfCode(secret, "005924", at((step + 2) * 30))).toBeNull();
    expect(stepOfCode(secret, "005925", at(step * 30))).toBeNull();
  });

  it("writes an address that every app can read", () => {
    const uri = new URL(authenticatorUri(secret, "nadia+test@example.com"));
    expect(uri.protocol).toBe("otpauth:");
    expect(decodeURIComponent(uri.pathname)).toContain("CompileX:nadia+test@example.com");
    expect(Object.fromEntries(uri.searchParams)).toMatchObject({ secret, issuer: "CompileX", digits: "6", period: "30" });
  });

  it("makes 8 different recovery codes without letters that look alike", () => {
    const codes = newRecoveryCodes();
    expect(new Set(codes).size).toBe(8);
    for (const code of codes) expect(code).toMatch(/^[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
  });
});
