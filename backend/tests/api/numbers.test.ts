import { noticeVersion, numbersSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { runBudgets } from "../../src/policies/run-budgets.ts";
import { dayOf } from "../../src/services/days.ts";
import { startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { aSubmission, realScope } from "../helpers/people.ts";
import type { Browser } from "../helpers/start-site.ts";

async function start(options: Parameters<typeof startJobSite>[0] = {}) {
  const site = await startJobSite(options);
  const addAdmin = async () => {
    const admin = await site.signedIn({ role: "admin", createdAt: new Date("2026-01-01") });
    await turnOnTwoStep(site.site, admin.user);
    return admin;
  };
  return { ...site, addAdmin };
}
const read = async (admin: Browser) => numbersSchema.parse((await admin.get("/admin/numbers")).body);

describe("the numbers for a real admin", () => {
  it("count real and made-up things apart, and a full world from the start", async () => {
    const { site, addAdmin, signedIn, addJob, repositories } = await start();
    const admin = await addAdmin();
    const before = await read(admin);
    expect(before.real).toMatchObject({
      people: { learners: 0, employers: 0, admins: 1, suspended: 0, joinedLately: 0 },
      answers: { total: 0, accepted: 0 },
      lessonsPassed: 0,
      jobs: { open: 0, waiting: 0, companiesWaiting: 0, applications: 0 },
    });
    expect(before.sample).toMatchObject({ people: { learners: 32, employers: 6, admins: 2 }, jobs: { open: 24, waiting: 0 } });
    expect(before.sample.answers.accepted).toBeGreaterThan(100);
    expect(before.sample.answers.days).toHaveLength(14);
    expect(before.sample.answers.days.some(({ total }) => total > 0)).toBe(true);

    const learner = await signedIn({ createdAt: site.now() });
    const employer = await signedIn({ role: "employer", status: "active", createdAt: site.now() });
    await addJob(employer.user);
    await addJob((await signedIn({ role: "employer" })).user, { company: { status: "pending" }, job: { status: "pending" } });
    await repositories.submissions.save(realScope, aSubmission(learner.user, { createdAt: site.now() }));
    const after = await read(admin);
    expect(after.real).toMatchObject({
      people: { learners: 1, employers: 2, admins: 1 },
      answers: { total: 1, accepted: 1 },
      jobs: { open: 1, waiting: 1, companiesWaiting: 1 },
    });
    expect(after.real!.answers.days.at(-1)).toEqual({ day: dayOf(site.now()), total: 1, accepted: 1 });
    expect(after.real!.answers.days.slice(0, -1).every(({ total }) => total === 0)).toBe(true);
    expect(after.sample).toEqual(before.sample);
  });

  it("say what is left of the free limits, and which AI company rests", async () => {
    const { site, addAdmin, demo, signedIn } = await start({ aiPerDay: { Second: 50 } });
    const admin = await addAdmin();
    await demo();
    const person = await signedIn();
    const { usage } = site.database.repositories;
    await usage.add(["runs:live:everyone"], dayOf(site.now()), { runs: 3, cpuMs: 12_400 });
    site.ai.breakDown("First", "used_up");
    await person.post("/assistant/consent", { version: noticeVersion, isAdult: true });
    const { limits } = await read(admin);
    expect(limits).toMatchObject({
      parts: [
        { part: "live", runsToday: { used: 3, max: 200 }, runs: { used: 3, max: 1_800 }, computingSeconds: { used: 12, max: runBudgets.live.everyone.cpuSecondsPerMonth } },
        { part: "demo", runsToday: { used: 0, max: 150 }, questionsToday: { used: 0, max: 80 } },
      ],
      openVisits: { used: 1, max: 300 },
      aiCompanies: [{ name: "Second", questionsToday: { used: 0, max: 50 } }],
      models: [{ name: "first/free", rest: null }, { name: "second/free", rest: null }],
    });
    expect((await person.post("/assistant/messages", { task: "chat", text: "What is a loop?" })).status).toBe(200);
    const after = (await read(admin)).limits!;
    expect(after.parts.map(({ questionsToday }) => questionsToday.used)).toEqual([1, 0]);
    expect(after.aiCompanies).toEqual([{ name: "Second", questionsToday: { used: 1, max: 50 } }]);
    expect(after.models).toMatchObject([{ name: "first/free", rest: { reason: "used_up" } }, { name: "second/free", rest: null }]);
  });
});

describe("the numbers for a demo admin", () => {
  it("count the sample world and the own visit, and nothing real, not even the number of other visits", async () => {
    const { demo, signedIn, addJob } = await start();
    const [visitor, stranger] = [await demo("admin"), await demo("admin")];
    const before = await read(visitor);
    expect(before).toMatchObject({ real: null, limits: null, sample: { people: { learners: 32 + 1 + 6, employers: 6 + 1 + 1, admins: 2 + 1 + 1, suspended: 1 } } });
    expect(before.sample.jobs.companiesWaiting).toBeGreaterThan(0);

    const employer = await signedIn({ role: "employer" });
    await addJob(employer.user);
    await demo("learner");
    expect(await read(visitor)).toEqual(before);

    const { body } = await visitor.get("/admin/users?search=emma-larsen");
    await visitor.patch(`/admin/users/${body.users[0].id}`, { status: "suspended" });
    expect((await read(visitor)).sample.people.suspended).toBe(2);
    expect((await read(stranger)).sample.people.suspended).toBe(1);
  });

  it("are not there for anybody else", async () => {
    const { demo, signedIn, visitor } = await start();
    for (const browser of [await signedIn(), await signedIn({ role: "employer" }), await demo(), await demo("employer")]) {
      expect((await browser.get("/admin/numbers")).status).toBe(403);
    }
    expect((await visitor().get("/admin/numbers")).status).toBe(401);
  });
});
