import { contentItemSchema, noticeVersion } from "@compilex/shared";
import type { Kysely } from "kysely";
import { beforeEach, describe, expect, it } from "vitest";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import type { Tables } from "../../src/adapters/postgres/schema.ts";
import { liveWorkspace } from "../../src/ports/scope.ts";
import { allTables } from "../helpers/empty-tables.ts";
import { aPost, companiesOf, jobsOf, sampleJob, startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { aPdf } from "../helpers/jobs.ts";
import { answer, python } from "../helpers/learning.ts";
import { createPgliteKysely } from "../helpers/pglite.ts";
import { rightCode, submit } from "../helpers/solving.ts";
import type { Browser } from "../helpers/start-site.ts";

/** Every row of every table, as text. A test over all of them also notices what a later feature forgets. */
type Everything = { table: string; row: string }[];

let db: Kysely<Tables>;
let site: Awaited<ReturnType<typeof startJobSite>>;

beforeEach(async () => {
  db = createPgliteKysely();
  await migrateToLatest(db);
  site = await startJobSite({ database: createPostgresDatabase(db) });
  site.site.judge.answerWith(rightCode);
});

async function readEverything(): Promise<Everything> {
  const all: Everything = [];
  for (const table of allTables) {
    const rows = (await db.selectFrom(table).selectAll().execute()).map((row) => JSON.stringify(row));
    all.push(...rows.toSorted().map((row) => ({ table, row })));
  }
  return all;
}
const without = (all: Everything, ...tables: (keyof Tables)[]) => all.filter(({ table }) => !tables.some((name) => name === table));
/** The rows with one of these in a column. */
const about = (all: Everything, ids: string[]) => all.filter(({ row }) => ids.some((id) => row.includes(`"${id}"`)));
const tablesOf = (all: Everything) => [...new Set(all.map(({ table }) => table))].toSorted();

/** The workspace and the ids of everything in it, also of what only hangs on something there, like the messages of a chat. */
function idsIn(all: Everything, workspace: string): string[] {
  const ids = new Set([workspace]);
  for (let size = 0; size < ids.size; ) {
    size = ids.size;
    for (const { row } of about(all, [...ids])) {
      const { id } = JSON.parse(row) as { id?: string };
      if (id) ids.add(id);
    }
  }
  return [...ids];
}
const newestVisit = async () =>
  (await db.selectFrom("demo_visits").select("id").orderBy("created_at", "desc").executeTakeFirstOrThrow()).id;

const editOne = async (admin: Browser, title: string) => {
  const { fields, updatedAt } = contentItemSchema.parse((await admin.get("/admin/content/problem/two-sum")).body);
  const texts = Object.fromEntries(fields.map(({ key, text }) => [key, text]));
  return admin.put("/admin/content/problem/two-sum", { texts: { ...texts, title }, seen: updatedAt });
};

/** All tables that hold something of a person. */
const tablesOfPeople = [
  ...["activity_days", "ai_chats", "ai_consents", "ai_messages", "application_events", "applications", "audit_log", "bookmarks"],
  ...["companies", "content_edits", "demo_visits", "drafts", "enrollments", "files", "follows", "job_skills", "jobs"],
  ...["passed_lessons", "sessions", "submissions", "user_badges", "users", "xp_events"],
];

/** Uses each feature once: as a learner, as an employer and as an admin. */
async function useEverything(learner: Browser, employer: Browser, admin: Browser, title: string) {
  expect((await submit(learner, "three-sum")).verdict).toBe("accepted");
  const others = [
    learner.put("/problems/linked-list/drafts/python", { code: "# later" }),
    learner.put("/bookmarks/problem/linked-list", {}),
    learner.put("/people/mira-joshi-sample/follow", {}),
    learner.post("/assistant/consent", { version: noticeVersion, isAdult: true }),
  ];
  for (const { status } of await Promise.all(others)) expect(status).toBe(204);
  expect((await answer(learner, python.slug, python.lessons[3]!.slug)).xp).toBe(10);
  expect((await learner.post("/assistant/messages", { task: "chat", text: "What is a loop?" })).status).toBe(200);
  const cv = await learner.upload(aPdf(title));
  expect(cv.status).toBe(200);
  const job = await sampleJob(learner, "Algorithm Developer");
  expect((await learner.post(`/jobs/${job.id}/applications`, { cvId: cv.body.id, note: "" })).status).toBe(200);

  const [company] = await companiesOf(employer);
  expect((await employer.post("/me/jobs", { ...aPost(), companyId: company!.id })).status).toBe(200);
  expect((await editOne(admin, title)).status).toBe(200);
}

/** Three real people, who have used each feature. */
async function addRealPeople() {
  const [learner, employer, admin] = [await site.signedIn(), await site.signedIn({ role: "employer" }), await site.signedIn({ role: "admin" })];
  await turnOnTwoStep(site.site, admin.user);
  await site.site.services.nightly.run();
  await useEverything(learner, employer, admin, "A real title");
  return { learner, employer, admin };
}

/** One browser that has used each feature in all three roles of the demo. */
async function visitDemo(title: string) {
  const [learner, employer, admin] = [await site.demo("learner"), site.site.openBrowser(), site.site.openBrowser()];
  for (const [browser, role] of [[employer, "employer"], [admin, "admin"]] as const) {
    browser.setCookie("__Host-compilex-visit", learner.cookies.get("__Host-compilex-visit")!);
    expect((await browser.post("/demo/enter", { role })).status).toBe(204);
  }
  await useEverything(learner, employer, admin, title);
  const [person] = (await admin.get("/admin/users?search=larsen")).body.users;
  expect((await admin.patch(`/admin/users/${person.id}`, { status: "suspended" })).status).toBe(204);
  return { learner, id: await newestVisit() };
}

describe("the night after everything was used", () => {
  it("leaves nothing of an old demo visit, and changes nothing of real people and of a visit that goes on", async () => {
    const real = await addRealPeople();
    const old = await visitDemo("The title of an old visit");
    site.site.passTime(23 * 60);
    const young = await visitDemo("The title of a new visit");
    const before = await readEverything();
    const [idsOfOld, idsOfYoung, idsOfReal] = [idsIn(before, old.id), idsIn(before, young.id), idsIn(before, liveWorkspace)];
    // Otherwise this test could stay green because it looks at nothing.
    expect(tablesOf(about(before, idsOfOld))).toEqual(tablesOfPeople);
    expect(tablesOf(about(before, idsOfReal))).toEqual([...tablesOfPeople.filter((name) => name !== "demo_visits"), "recovery_codes", "two_factor"].toSorted());

    site.site.passTime(65);
    // Somebody is still there, so the visit does not count as left.
    expect((await young.learner.get("/me")).body.state).toBe("signed_in");
    expect(await site.site.services.nightly.run()).toEqual({ status: "done" });
    const after = await readEverything();

    expect(about(after, idsOfOld)).toEqual([]);
    expect((await old.learner.get("/me")).body.state).toBe("signed_out");
    const lasting = (all: Everything) => without(all, "demo_visits", "sessions");
    expect(lasting(about(after, idsOfReal))).toEqual(lasting(about(before, idsOfReal)));
    expect(lasting(about(after, idsOfYoung))).toEqual(lasting(about(before, idsOfYoung)));

    const titleFor = async (browser: Browser) => (await browser.get("/problems/two-sum")).body.title;
    expect(await titleFor(real.learner)).toBe("A real title");
    expect(await titleFor(young.learner)).toBe("The title of a new visit");
    expect(await titleFor(site.visitor())).toBe("A real title");
    expect((await real.learner.get("/assistant/chats")).body.chats).toHaveLength(1);
  });

  it("does no harm when the reset runs a second time on the same day, also twice at once or after a crash", async () => {
    await addRealPeople();
    await visitDemo("A title");
    site.site.passTime(3 * 60);
    await db.deleteFrom("task_runs").execute();
    const { nightly } = site.site.services;

    // The scheduler may call twice at the same moment.
    const answers = await Promise.all([nightly.run(), nightly.run()]);
    expect(answers).toContainEqual({ status: "done" });
    const once = await readEverything();

    expect(await nightly.run()).toEqual({ status: "already_done" });
    expect(await readEverything()).toEqual(once);

    // It stopped just before the end, so all of the work is done again.
    await db.updateTable("task_runs").set({ finished_at: null }).execute();
    expect(await nightly.run()).toEqual({ status: "done" });
    expect(without(await readEverything(), "task_runs")).toEqual(without(once, "task_runs"));

    expect((await jobsOf(site.visitor())).total).toBe(24);
    expect((await (await site.demo()).get("/problems")).body.progress.solved).toBe(3);
  });
});
