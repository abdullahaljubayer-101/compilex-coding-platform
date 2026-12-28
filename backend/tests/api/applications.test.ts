import type { ApplyInput } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { aPdf } from "../helpers/jobs.ts";
import { applicationsOf, companiesOf, jobOf, jobsOf, sampleJob, startJobSite } from "../helpers/job-site.ts";
import type { Browser } from "../helpers/start-site.ts";

const input = (changes: Partial<ApplyInput> = {}): ApplyInput => ({ cvId: "sample", note: "I like rain.", ...changes });
const apply = (browser: Browser, jobId: string, changes?: Partial<ApplyInput>) => browser.post(`/jobs/${jobId}/applications`, input(changes));

describe("applying for a job", () => {
  it("works once for each job, with the sample CV or an own one", async () => {
    const { signedIn, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const [{ job }, learner] = [await addJob(employer.user), await signedIn({ displayName: "Nadia Rahman" })];
    const { id: cvId } = (await learner.upload(aPdf(), "Nadia.pdf")).body;

    const answers = await Promise.all([1, 2, 3].map(() => apply(learner, job.id, { cvId })));
    expect(answers.map(({ status }) => status).toSorted()).toEqual([200, 400, 400]);
    expect(await applicationsOf(learner)).toMatchObject([
      {
        ...{ jobId: job.id, jobTitle: job.title, company: "Umbrella Maps", isSample: false, isAutomatic: false },
        ...{ status: "received", nextAt: null, canWithdraw: true, note: "I like rain.", cv: "own", cvName: "Nadia.pdf" },
        history: [{ status: "received" }],
      },
    ]);
    expect((await jobOf(learner, job.id)).application).toMatchObject({ status: "received" });
    const listed = (await jobsOf(learner, "?search=Umbrella+Maps")).jobs;
    expect(listed[0]).toMatchObject({ id: job.id, application: { status: "received" } });
    expect((await learner.get("/me/cvs")).body.cvs[0]).toMatchObject({ id: cvId, uses: 1 });
    expect((await employer.get(`/me/jobs/${job.id}`)).body.applications).toMatchObject([
      { applicant: { name: "Nadia Rahman" }, note: "I like rain.", cv: "own", status: "received" },
    ]);
  });

  it("needs an open job, an own CV and an account of a learner", async () => {
    const { site, signedIn, demo, visitor, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { job } = await addJob(employer.user);
    const closed = await addJob(employer.user, { job: { status: "closed" } });
    const [learner, other] = [await signedIn(), await signedIn()];
    const { id: foreign } = (await other.upload(aPdf())).body;

    for (const cvId of [foreign, crypto.randomUUID(), "x", ""]) {
      const { status, body } = await apply(learner, job.id, { cvId });
      expect([status, Object.keys(body.error.fields)]).toEqual([400, ["cvId"]]);
    }
    expect((await apply(learner, job.id, { note: "a".repeat(1_001) })).status).toBe(400);
    for (const id of [closed.job.id, crypto.randomUUID(), "x"]) expect((await apply(learner, id)).status).toBe(404);
    // A real job does not exist for the demo.
    expect((await apply(await demo(), job.id)).status).toBe(404);
    expect((await apply(visitor(), job.id)).status).toBe(401);
    for (const browser of [employer, await signedIn({ role: "admin" }), await demo("employer"), await demo("admin")]) {
      expect((await apply(browser, job.id)).status).toBe(403);
      expect((await browser.get("/me/applications")).status).toBe(403);
    }
    expect(site.log).toEqual([]);
  });

  it("has a number for each day", async () => {
    const { signedIn } = await startJobSite();
    const learner = await signedIn();
    const pages = await Promise.all([1, 2, 3].map((page) => jobsOf(learner, `?page=${page}`)));
    const ids = pages.flatMap(({ jobs }) => jobs.map(({ id }) => id));
    for (const id of ids.slice(0, 20)) expect((await apply(learner, id)).status).toBe(200);
    expect((await apply(learner, ids[20]!)).status).toBe(429);
    expect(await applicationsOf(learner)).toHaveLength(20);
  });
});

describe("an application to a sample job", () => {
  it("moves on by itself, and nothing goes to anybody", async () => {
    const { site, signedIn } = await startJobSite();
    const learner = await signedIn();
    const { id } = await sampleJob(learner);
    expect((await apply(learner, id)).status).toBe(200);
    const standing = async () => {
      const [{ status, history, nextAt } = { status: "", history: [], nextAt: null }] = await applicationsOf(learner);
      return [status, history.length, nextAt !== null];
    };
    expect(await standing()).toEqual(["received", 1, true]);
    site.passTime(2);
    expect(await standing()).toEqual(["in_review", 2, true]);
    site.passTime(24 * 60);
    expect(await standing()).toEqual(["interview", 3, true]);
    site.passTime(2 * 24 * 60);
    const [status, steps, hasNext] = await standing();
    expect([["offer", "rejected"].includes(String(status)), steps, hasNext]).toEqual([true, 4, false]);
    const [application] = await applicationsOf(learner);
    expect((await jobOf(learner, id)).application).toEqual({ id: application!.id, status });
    // The nightly job makes the sample applications new, and leaves this one alone.
    await site.services.nightly.run();
    expect(await applicationsOf(learner)).toEqual([application]);
  });

  it("stops when it is taken back, and cannot be taken back after a no", async () => {
    const { site, signedIn } = await startJobSite();
    const learner = await signedIn();
    const { jobs } = await jobsOf(learner);
    for (const { id } of jobs) await apply(learner, id);
    const [first] = await applicationsOf(learner);
    site.passTime(5);
    expect((await learner.post(`/applications/${first!.id}/withdraw`)).status).toBe(204);
    site.passTime(10 * 24 * 60);
    const all = await applicationsOf(learner);
    expect(all.find(({ id }) => id === first!.id)).toMatchObject({
      ...{ status: "withdrawn", nextAt: null, canWithdraw: false },
      history: [{ status: "received" }, { status: "in_review" }, { status: "withdrawn" }],
    });
    const over = all.find(({ status }) => status === "rejected")!;
    expect(over.canWithdraw).toBe(false);
    for (const { id } of [first!, over]) expect((await learner.post(`/applications/${id}/withdraw`)).status).toBe(400);
    const offer = all.find(({ status }) => status === "offer")!;
    expect((await learner.post(`/applications/${offer.id}/withdraw`)).status).toBe(204);
  });
});

describe("taking an application back", () => {
  it("takes the note and the CV away from the employer, and nobody else can do it", async () => {
    const { signedIn, demo, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const [{ job }, learner] = [await addJob(employer.user), await signedIn()];
    const { id } = (await apply(learner, job.id)).body;
    for (const browser of [await signedIn(), await demo()]) expect((await browser.post(`/applications/${id}/withdraw`)).status).toBe(404);
    expect((await employer.post(`/applications/${id}/withdraw`)).status).toBe(403);

    expect((await learner.post(`/applications/${id}/withdraw`)).status).toBe(204);
    const { applications } = (await employer.get(`/me/jobs/${job.id}`)).body;
    expect(applications).toMatchObject([{ status: "withdrawn", note: "", cv: "gone" }]);
    expect((await employer.patch(`/applications/${id}/status`, { status: "offer" })).body.error.message).toBe("The applicant has taken this application back.");
    expect((await companiesOf(employer))[0]!.jobs[0]).toMatchObject({ applications: 0, newApplications: 0 });
    expect((await apply(learner, job.id)).body.error.message).toBe("You have applied for this job already.");
  });
});

describe("when an account is deleted", () => {
  const password = "correct horse battery 9";

  it("an applicant is gone for the employer, and an employer leaves only the history of the applicants", async () => {
    const { site, addJob, visitor } = await startJobSite();
    const people = [];
    for (const [name, role] of [["Nadia", "learner"], ["Omar", "learner"], ["Karen", "employer"]] as const) {
      const browser = visitor();
      const email = `${name.toLowerCase()}@example.com`;
      const { challengeId } = (await browser.post("/auth/sign-up", { email, displayName: name, role })).body;
      const code = await site.readCode(email);
      expect((await browser.post("/auth/sign-up/confirm", { challengeId, code, password })).status).toBe(200);
      people.push(Object.assign(browser, { username: (await browser.get("/me")).body.user.username as string }));
    }
    const [nadia, omar, karen] = people as [(typeof people)[0], (typeof people)[0], (typeof people)[0]];
    await site.settle();
    const { users, cvFiles } = site.database.repositories;
    const scope = { reads: ["live"], writes: "live" };
    const owner = (await users.findByUsername(scope, karen.username))!;
    const { job } = await addJob(owner);

    const { id: cvId } = (await nadia.upload(aPdf())).body;
    const file = (await cvFiles.find(cvId))!;
    await apply(nadia, job.id, { cvId });
    await apply(omar, job.id);
    expect((await companiesOf(karen)).map(({ isPractice }) => isPractice)).toEqual([false, true]);

    expect((await nadia.post("/me/delete", { password })).status).toBe(204);
    await site.settle();
    expect(await site.fileStorage.read(file.storageKey)).toBeNull();
    expect(await cvFiles.listLetGo(10)).toEqual([]);
    expect((await karen.get(`/me/jobs/${job.id}`)).body.applications).toMatchObject([{ applicant: { name: "Omar" } }]);

    expect((await karen.post("/me/delete", { password })).status).toBe(204);
    expect((await omar.get(`/jobs/${job.id}`)).status).toBe(404);
    expect(await applicationsOf(omar)).toMatchObject([{ jobId: null, jobTitle: job.title, company: "Umbrella Maps", status: "received" }]);
    expect((await omar.post(`/applications/${(await applicationsOf(omar))[0]!.id}/withdraw`)).status).toBe(204);
  });
});
