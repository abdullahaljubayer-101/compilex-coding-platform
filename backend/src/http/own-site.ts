import type { Request } from "express";
import { AppError } from "../app-error.ts";

/** A form on another site cannot send this header, and a script there may not without our permission. */
export const ownSiteHeader = "x-compilex";

/**
 * Stops another site from changing something in the name of a signed-in person.
 * The cookie rule `SameSite=Lax` already helps. This also covers old browsers and the sign-in itself.
 */
export function requireOwnSite(request: Request): void {
  const { origin, host } = request.headers;
  const isOwnOrigin = origin === undefined || URL.parse(origin)?.host === host;
  if (request.headers[ownSiteHeader] !== "1" || !isOwnOrigin) {
    throw new AppError("not_allowed", "This request did not come from CompileX.");
  }
}
