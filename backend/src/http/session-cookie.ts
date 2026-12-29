import type { CookieOptions, Request, Response } from "express";
import type { OpenSession } from "../services/sessions.ts";

export interface CookieJar {
  read(): string | null;
  set(session: OpenSession): void;
  clear(): void;
}

/**
 * The browser keeps the cookie away from JavaScript and does not send it with posts from other sites.
 * The prefix `__Host-` makes sure that no other address, not even a subdomain, can set it. It needs https.
 */
export function createCookieJar(name: string, isSecure: boolean) {
  const fullName = isSecure ? `__Host-${name}` : name;
  const options: CookieOptions = { httpOnly: true, secure: isSecure, sameSite: "lax", path: "/" };

  return (request: Request, response: Response): CookieJar => ({
    read: () => readCookie(request, fullName),
    set: ({ token, expiresAt }) => void response.cookie(fullName, token, { ...options, expires: expiresAt }),
    clear: () => void response.clearCookie(fullName, options),
  });
}

function readCookie(request: Request, name: string): string | null {
  const parts = request.headers.cookie?.split(";").map((part) => part.trim()) ?? [];
  return parts.find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1) || null;
}
