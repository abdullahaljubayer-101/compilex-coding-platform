import { Router, type Request, type Response } from "express";
import { AppError } from "../app-error.ts";
import {
  isAllowed,
  isOnlyForRealAccounts,
  kindOf,
  needsTwoStepFirst,
  type Action,
} from "../policies/permissions.ts";
import { scopeOf } from "../policies/scope.ts";
import type { SessionService } from "../services/sessions.ts";
import { requireOwnSite } from "./own-site.ts";
import { clientAddress, deviceLabel } from "./request-info.ts";
import type { Caller, Route } from "./route.ts";
import type { createCookieJar } from "./session-cookie.ts";

export interface RouterOptions {
  sessions: SessionService;
  sessionCookie: ReturnType<typeof createCookieJar>;
  isOnVercel: boolean;
}

/** Turns the list of routes into an Express router. Every request passes the same checks in the same order. */
export function createRouter(routes: Route[], { sessions, sessionCookie, isOnVercel }: RouterOptions): Router {
  const router = Router();

  for (const route of routes) {
    router[route.method](route.path, async (request: Request, response: Response) => {
      if (route.method !== "get") requireOwnSite(request);
      const cookie = sessionCookie(request, response);
      const caller = await identify(request, cookie.read());
      requirePermission(caller, route.allow);

      const forgetSession = async () => {
        const token = cookie.read();
        if (token) await sessions.end(token);
      };
      const result = await route.handle({
        body: route.body?.parse(request.body ?? {}),
        query: route.query?.parse(request.query),
        params: request.params as Record<string, string>,
        caller,
        async endSession() {
          await forgetSession();
          cookie.clear();
        },
        async startSession(session) {
          await forgetSession();
          cookie.set(session);
        },
      });
      if (result) response.json(result);
      else response.status(204).end();
    });
  }
  return router;

  async function identify(request: Request, token: string | null): Promise<Caller> {
    const visitor = { ip: clientAddress(request, isOnVercel), deviceLabel: deviceLabel(request) };
    const current = token ? await sessions.read(token) : null;
    if (!current) return { ...visitor, kind: "signed_out", scope: scopeOf(null), current: null };

    // Until the second step is done, the caller is a stranger who may see what everyone sees.
    const isActive = current.session.state === "active";
    return {
      ...visitor,
      kind: isActive ? kindOf(current.user) : "half_signed_in",
      scope: scopeOf(isActive ? current.user : null),
      current,
    };
  }
}

function requirePermission({ kind, current }: Caller, action: Action): void {
  if (isAllowed(kind, action)) {
    if (!needsTwoStepFirst(kind, action, current?.hasTwoStep ?? false)) return;
    throw new AppError("two_step_needed", "Turn on two-step sign-in in your settings to open the admin area.");
  }
  if (kind === "signed_out") throw new AppError("sign_in_needed", "Please sign in or try the demo.");
  if (kind === "half_signed_in") throw new AppError("second_step_needed", "Please finish the sign-in first.");
  if (isOnlyForRealAccounts(kind, action)) {
    throw new AppError("demo_limited", "Demo accounts have no password, so this cannot be saved here.");
  }
  throw new AppError("not_allowed", "Your account cannot do this.");
}
