import express, { Router, type Request, type Response } from "express";
import { AppError } from "../app-error.ts";
import {
  isAllowed,
  isOnlyForRealAccounts,
  kindOf,
  needsTwoStepFirst,
  type Action,
} from "../policies/permissions.ts";
import { scopeOf } from "../policies/scope.ts";
import { isSame } from "../services/secrets.ts";
import type { SessionService } from "../services/sessions.ts";
import { eventLines } from "./middleware/errors.ts";
import { requireOwnSite } from "./own-site.ts";
import { clientAddress, countryOf, deviceLabel } from "./request-info.ts";
import { cronJob, Download, Page, type Caller, type Route } from "./route.ts";
import type { createCookieJar } from "./session-cookie.ts";

export interface RouterOptions {
  sessions: SessionService;
  sessionCookie: ReturnType<typeof createCookieJar>;
  visitCookie: ReturnType<typeof createCookieJar>;
  /** Without it, the routes for the scheduler stay closed. */
  cronSecret: string | undefined;
  /** Whether the headers with the address and the country of the visitor can be believed. */
  trustsAddressHeader: boolean;
}

/** Turns the list of routes into an Express router. Every request passes the same checks in the same order. */
export function createRouter(routes: Route[], options: RouterOptions): Router {
  const { sessions, sessionCookie, visitCookie, cronSecret, trustsAddressHeader } = options;
  const router = Router();

  for (const route of routes) {
    router[route.method](route.path, async (request: Request, response: Response) => {
      if (route.method !== "get") requireOwnSite(request);
      const cookie = sessionCookie(request, response);
      if (route.allow === cronJob) requireCronSecret(request, cronSecret);
      const caller = await identify(request, cookie.read());
      if (route.allow !== cronJob) requirePermission(caller, route.allow);

      const forgetSession = async () => {
        const token = cookie.read();
        if (token) await sessions.end(token);
      };
      const file = await readUpload(request, response, route.upload);
      const answer = route.handle({
        body: route.body?.parse(request.body ?? {}),
        query: route.query?.parse(request.query),
        params: request.params as Record<string, string>,
        file,
        caller,
        visitCookie: visitCookie(request, response),
        async endSession() {
          await forgetSession();
          cookie.clear();
        },
        async startSession(session) {
          await forgetSession();
          cookie.set(session);
        },
      });
      if (Symbol.asyncIterator in answer) return sendEvents(response, answer);
      const result = await answer;
      if (result instanceof Download) sendFile(response, result);
      else if (result instanceof Page) response.type(result.type).send(result.content);
      else if (result) response.json(result);
      else response.status(204).end();
    });
  }
  return router;

  async function identify(request: Request, token: string | null): Promise<Caller> {
    const visitor = {
      ip: clientAddress(request, trustsAddressHeader),
      deviceLabel: deviceLabel(request),
      country: countryOf(request, trustsAddressHeader),
    };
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

/** The name comes in a header of its own, because it can hold letters that a header normally cannot. */
export const fileNameHeader = "x-file-name";

async function readUpload(request: Request, response: Response, upload: Route["upload"]) {
  if (!upload) return { name: "", content: new Uint8Array() };
  const read = express.raw({ type: upload.type, limit: upload.maxBytes });
  await new Promise<void>((resolve, reject) => {
    read(request, response, (error?: unknown) => (error instanceof Error ? reject(error) : resolve()));
  });
  const body = request.body as unknown;
  return { name: decode(request.headers[fileNameHeader]), content: Buffer.isBuffer(body) ? body : new Uint8Array() };
}

function decode(name: string | string[] | undefined): string {
  try {
    return decodeURIComponent(String(name ?? ""));
  } catch {
    return "";
  }
}

function sendFile(response: Response, { name, type, content }: Download): void {
  response.attachment(name).type(type).send(Buffer.from(content));
}

/** Sends each event as soon as it is there. What fails before the first one gets a normal error answer. */
async function sendEvents(response: Response, events: AsyncIterable<object>): Promise<void> {
  for await (const event of events) {
    // Leaving the loop also ends the work behind it, so nothing waits in line for a visitor who has left.
    if (response.destroyed) return;
    if (!response.headersSent) response.type(eventLines);
    response.write(`${JSON.stringify(event)}\n`);
  }
  response.end();
}

/** Vercel sends the secret with each scheduled call. Everyone else learns nothing about these routes. */
function requireCronSecret(request: Request, secret: string | undefined): void {
  if (!secret || !isSame(request.headers.authorization ?? "", `Bearer ${secret}`)) {
    throw new AppError("not_found", "This address does not exist.");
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
