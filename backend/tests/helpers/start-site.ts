import { onTestFinished } from "vitest";
import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { createRouter } from "../../src/http/router.ts";
import type { Route } from "../../src/http/route.ts";
import { createRoutes } from "../../src/http/routes/index.ts";
import { createCookieJar } from "../../src/http/session-cookie.ts";
import type { Session } from "../../src/ports/session-repository.ts";
import type { NewUser, User } from "../../src/ports/user-repository.ts";
import type { Scope } from "../../src/ports/scope.ts";
import { createServices } from "../../src/services/index.ts";
import { aUser, demoScope, realScope } from "./people.ts";
import { startApp } from "./start-app.ts";

export type Site = Awaited<ReturnType<typeof startSite>>;

/** The whole API with adapters that live in memory, a clock that the test moves, and browsers that keep cookies. */
export async function startSite({ database = createMemoryDatabase(), extraRoutes = [] as Route[], healthTimeoutMs = 5_000 } = {}) {
  let now = new Date("2027-01-10T06:00:00.000Z");
  const clock = () => now;
  const services = createServices({ database, clock, healthTimeoutMs });
  const routes = [...createRoutes(services), ...extraRoutes];
  const router = createRouter(routes, {
    sessions: services.sessions,
    sessionCookie: createCookieJar("compilex", true),
    isOnVercel: true,
  });
  const { call, log } = await startApp([router]);
  onTestFinished(() => database.close());

  /** Signs a person in without a password, for tests that are about something else. */
  async function enterAs(browser: Browser, user: User, state: Session["state"] = "active") {
    const { token } = await services.sessions.open(user, { state, deviceLabel: "Test browser" });
    browser.setCookie("__Host-compilex", token);
  }

  async function addUser(changes: Partial<NewUser> = {}, scope: Scope = realScope): Promise<User> {
    const user = aUser({ authSubject: scope === realScope ? crypto.randomUUID() : null, ...changes });
    await database.repositories.users.create(scope, user);
    return (await database.repositories.users.find(scope, user.id))!;
  }

  return {
    database,
    services,
    routes,
    log,
    openBrowser: () => createBrowser(call),
    passTime(minutes: number) {
      now = new Date(now.getTime() + minutes * 60_000);
    },
    enterAs,
    addUser,
    addDemoUser: (visitId: string, changes: Partial<NewUser> = {}) => addUser(changes, demoScope(visitId)),
  };
}

export type Browser = ReturnType<typeof createBrowser>;

/** Keeps cookies like a real browser and sends what our own pages send. */
function createBrowser(call: (path: string, init?: RequestInit) => Promise<Response>, ip = randomIp()) {
  const cookies = new Map<string, string>();

  async function send(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const response = await call(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-CompileX": "1",
        "X-Real-Ip": ip,
        Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
        ...headers,
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair = ""] = line.split(";");
      const [name = "", value = ""] = pair.split("=");
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    const text = await response.text();
    return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
  }

  return {
    get: (path: string, headers?: Record<string, string>) => send("GET", path, undefined, headers),
    post: (path: string, body: unknown = {}, headers?: Record<string, string>) => send("POST", path, body, headers),
    patch: (path: string, body: unknown) => send("PATCH", path, body),
    delete: (path: string, body: unknown = {}) => send("DELETE", path, body),
    send,
    cookies,
    setCookie: (name: string, value: string) => void cookies.set(name, value),
  };
}

/** Each browser comes from another address, so the limits of one test do not reach the next one. */
const randomIp = () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 200) + 1).join(".");
