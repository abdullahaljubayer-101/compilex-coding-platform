import { errorBodySchema } from "@compilex/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createKyselyForPool, createPool } from "../../src/adapters/postgres/connection.ts";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Database } from "../../src/ports/database.ts";
import { startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { aPdf } from "../helpers/jobs.ts";
import { createPreparedDatabase, testServerUrl } from "../helpers/real-postgres.ts";
import type { Browser } from "../helpers/start-site.ts";

const uuid = "0b7c1f0e-7d52-4a57-9c2f-3f6f6a0d1c11";
const now = "2027-01-10T06:00:00.000Z";

/** What somebody can put in place of an id or a name, as it stands in the address. */
const strangeNames = [
  ...["%00", "%ED%A0%80", "%", "%ZZ", "..%2f..%2fetc%2fpasswd", "'%20or%201=1--", "%F0%9F%98%80", "__proto__", "constructor", "null", "-1", "1e999"],
  ...[uuid, uuid.toUpperCase(), `{${uuid}}`, `${uuid}%00`, "a".repeat(5_000), "%E2%80%AE", "two-sum", "introduction-to-python", "problem"],
];

const strangeValues: unknown[] = [
  ...[null, true, 0, -1, 1.5, 1e308, "", " ", "\0", "a\0b", "\ud800", "\u202e", "x".repeat(150_000), "9".repeat(400), "2027-02-31", "+275760-09-13T00:00:00Z"],
  ...[[], {}, [[]], [null], ["\0"], { toString: "x" }, "'; drop table users; --", "%_\\", now, uuid, "sample", "=1+1", "javascript:alert(1)"],
];

/** A right body for each route that takes one. Each test breaks one part of it. */
const bodies: Record<string, object> = {
  "/auth/sign-up": { email: "a@example.com", displayName: "Some Person", role: "learner" },
  "/auth/sign-up/confirm": { challengeId: uuid, code: "123456", password: "correct horse 9" },
  "/auth/sign-in": { email: "a@example.com", password: "correct horse 9" },
  "/auth/code": { email: "a@example.com" },
  "/auth/code/confirm": { challengeId: uuid, code: "123456" },
  "/auth/forgot": { email: "a@example.com" },
  "/auth/reset": { challengeId: uuid, code: "123456", password: "correct horse 9" },
  "/auth/second-step": { code: "123456" },
  "/me/two-factor/start": { password: "correct horse 9" },
  "/me/two-factor/confirm": { code: "123456" },
  "/me/two-factor/disable": { password: "correct horse 9", code: "123456" },
  "/me/password": { currentPassword: "correct horse 9", newPassword: "correct horse 10" },
  "/me/delete": { password: "correct horse 9", code: "123456" },
  "/me/profile": { displayName: "Some Person", username: "some-person", bio: "Hi", links: { website: null, github: null, linkedin: null }, isPublic: true },
  "/me/welcome": { displayName: "Some Person", role: "learner" },
  "/admin/users/:id": { role: "learner" },
  "/demo/enter": { role: "learner" },
  "/demo/switch": { role: "learner" },
  "/compiler/run": { language: "python", code: "print(1)", input: "1" },
  "/problems/:slug/run": { language: "python", code: "print(1)" },
  "/problems/:slug/submissions": { language: "python", code: "print(1)" },
  "/problems/:slug/drafts/:language": { code: "print(1)" },
  "/courses/:slug/lessons/:lesson/quiz": { answers: [0, 0, 0] },
  "/me/companies": { name: "Umbrella Maps", website: null, about: "We draw maps for people in the rain." },
  "/me/companies/:id": { name: "Umbrella Maps", website: null, about: "We draw maps for people in the rain." },
  "/me/jobs": aPosting({ companyId: uuid }),
  "/me/jobs/:id": aPosting(),
  "/applications/:id/status": { status: "in_review" },
  "/jobs/:id/applications": { cvId: "sample", note: "Hello" },
  "/admin/companies/:id/decision": { isApproved: false, note: "Not now, sorry", seen: now },
  "/admin/jobs/:id/decision": { isApproved: false, note: "Not now, sorry", seen: now },
  "/admin/content/:type/:slug": { texts: { title: "Another title" }, seen: null },
  "/admin/content/:type/:slug/visibility": { isHidden: true, seen: null },
  "/admin/content/:type/:slug/reset": { seen: now },
  "/assistant/consent": { version: 2, isAdult: true },
  "/assistant/messages": { task: "chat", text: "What is a loop?", chatId: uuid },
};

function aPosting(more: object = {}) {
  const about = { title: "Rain Map Developer", location: "Sylhet", isRemote: false, type: "full_time", level: "entry", salary: null, skills: ["SQL"] };
  return { ...about, description: "You draw maps that show where it rains, with a lot of tea.", closesOn: null, isDraft: false, ...more };
}

const queries = ["page", "search", "type", "level", "place", "status", "role", "board", "world", "topic"];
const strangeQueries = ["%00", "", "-1", "0", "1e9", "99999999999999999999", "a%00b", "%25_%5C", "x".repeat(3_000)];

type Answer = Awaited<ReturnType<Browser["get"]>>;

/** Every answer is either fine or a clear "no", in the one error format and without a word about the inside. */
function problemWith({ status, body }: Answer): string | null {
  if (status < 400) return null;
  const answer = errorBodySchema.safeParse(body).data;
  if (!answer) return `${status} in another format`;
  if (/node_modules|\.ts:|syntax|postgres|relation|column|SELECT|kysely/i.test(JSON.stringify(body))) return `${status} with details of the inside`;
  return status >= 500 && !answer.error.code.startsWith("assistant_") ? `${status} ${answer.error.code}` : null;
}

describe.each(["memory", "Postgres"])("strange input, with the data in %s", (kind) => {
  let prepared: Awaited<ReturnType<typeof createPreparedDatabase>> | undefined;
  const isSkipped = kind === "Postgres" && !testServerUrl;

  async function openDatabase(): Promise<Database | undefined> {
    if (!prepared) return undefined;
    const db = createKyselyForPool(createPool({ url: prepared.appUrl, caCertificate: undefined, maxConnections: 5, onIdleError: () => {} }));
    await migrateToLatest(db);
    return createPostgresDatabase(db);
  }

  beforeAll(async () => {
    if (kind === "Postgres" && testServerUrl) prepared = await createPreparedDatabase(testServerUrl);
  });
  afterAll(() => prepared?.drop());

  it.skipIf(isSkipped)("never breaks a route", { timeout: 120_000 }, async () => {
    const database = await openDatabase();
    const { site, signedIn, visitor, demo, addJob } = await startJobSite({ ...(database && { database }), aiCompanies: ["Test"] });
    const admin = await signedIn({ role: "admin" });
    await turnOnTwoStep(site, admin.user);
    const pending = visitor();
    await site.enterAs(pending, await site.addUser(), "pending_second_step");
    const [learner, employer] = [await signedIn(), await signedIn({ role: "employer" })];
    const { company, job } = await addJob(employer.user);
    const cv = await learner.upload(aPdf());
    const application = await learner.post(`/jobs/${job.id}/applications`, { cvId: cv.body.id, note: "Hello" });
    expect([cv.status, application.status]).toEqual([200, 200]);
    const callers = [visitor(), pending, learner, employer, admin, await demo("learner"), await demo("employer"), await demo("admin")];
    /** Things that are really there, so the code behind the first check is reached too. */
    const real: [RegExp, string][] = [
      [/^\/problems\/:slug/, "/problems/two-sum"],
      [/^\/courses\/:slug/, "/courses/introduction-to-python"],
      [/^\/people\/:username/, "/people/tariq-aziz-sample"],
      [/companies\/:id/, `companies/${company.id}`],
      [/^(\/me|\/admin|)\/jobs\/:id/, `$1/jobs/${job.id}`],
      [/applications\/:id/, `applications/${application.body.id}`],
      [/cvs\/:id/, `cvs/${cv.body.id}`],
      [/users\/:id/, `users/${learner.user.id}`],
      [/:type\/:slug/, "problem/two-sum"],
      [/:lesson/, "lists"],
      [/:language/, "python"],
      [/:\w+/g, uuid],
    ];
    const addressOf = (path: string) => real.reduce((address, [name, thing]) => address.replace(name, thing), path);

    let count = 0;
    const problems: string[] = [];
    const send = async (caller: Browser, method: string, path: string, body?: unknown) => {
      // Nobody should run into a limit here, because a limit answers before the code behind it does.
      if ((count += 1) % 20 === 0) site.passTime(1);
      const problem = problemWith(await caller.send(method, path, body));
      if (problem) problems.push(`${method} ${path.slice(0, 120)} ${JSON.stringify(body)?.slice(0, 160) ?? ""}: ${problem}`);
    };
    /** Whoever may do it, and one who may not. */
    const chosen = async (method: string, path: string, body?: unknown) => {
      const allowed: Browser[] = [];
      for (const caller of callers) {
        const { status } = await caller.send(method, path, body);
        if (![401, 403].includes(status)) allowed.push(caller);
      }
      return allowed.length > 0 ? allowed.slice(0, 2) : [callers[0]!];
    };

    // These end the visit of the caller, or need a password that a made-up person does not have.
    const isLeftOut = (path: string) => ["/auth/sign-out", "/demo/leave", "/demo/switch", "/auth/sign-out-others"].includes(path) || path.startsWith("/me/two-factor");
    for (const route of site.routes.filter(({ path }) => !isLeftOut(path))) {
      const method = route.method.toUpperCase();
      const address = addressOf(route.path);
      const base = route.body && bodies[route.path];
      if (route.body) expect(base, `A body for ${route.path}`).toBeDefined();
      const body = base && "companyId" in base ? { ...base, companyId: company.id } : base;
      for (const caller of await chosen(method, address, body)) {
        for (const name of route.path.match(/:\w+/g) ?? []) {
          for (const strange of strangeNames) await send(caller, method, addressOf(route.path.replace(name, strange)), body);
        }
        if (route.query) {
          for (const name of queries) for (const strange of strangeQueries) await send(caller, method, `${address}?${name}=${strange}`);
          await send(caller, method, `${address}?search=a&search=b&page[]=1&__proto__[x]=1`);
        }
        if (!body) continue;
        for (const strange of strangeValues) {
          await send(caller, method, address, strange);
          for (const key of Object.keys(body)) await send(caller, method, address, { ...body, [key]: strange });
        }
      }
    }
    expect(problems).toEqual([]);
    expect(site.log).toEqual([]);
    expect(count).toBeGreaterThan(1_000);
  });
});
