import { randomBytes } from "node:crypto";
import { onTestFinished } from "vitest";
import { createMemoryAuthProvider, type MemoryLogin } from "../../src/adapters/memory/auth-provider.ts";
import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { createMemoryFileStorage } from "../../src/adapters/memory/file-storage.ts";
import { createMemoryEmailSender } from "../../src/adapters/memory/email-sender.ts";
import { createRouter } from "../../src/http/router.ts";
import type { Route } from "../../src/http/route.ts";
import { createRoutes } from "../../src/http/routes/index.ts";
import { createCookieJar } from "../../src/http/session-cookie.ts";
import type { AuthProvider } from "../../src/ports/auth-provider.ts";
import type { Database } from "../../src/ports/database.ts";
import type { FileStorage } from "../../src/ports/file-storage.ts";
import type { Session } from "../../src/ports/session-repository.ts";
import type { NewUser, User } from "../../src/ports/user-repository.ts";
import type { Scope } from "../../src/ports/scope.ts";
import { createServices } from "../../src/services/index.ts";
import { aUser, demoScope, realScope } from "./people.ts";
import { startApp } from "./start-app.ts";
import { createTestAi } from "./test-ai.ts";
import { createTestCodeRunner } from "./test-code-runner.ts";

export type Site = Awaited<ReturnType<typeof startSite>>;

export const cronSecret = "only-for-tests-0123456789";

interface SiteOptions {
  database?: Database;
  auth?: AuthProvider;
  fileStorage?: FileStorage;
  /** Logins that another app has made in the shared list. */
  logins?: MemoryLogin[];
  extraRoutes?: Route[];
  /** The names of the AI companies. None means that nobody has set up a key. */
  aiCompanies?: string[];
  /** Our own limits of questions a day to these companies. */
  aiPerDay?: Record<string, number>;
  healthTimeoutMs?: number;
  waitForMachineMs?: number;
}

/** The whole API with adapters that live in memory, a clock that the test moves, and browsers that keep cookies. */
export async function startSite(options: SiteOptions = {}) {
  const { database = createMemoryDatabase(), fileStorage = createMemoryFileStorage(), logins, extraRoutes = [], healthTimeoutMs = 5_000 } = options;
  const auth = options.auth ?? createMemoryAuthProvider(logins);
  let now = new Date("2027-01-10T06:00:00.000Z");
  const clock = () => now;
  const emailSender = createMemoryEmailSender();
  const judge = createTestCodeRunner();
  const ai = createTestAi(options.aiCompanies, options.aiPerDay);
  const background: Promise<unknown>[] = [];
  const services = createServices(
    {
      ...{ database, auth, emailSender, clock, fileStorage, codeRunner: judge.codeRunner, aiProviders: ai.providers },
      runInBackground: (_name, work) => void background.push(work()),
    },
    {
      siteUrl: "https://compilex.example.com",
      keys: { hashKey: "only for tests", encryptionKey: randomBytes(32) },
      testSeed: "only for tests",
      healthTimeoutMs,
      waitForMachineMs: options.waitForMachineMs ?? 50,
    },
  );
  const routes = [...createRoutes(services), ...extraRoutes];
  const router = createRouter(routes, {
    sessions: services.sessions,
    sessionCookie: createCookieJar("compilex", true),
    visitCookie: createCookieJar("compilex-visit", true),
    cronSecret,
    trustsAddressHeader: true,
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

  /** Everything that was sent to one address so far. */
  async function mailbox(address: string) {
    await Promise.all(background);
    return emailSender.sent.filter(({ to }) => to === address);
  }

  return {
    database,
    auth,
    fileStorage,
    /** Waits until everything is done that nobody waits for. */
    settle: () => Promise.all(background),
    judge,
    ai,
    mailbox,
    /** The code of the newest email, as a person would read it. */
    async readCode(address: string) {
      const code = (await mailbox(address)).at(-1)?.text.match(/^\d{6}$/m)?.[0];
      if (!code) throw new Error(`No code arrived at ${address}`);
      return code;
    },
    services,
    routes,
    log,
    openBrowser: (ip?: string) => createBrowser(call, ip),
    now: clock,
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
      ...(body !== undefined && { body: body instanceof Uint8Array ? body.slice() : JSON.stringify(body) }),
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair = ""] = line.split(";");
      const [name = "", value = ""] = pair.split("=");
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    if (response.headers.get("Content-Type") === "application/pdf") {
      return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) };
    }
    const text = await response.text();
    // Events come as one JSON object on each line.
    const areEvents = response.headers.get("Content-Type")?.startsWith("application/x-ndjson");
    const json = areEvents ? `[${text.trimEnd().replaceAll("\n", ",")}]` : text;
    const isJson = areEvents || response.headers.get("Content-Type")?.startsWith("application/json");
    return { status: response.status, headers: response.headers, body: json && isJson ? JSON.parse(json) : text || null };
  }

  return {
    get: (path: string, headers?: Record<string, string>) => send("GET", path, undefined, headers),
    post: (path: string, body: unknown = {}, headers?: Record<string, string>) => send("POST", path, body, headers),
    patch: (path: string, body: unknown) => send("PATCH", path, body),
    put: (path: string, body: unknown) => send("PUT", path, body),
    delete: (path: string, body: unknown = {}) => send("DELETE", path, body),
    send,
    upload: (content: Uint8Array, name = "my-cv.pdf", type = "application/pdf") =>
      send("POST", "/me/cvs", content, { "Content-Type": type, "X-File-Name": encodeURIComponent(name) }),
    cookies,
    setCookie: (name: string, value: string) => void cookies.set(name, value),
  };
}

/** Each browser comes from another address, so the limits of one test do not reach the next one. */
const randomIp = () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 200) + 1).join(".");
