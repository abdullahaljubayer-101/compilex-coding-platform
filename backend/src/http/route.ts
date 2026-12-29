import type { z } from "zod";
import type { Action, CallerKind } from "../policies/permissions.ts";
import type { Scope } from "../ports/scope.ts";
import type { CurrentSession, OpenSession } from "../services/sessions.ts";
import type { CookieJar } from "./session-cookie.ts";

/** For routes that no visitor may call, only the scheduler with its secret. */
export const cronJob = "cron job";

export interface Caller {
  kind: CallerKind;
  scope: Scope;
  /** Null for signed-out visitors only. */
  current: CurrentSession | null;
  ip: string;
  deviceLabel: string;
  /** Two capital letters, like "BD". Null when nobody knows it. */
  country: string | null;
}

export interface RouteContext<Body, Query> {
  body: Body;
  query: Query;
  params: Record<string, string>;
  /** For routes with `upload`. */
  file: { name: string; content: Uint8Array };
  caller: Caller;
  /** Puts a new session into the cookie and ends the one that was there. */
  readonly startSession: (session: OpenSession) => Promise<void>;
  readonly endSession: () => Promise<void>;
  /** Remembers the demo visit of this browser, also after leaving the demo. */
  readonly visitCookie: CookieJar;
}

/** Something that the browser shows. Only for texts of our own. */
export class Page {
  readonly type: "text/html" | "text/css";
  readonly content: string;

  constructor(type: Page["type"], content: string) {
    [this.type, this.content] = [type, content];
  }
}

/** A file that the browser saves. It is never opened as a page of this site, whatever is in it. */
export class Download {
  readonly name: string;
  readonly type: string;
  readonly content: string | Uint8Array;

  constructor(name: string, type: string, content: string | Uint8Array) {
    [this.name, this.type, this.content] = [name, type, content];
  }
}

type Answer = Promise<object | void> | AsyncIterable<object>;

export interface Route {
  method: "get" | "post" | "put" | "patch" | "delete";
  /** Below /api. */
  path: string;
  /** One sentence for the reference at /api/docs. */
  about: string;
  /** Checked before anything else. Without it, a route cannot be written. */
  allow: Action | typeof cronJob;
  body?: z.ZodType;
  query?: z.ZodType;
  /** The body is one file of this type. It is read only after the caller was checked. */
  upload?: { type: string; maxBytes: number };
  /** What comes back, for the reference: JSON, the result at the end of the events, or a file of this type. */
  answer?: z.ZodType;
  events?: z.ZodType;
  sends?: string;
  /** The result is the answer as JSON. Without a result, the answer is empty. A `Download` or a `Page` is a file. Events are sent one by one, as lines. */
  handle(context: RouteContext<unknown, unknown>): Answer;
}

interface TypedRoute<Body extends z.ZodType, Query extends z.ZodType> extends Omit<Route, "handle"> {
  body?: Body;
  query?: Query;
  handle(context: RouteContext<z.infer<Body>, z.infer<Query>>): Answer;
}

/** Gives `handle` the types of its schemas. */
export function route<Body extends z.ZodType = z.ZodUndefined, Query extends z.ZodType = z.ZodUndefined>(
  definition: TypedRoute<Body, Query>,
): Route {
  return definition;
}

/** Who looks at the page. Before the second step of a sign-in, that is a stranger. */
export const readerOf = ({ kind, current }: Caller) => (kind === "half_signed_in" ? null : (current?.user ?? null));

/** Who pays for running code. */
export const runnerOf = (caller: Caller) => ({ user: sessionOf(caller).user, ip: caller.ip });

/** For routes whose action needs a session, so the check can never be forgotten silently. */
export function sessionOf({ current }: Caller): CurrentSession {
  if (!current) throw new Error("This route must not be open for signed-out visitors");
  return current;
}
