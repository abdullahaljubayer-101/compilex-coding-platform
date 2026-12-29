import { companyReviewsSchema, jobReviewSchema, jobReviewsSchema, type CompanyStatus } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { limits } from "../../src/policies/limits.ts";
import { aPdf, anApplication, anEvent } from "../helpers/jobs.ts";
import { aPost, applicationsOf, companiesOf, jobOf, jobsOf, sampleJob, startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { onlyReal, realScope } from "../helpers/people.ts";
import type { Browser } from "../helpers/start-site.ts";

const companiesIn = async (admin: Browser, status: CompanyStatus) =>
  companyReviewsSchema.parse((await admin.get(`/admin/companies?status=${status}`)).body);
const jobsIn = async (admin: Browser, status: CompanyStatus, page = 1) =>
  jobReviewsSchema.parse((await admin.get(`/admin/jobs?status=${status}&page=${page}`)).body);
const reviewOf = async (admin: Browser, id: string) => jobReviewSchema.parse((await admin.get(`/admin/jobs/${id}`)).body);
const yes = (seen: string) => ({ isApproved: true, note: "", seen });
const no = (seen: string) => ({ isApproved: false, note: "Please say what the job is about.", seen });

async function start() {
  const world = await startJobSite();
  const admin = await world.signedIn({ role: "admin" });
  await turnOnTwoStep(world.site, admin.user);
  return { ...world, admin };
}

describe("the approvals", () => {
  it("bring a company and its job online, step by step", async () => {
    const { admin, signedIn, repositories } = await start();
    const [employer, learner] = [await signedIn({ role: "employer", displayName: "Karen" }), await signedIn()];
    const company = { name: "Rain Department", website: null, about: "We tell people in time that it will rain." };
    const { id: companyId } = (await employer.post("/me/companies", company)).body;
    const { id: jobId } = (await employer.post("/me/jobs", { ...aPost(), companyId })).body;

    const [waiting] = (await companiesIn(admin, "pending")).companies;
    expect(waiting).toMatchObject({ id: companyId, ...company, owner: "Karen", jobs: 1, canDecide: true, isSample: false });
    const review = await reviewOf(admin, jobId);
    expect(review).toMatchObject({ title: "Rain Map Developer", status: "pending", canDecide: true, owner: "Karen", company: { status: "pending" } });

    const early = await admin.post(`/admin/jobs/${jobId}/decision`, yes(review.updatedAt));
    expect([early.status, early.body.error.message]).toEqual([400, "Please approve the company first."]);
    expect((await admin.post(`/admin/companies/${companyId}/decision`, yes(waiting!.updatedAt))).status).toBe(204);
    expect((await jobsOf(learner)).total).toBe(24);
    expect((await admin.post(`/admin/jobs/${jobId}/decision`, yes(review.updatedAt))).status).toBe(204);
    expect(await jobOf(learner, jobId)).toMatchObject({ title: "Rain Map Developer", isSample: false });
    expect((await repositories.audit.list(onlyReal, { limit: 10, offset: 0 })).entries.map(({ action, targetId }) => [action, targetId])).toEqual(
      expect.arrayContaining([["company.approved", companyId], ["job.approved", jobId]]),
    );

    // A second thought later takes it down, and the employer sees why.
    const { updatedAt } = await reviewOf(admin, jobId);
    expect((await admin.post(`/admin/jobs/${jobId}/decision`, no(updatedAt))).status).toBe(204);
    expect((await jobsOf(learner)).total).toBe(24);
    expect((await companiesOf(employer))[0]!.jobs[0]).toMatchObject({ status: "rejected", note: "Please say what the job is about." });
    await employer.patch(`/me/jobs/${jobId}`, aPost({ title: "Better Title" }));
    expect((await companiesOf(employer))[0]!.jobs[0]).toMatchObject({ status: "pending", note: null });
  });

  it("stop after 300 a day, because each one leaves a line in the audit log for ever", async () => {
    const { admin, site, signedIn, addJob } = await start();
    const { company } = await addJob((await signedIn({ role: "employer" })).user);
    const decide = () => admin.post(`/admin/companies/${company.id}/decision`, yes("2020-01-01T00:00:00.000Z"));
    for (let count = 0; count < limits.loggedChangesPerUser.max; count++) {
      if (count % limits.savesPerUser.max === 0) site.passTime(1);
      expect((await decide()).status).toBe(400);
    }
    site.passTime(1);
    expect((await decide()).status).toBe(429);
    expect((await admin.post(`/admin/applications/${crypto.randomUUID()}/cv-link`)).status).toBe(429);
  });

  it("refuse a decision about a text that has changed meanwhile, a no without a reason, and drafts", async () => {
    const { site, admin, signedIn, addJob } = await start();
    const employer = await signedIn({ role: "employer" });
    const { job, company } = await addJob(employer.user, { job: { status: "pending" } });
    const { updatedAt } = await reviewOf(admin, job.id);
    site.passTime(1);
    await employer.patch(`/me/jobs/${job.id}`, aPost({ title: "Something Else" }));
    const late = await admin.post(`/admin/jobs/${job.id}/decision`, yes(updatedAt));
    expect([late.status, late.body.error.message]).toEqual([400, "This has changed since you opened it. Please read it once more."]);
    expect((await admin.post(`/admin/jobs/${job.id}/decision`, { ...no(updatedAt), note: " " })).body.error.fields).toHaveProperty("note");
    expect((await admin.post(`/admin/companies/${company.id}/decision`, yes(site.now().toISOString()))).status).toBe(400);

    await employer.patch(`/me/jobs/${job.id}`, aPost({ isDraft: true }));
    expect((await admin.get(`/admin/jobs/${job.id}`)).status).toBe(404);
    for (const status of ["pending", "approved", "rejected"] as const) {
      expect((await jobsIn(admin, status)).jobs.map(({ id }) => id)).not.toContain(job.id);
    }
    for (const id of ["x", crypto.randomUUID()]) {
      expect((await admin.post(`/admin/jobs/${id}/decision`, yes(updatedAt))).status).toBe(404);
      expect((await admin.post(`/admin/companies/${id}/decision`, yes(updatedAt))).status).toBe(404);
    }
  });

  it("leave the sample world alone", async () => {
    const { admin, demo } = await start();
    const { id } = await sampleJob(admin);
    for (const browser of [admin, await demo("admin")]) {
      const review = await reviewOf(browser, id);
      expect(review).toMatchObject({ isSample: true, canDecide: false });
      expect((await browser.post(`/admin/jobs/${id}/decision`, no(review.updatedAt))).status).toBe(403);
      expect((await browser.post(`/admin/companies/${review.company.id}/decision`, no(review.updatedAt))).status).toBe(403);
    }
  });

  it("are only for admins", async () => {
    const { signedIn, demo, visitor, site } = await start();
    const withoutTwoStep = await signedIn({ role: "admin" });
    for (const path of ["/admin/companies", "/admin/jobs", `/admin/jobs/${crypto.randomUUID()}`]) {
      expect((await visitor().get(path)).status).toBe(401);
      for (const browser of [await signedIn(), await signedIn({ role: "employer" }), await demo(), await demo("employer")]) {
        expect((await browser.get(path)).status).toBe(403);
      }
      expect((await withoutTwoStep.get(path)).body.error.code).toBe("two_step_needed");
    }
    expect(site.log).toEqual([]);
  });

  it("give a new admin something to practice with, which nobody else sees", async () => {
    const { site, admin, signedIn } = await start();
    await site.services.nightly.run();
    const { companies } = await companiesIn(admin, "pending");
    expect(companies.map(({ name, isSample, canDecide }) => [name, isSample, canDecide])).toEqual([
      ["Noodle Compass Maps", true, true],
      ["Moss Piano Audio", true, true],
    ]);
    expect((await jobsIn(admin, "pending")).total).toBe(3);
    const [first] = companies;
    expect((await admin.post(`/admin/companies/${first!.id}/decision`, yes(first!.updatedAt))).status).toBe(204);
    const job = (await jobsIn(admin, "pending")).jobs.find(({ company }) => company === first!.name)!;
    expect((await admin.post(`/admin/jobs/${job.id}/decision`, yes(job.updatedAt))).status).toBe(204);
    expect((await jobsOf(admin)).jobs[0]).toMatchObject({ id: job.id, isPrivate: true, isSample: true });
    for (const role of ["learner", "admin", "employer"] as const) expect((await (await signedIn({ role })).get(`/jobs/${job.id}`)).status).toBe(404);
  });
});

describe("the demo", () => {
  it("plays the whole story in one visit", async () => {
    const { site, demo } = await start();
    const browser = await demo("employer");
    const be = (role: string) => browser.post("/demo/switch", { role });
    const [company] = await companiesOf(browser);
    const { id } = (await browser.post("/me/jobs", { ...aPost(), companyId: company!.id })).body;

    await be("admin");
    expect((await companiesIn(browser, "pending")).total).toBe(2);
    expect((await jobsIn(browser, "pending")).jobs.map(({ title }) => title)).toContain("Rain Map Developer");
    const review = await reviewOf(browser, id);
    expect((await browser.post(`/admin/jobs/${id}/decision`, yes(review.updatedAt))).status).toBe(204);

    await be("learner");
    expect((await applicationsOf(browser)).map(({ status }) => status).toSorted()).toEqual(["interview", expect.stringMatching(/offer|rejected/)]);
    expect((await jobsOf(browser)).jobs[0]).toMatchObject({ id, isPrivate: true, isSample: true });
    expect((await browser.post(`/jobs/${id}/applications`, { cvId: "sample", note: "I like rain." })).status).toBe(200);

    await be("employer");
    const [application] = (await browser.get(`/me/jobs/${id}`)).body.applications;
    expect(application).toMatchObject({ applicant: { name: "Demo Learner" }, status: "received", cv: "sample" });
    const { path } = (await browser.post(`/applications/${application.id}/cv-link`)).body;
    expect(String((await browser.get(path)).body)).toContain("Robin Sample");
    site.passTime(1 / 60);
    expect((await browser.patch(`/applications/${application.id}/status`, { status: "interview" })).status).toBe(204);

    await be("learner");
    expect((await browser.get(path)).status).toBe(404);
    expect((await applicationsOf(browser))[0]).toMatchObject({ status: "interview", isAutomatic: false, history: [{ status: "received" }, { status: "interview" }] });
    expect(site.log).toEqual([]);
  });

  it("knows nothing of real people, whatever they do: no row, no number, no name", async () => {
    const { admin, signedIn, demo, addJob, site, repositories } = await start();
    const roles = ["learner", "employer", "admin"] as const;
    const visitors = await Promise.all(roles.map((role) => demo(role)));
    const { id: sampleId } = await sampleJob(visitors[0]!);
    const lookAround = async () => {
      const seen: unknown[] = [];
      for (const [index, browser] of visitors.entries()) {
        const own = [["/me/applications", "/me/cvs"], ["/me/jobs"], ["/admin/jobs", `/admin/jobs/${sampleId}`, "/admin/companies", "/admin/jobs?status=approved&page=3", "/admin/companies?status=approved", "/admin/users"]][index]!;
        for (const path of ["/jobs", `/jobs/${sampleId}`, "/jobs/export.csv", ...own]) {
          const { status, body } = await browser.get(path);
          expect([path, status]).toEqual([path, 200]);
          seen.push(body);
        }
      }
      return seen;
    };
    const before = await lookAround();

    const employer = await signedIn({ role: "employer", displayName: "Secret Employer" });
    const learner = await signedIn({ displayName: "Secret Learner" });
    const { job, company } = await addJob(employer.user, { company: { name: "Secret Company" } });
    await addJob(employer.user, { company: { status: "pending" }, job: { status: "pending" } });
    const { id: cvId } = (await learner.upload(aPdf(), "secret.pdf")).body;
    const applied = [];
    for (const id of [job.id, sampleId]) applied.push((await learner.post(`/jobs/${id}/applications`, { cvId, note: "secret" })).body.id as string);
    // The real admin does see the one who applied for a sample job.
    expect((await reviewOf(admin, sampleId)).applications.map(({ applicant }) => applicant.name)).toContain("Secret Learner");

    expect(await lookAround()).toEqual(before);
    const [asLearner, asEmployer, asAdmin] = visitors as [Browser, Browser, Browser];
    const tries = [
      [
        asLearner.get(`/jobs/${job.id}`),
        asLearner.post(`/jobs/${job.id}/applications`, { cvId: "sample", note: "" }),
        asLearner.post(`/me/cvs/${cvId}/link`),
        ...applied.map((id) => asLearner.post(`/applications/${id}/withdraw`)),
      ],
      [
        asEmployer.get(`/me/jobs/${job.id}`),
        asEmployer.patch(`/applications/${applied[0]!}/status`, { status: "offer" }),
        ...applied.map((id) => asEmployer.post(`/applications/${id}/cv-link`)),
      ],
      [
        asAdmin.get(`/admin/jobs/${job.id}`),
        asAdmin.post(`/admin/companies/${company.id}/decision`, yes(site.now().toISOString())),
        ...applied.map((id) => asAdmin.post(`/admin/applications/${id}/cv-link`)),
      ],
    ];
    for (const requests of tries) {
      const answers = await Promise.all(requests);
      expect(answers.map(({ status }) => status)).toEqual(answers.map(() => 404));
      expect(JSON.stringify(answers.map(({ body }) => body))).not.toMatch(/secret/i);
    }
    // The other way round, nothing of the demo reaches a real person.
    const real = JSON.stringify([(await admin.get("/admin/jobs?status=approved")).body, (await learner.get("/jobs")).body]);
    expect(real).not.toContain("Demo");
    expect((await repositories.audit.list(onlyReal, { limit: 10, offset: 0 })).entries).toEqual([]);
  });

  it("shows an admin all applications of a sample job, but a withdrawn one without its note and CV", async () => {
    const { admin, signedIn, repositories } = await start();
    const learner = await signedIn({ displayName: "Lena" });
    const { id } = await sampleJob(admin);
    const application = anApplication(learner.user.id, id, { status: "withdrawn", isAutomatic: true, note: "not for others" });
    await repositories.applications.create(realScope, application, anEvent(application.id, "withdrawn"));
    const seen = (await reviewOf(admin, id)).applications.find(({ applicant }) => applicant.name === "Lena");
    expect(seen).toMatchObject({ note: "", cv: "gone", status: "withdrawn" });
    expect((await admin.post(`/admin/applications/${application.id}/cv-link`)).status).toBe(404);
  });
});
