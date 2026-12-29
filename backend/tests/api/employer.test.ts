import { describe, expect, it } from "vitest";
import { managedJobSchema, type CompanyInput } from "@compilex/shared";
import { anApplication, anEvent } from "../helpers/jobs.ts";
import { aPost, companiesOf, jobsOf, startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { realScope } from "../helpers/people.ts";
import type { Browser } from "../helpers/start-site.ts";

const aCompanyInput: CompanyInput = {
  name: "Rain Department",
  website: "https://rain.example.com",
  about: "We tell people in time that it will rain, and where.",
};

const managed = async (browser: Browser, id: string) => managedJobSchema.parse((await browser.get(`/me/jobs/${id}`)).body);

describe("a company", () => {
  it("waits for an admin, and there is one for each account", async () => {
    const { signedIn } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { status, body } = await employer.post("/me/companies", aCompanyInput);
    expect(status).toBe(200);
    expect(await companiesOf(employer)).toMatchObject([{ id: body.id, ...aCompanyInput, status: "pending", isSample: false, isPractice: false, jobs: [] }]);
    const second = await employer.post("/me/companies", { ...aCompanyInput, name: "Snow Department" });
    expect([second.status, second.body.error.message]).toEqual([400, "You have a company already. You can change it."]);

    const both = await signedIn({ role: "employer" });
    const answers = await Promise.all([1, 2, 3].map(() => both.post("/me/companies", aCompanyInput)));
    expect(answers.map(({ status }) => status).toSorted()).toEqual([200, 400, 400]);
  });

  it("refuses unsafe or strange details", async () => {
    const { signedIn } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const wrong: [keyof CompanyInput, unknown][] = [
      ["name", "x"],
      ["name", "Rain\u202Eevil"],
      ["website", "javascript:alert(1)"],
      ["website", "http://rain.example.com"],
      ["about", "short"],
      ["about", `Rain and snow and hail \0`],
    ];
    for (const [field, value] of wrong) {
      const { status, body } = await employer.post("/me/companies", { ...aCompanyInput, [field]: value });
      expect([field, status, Object.keys(body.error.fields)]).toEqual([field, 400, [field]]);
    }
  });

  it("waits again after a change, and meanwhile nobody finds its jobs", async () => {
    const { signedIn, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { company } = await addJob(employer.user);
    const same = { name: company.name, website: company.website, about: company.about };
    const learner = await signedIn();

    expect((await employer.patch(`/me/companies/${company.id}`, same)).status).toBe(204);
    expect((await companiesOf(employer))[0]!.status).toBe("approved");
    expect((await jobsOf(learner)).total).toBe(25);

    expect((await employer.patch(`/me/companies/${company.id}`, { ...same, name: "Umbrella World" })).status).toBe(204);
    expect((await companiesOf(employer))[0]).toMatchObject({ name: "Umbrella World", status: "pending" });
    expect((await jobsOf(learner)).total).toBe(24);
  });
});

describe("a job", () => {
  it("can be a draft, waits for the admin after sending, and is on no board until then", async () => {
    const { signedIn, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { company } = await addJob(employer.user);
    const { id } = (await employer.post("/me/jobs", { ...aPost({ isDraft: true }), companyId: company.id })).body;
    expect(await managed(employer, id)).toMatchObject({ title: "Rain Map Developer", status: "draft", isSample: false, applications: [] });

    expect((await employer.patch(`/me/jobs/${id}`, aPost({ title: "Snow Map Developer", closesOn: "2027-02-01" }))).status).toBe(204);
    expect(await managed(employer, id)).toMatchObject({ title: "Snow Map Developer", status: "pending", closesOn: "2027-02-01" });
    expect((await jobsOf(await signedIn(), "?search=snow")).total).toBe(0);
    // Until somebody has approved it, it can be a draft again.
    expect((await employer.patch(`/me/jobs/${id}`, aPost({ isDraft: true }))).status).toBe(204);
    expect((await managed(employer, id)).status).toBe("draft");
  });

  it("stays online when only its last day changes, and waits again after every other change", async () => {
    const { site, signedIn, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const learner = await signedIn();
    const post = aPost();
    const { job } = await addJob(employer.user, { job: { ...post, closesAt: new Date("2027-01-10T18:00:00Z") } });
    const isOnline = async () => (await learner.get(`/jobs/${job.id}`)).status === 200;

    expect((await employer.patch(`/me/jobs/${job.id}`, { ...post, isDraft: true })).status).toBe(400);
    expect(await isOnline()).toBe(true);
    site.passTime(24 * 60);
    expect((await managed(employer, job.id)).status).toBe("closed");
    expect((await employer.patch(`/me/jobs/${job.id}`, { ...post, closesOn: "2027-01-10" })).status).toBe(204);
    expect(await isOnline()).toBe(false);
    expect((await employer.patch(`/me/jobs/${job.id}`, { ...post, closesOn: "2027-01-20" })).status).toBe(204);
    expect([await isOnline(), (await managed(employer, job.id)).status]).toEqual([true, "published"]);

    expect((await employer.patch(`/me/jobs/${job.id}`, { ...post, salary: "BDT 1,000,000" })).status).toBe(204);
    expect([await isOnline(), (await managed(employer, job.id)).status]).toEqual([false, "pending"]);
  });

  it("can be closed, and sent again", async () => {
    const { signedIn, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { job } = await addJob(employer.user);
    expect((await employer.post(`/me/jobs/${job.id}/close`)).status).toBe(204);
    expect((await employer.post(`/me/jobs/${job.id}/close`)).status).toBe(204);
    expect((await managed(employer, job.id)).status).toBe("closed");
    expect((await jobsOf(await signedIn())).total).toBe(24);
    await employer.patch(`/me/jobs/${job.id}`, aPost());
    expect((await managed(employer, job.id)).status).toBe("pending");
  });

  it("refuses days that make no sense, and more than 50 jobs in a company", async () => {
    const { signedIn, addJob, repositories } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { company, job } = await addJob(employer.user);
    const post = (changes: object) => employer.post("/me/jobs", { ...aPost(), companyId: company.id, ...changes });
    for (const closesOn of ["2027-01-09", "2027-07-10", "9999-12-31", "2027-02-30", "soon"]) {
      const { status, body } = await post({ closesOn });
      expect([closesOn, status, Object.keys(body.error.fields)]).toEqual([closesOn, 400, ["closesOn"]]);
    }
    for (const closesOn of ["2027-01-10", "2027-07-09"]) expect((await post({ closesOn })).status).toBe(200);
    for (const [field, value] of [["skills", []], ["skills", ["SQL", "sql"]], ["title", "a\nb"], ["description", "too short"], ["type", "slave"]] as const) {
      expect((await post({ [field]: value })).status).toBe(400);
    }
    for (let count = 3; count < 50; count++) await repositories.jobs.create(realScope, { ...job, id: crypto.randomUUID() });
    expect((await post({})).body.error.message).toContain("50 jobs");
  });
});

describe("what employers see of each other", () => {
  it("is nothing: companies, jobs and applications of others do not exist for them", async () => {
    const { signedIn, demo, addJob, repositories } = await startJobSite();
    const owner = await signedIn({ role: "employer" });
    const { company, job } = await addJob(owner.user);
    const learner = await signedIn();
    const application = anApplication(learner.user.id, job.id);
    await repositories.applications.create(realScope, application, anEvent(application.id));
    const sample = (await jobsOf(owner)).jobs[0]!;

    for (const browser of [await signedIn({ role: "employer" }), await demo("employer")]) {
      const answers = await Promise.all([
        browser.patch(`/me/companies/${company.id}`, aCompanyInput),
        browser.post("/me/jobs", { ...aPost(), companyId: company.id }),
        ...[job.id, sample.id, "x"].flatMap((id) => [
          browser.get(`/me/jobs/${id}`),
          browser.patch(`/me/jobs/${id}`, aPost()),
          browser.post(`/me/jobs/${id}/close`),
        ]),
        ...[application.id, "x"].map((id) => browser.patch(`/applications/${id}/status`, { status: "offer" })),
      ]);
      expect(answers.map(({ status }) => status)).toEqual(answers.map(() => 404));
    }
    expect((await managed(owner, job.id)).applications).toMatchObject([{ status: "received" }]);
    // Learners and signed-out visitors have no such page at all.
    expect((await learner.get(`/me/jobs/${job.id}`)).status).toBe(403);
    expect((await (await demo()).get("/me/jobs")).status).toBe(403);
  });
});

describe("the applications that an employer gets", () => {
  it("show the name, the note and the CV, but no email address, and only public profiles have a link", async () => {
    const { site, signedIn, addJob, repositories } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { job } = await addJob(employer.user);
    const [open, hidden, suspended] = [
      await signedIn({ username: "open-person", displayName: "Open Person" }),
      await signedIn({ isPublic: false, displayName: "Hidden Person" }),
      await signedIn(),
    ];
    for (const { user } of [open, hidden, suspended]) {
      const application = anApplication(user.id, job.id, { note: `From ${user.displayName}` });
      await repositories.applications.create(realScope, application, anEvent(application.id));
    }
    await repositories.users.update(realScope, suspended.user.id, { status: "suspended" });

    const { applications } = await managed(employer, job.id);
    expect(applications.map(({ applicant, note, cv }) => [applicant.name, applicant.username, note, cv]).toSorted()).toEqual([
      ["Hidden Person", null, "From Hidden Person", "sample"],
      ["Open Person", "open-person", "From Open Person", "sample"],
    ]);
    const text = JSON.stringify((await employer.get(`/me/jobs/${job.id}`)).body);
    for (const { user } of [open, hidden]) expect(text).not.toContain(user.email);
    expect((await companiesOf(employer))[0]!.jobs[0]).toMatchObject({ applications: 2, newApplications: 2 });

    for (const status of ["interview", "rejected", "in_review", "in_review"]) {
      site.passTime(1);
      expect((await employer.patch(`/applications/${applications[0]!.id}/status`, { status })).status).toBe(204);
    }
    expect((await managed(employer, job.id)).applications[0]).toMatchObject({ status: "in_review" });
    expect((await repositories.applications.events([applications[0]!.id])).map(({ status }) => status)).toEqual(["received", "interview", "rejected", "in_review"]);
    expect((await companiesOf(employer))[0]!.jobs[0]).toMatchObject({ applications: 2, newApplications: 1 });
    for (const status of ["received", "withdrawn", "hired"]) {
      expect((await employer.patch(`/applications/${applications[0]!.id}/status`, { status })).status).toBe(400);
    }
  });
});

describe("many applications", () => {
  it("come 10 on a page, for the employer and for an admin", async () => {
    const { site, signedIn, addJob, repositories } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { job } = await addJob(employer.user);
    for (let index = 1; index <= 23; index += 1) {
      const applicant = await site.addUser({ displayName: `Person ${index}` });
      const application = anApplication(applicant.id, job.id, { createdAt: new Date(site.now().getTime() + index * 1000) });
      await repositories.applications.create(realScope, application, anEvent(application.id));
    }
    const admin = await signedIn({ role: "admin" });
    await turnOnTwoStep(site, admin.user);
    for (const [browser, path] of [[employer, "/me/jobs"], [admin, "/admin/jobs"]] as const) {
      const names: string[] = [];
      for (const [page, count] of [["", 10], ["?page=2", 10], ["?page=3", 3], ["?page=4", 0]] as const) {
        const { applications, applicationCount, pageSize } = managedJobSchema.parse((await browser.get(`${path}/${job.id}${page}`)).body);
        expect([applications.length, applicationCount, pageSize]).toEqual([count, 23, 10]);
        names.push(...applications.map(({ applicant }) => applicant.name));
      }
      expect(names).toEqual(Array.from({ length: 23 }, (_, index) => `Person ${23 - index}`));
      expect((await browser.get(`${path}/${job.id}?page=0`)).status).toBe(400);
    }
  });
});

describe("the practice copy", () => {
  it("is there for every new employer, is private, and nothing in it waits", async () => {
    const { site, signedIn } = await startJobSite();
    const employer = await signedIn({ role: "learner", welcomedAt: null });
    expect((await employer.post("/me/welcome", { displayName: "Rima", role: "employer" })).status).toBe(204);
    await site.mailbox("nobody");
    const [practice, ...others] = await companiesOf(employer);
    expect(others).toEqual([]);
    expect(practice).toMatchObject({ isPractice: true, isSample: true, status: "approved" });
    expect(practice!.jobs.map(({ applications }) => applications).toSorted()).toEqual([1, 3, 4]);

    const { id } = (await employer.post("/me/jobs", { ...aPost({ title: "Practice Job" }), companyId: practice!.id })).body;
    expect(await managed(employer, id)).toMatchObject({ status: "published", isPractice: true, isSample: true });
    expect((await jobsOf(employer, "?search=Practice+Job")).jobs).toMatchObject([{ id, isPrivate: true, isSample: true }]);
    expect((await jobsOf(employer)).total).toBe(24 + 4);
    const answered = (await managed(employer, practice!.jobs.find(({ applications }) => applications > 0)!.id)).applications[0]!;
    expect((await employer.patch(`/applications/${answered.id}/status`, { status: "offer" })).status).toBe(204);

    const about = { name: "New Name", website: null, about: "Still a made-up company to practice with." };
    expect((await employer.patch(`/me/companies/${practice!.id}`, about)).status).toBe(204);
    expect((await companiesOf(employer))[0]).toMatchObject({ name: "New Name", status: "approved" });

    for (const stranger of [await signedIn(), await signedIn({ role: "employer" }), site.openBrowser()]) {
      expect((await stranger.get(`/jobs/${id}`)).status).toBe(404);
      expect((await jobsOf(stranger)).total).toBe(24);
    }
    // It is no own company, so there is still room for the real one, which comes first.
    expect((await employer.post("/me/companies", aCompanyInput)).status).toBe(200);
    expect((await companiesOf(employer)).map(({ isPractice }) => isPractice)).toEqual([false, true]);
  });

  it("reaches older accounts with the nightly job, once, and learners never get one", async () => {
    const { site, signedIn } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const learner = await signedIn();
    expect(await companiesOf(employer)).toEqual([]);
    for (let night = 0; night < 2; night++) {
      await site.services.nightly.run();
      site.passTime(24 * 60);
      expect(await companiesOf(employer)).toMatchObject([{ isPractice: true, jobs: [{}, {}, {}] }]);
    }
    expect((await jobsOf(employer)).total).toBe(27);
    expect((await jobsOf(learner)).total).toBe(24);
  });
});

describe("the demo", () => {
  it("starts with a company, so the first step is to post a job, which waits for the admin of the visit", async () => {
    const { demo } = await startJobSite();
    const [visitor, other] = [await demo("employer"), await demo("employer")];
    const [company] = await companiesOf(visitor);
    expect(company).toMatchObject({ status: "approved", isSample: true, isPractice: false, jobs: [{}, {}, {}] });
    const { id } = (await visitor.post("/me/jobs", { ...aPost(), companyId: company!.id })).body;
    expect(await managed(visitor, id)).toMatchObject({ status: "pending", isSample: true });
    expect((await other.get(`/me/jobs/${id}`)).status).toBe(404);
    expect((await jobsOf(visitor)).total).toBe(27);
    const more = Array.from({ length: 12 }, () => visitor.post("/me/jobs", { ...aPost(), companyId: company!.id }));
    const answers = await Promise.all(more);
    expect(answers.filter(({ status }) => status === 200)).toHaveLength(6);
    expect(answers.find(({ status }) => status !== 200)!.body.error.message).toContain("10 jobs");
    // An own company works there too, and waits like a real one.
    expect((await visitor.post("/me/companies", aCompanyInput)).status).toBe(200);
    expect((await companiesOf(visitor)).map(({ status }) => status)).toEqual(["pending", "approved"]);
  });
});
