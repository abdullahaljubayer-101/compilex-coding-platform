import { managedJobSchema, type TurnedDown } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { aPdf, anApplication, anEvent } from "../helpers/jobs.ts";
import { aPost, applicationsOf, companiesOf, jobsOf, startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { onlyReal, realScope } from "../helpers/people.ts";

const secrets = ["Nadia Secret", "nadia-secret", "Only for the employer", "sample-cv", "secret-cv.pdf"];

/** An employer with an approved company and an approved job, for which somebody has applied with an own CV. */
async function startStory() {
  const world = await startJobSite();
  const { site, signedIn, repositories } = world;
  const admin = await signedIn({ role: "admin" });
  await turnOnTwoStep(site, admin.user);
  const employer = await signedIn({ role: "employer" });
  const learner = await signedIn({ displayName: "Nadia Secret", username: "nadia-secret" });
  const { company, job } = await world.addJob(employer.user);
  const { id: cvFileId } = (await learner.upload(aPdf("my life"), "secret-cv.pdf")).body;
  const application = anApplication(learner.user.id, job.id, { usesSampleCv: false, cvFileId, note: "Only for the employer" });
  await repositories.applications.create(realScope, application, anEvent(application.id));
  // Made before anything happens. It works for a minute, so the time does not end it in these tests.
  const { path: oldLink } = (await employer.post(`/applications/${application.id}/cv-link`)).body;

  const decide = async (kind: "companies" | "jobs", isApproved: boolean) => {
    const id = kind === "jobs" ? job.id : company.id;
    const found = kind === "jobs" ? await repositories.jobs.find(realScope, id) : await repositories.companies.find(realScope, id);
    const decision = { isApproved, note: isApproved ? "" : "This does not fit here.", seen: found!.updatedAt.toISOString() };
    expect((await admin.post(`/admin/${kind}/${id}/decision`, decision)).status).toBe(204);
    site.passTime(1 / 60);
  };
  const about = { website: null, about: "We draw maps for people who walk in the rain." };

  return {
    ...{ ...world, admin, employer, learner, company, job, application, oldLink, decide },
    editCompany: (name = "Umbrella World") => employer.patch(`/me/companies/${company.id}`, { ...about, name }),
    editJob: (changes: Parameters<typeof aPost>[0] = {}) => employer.patch(`/me/jobs/${job.id}`, aPost(changes)),
    closeJob: () => employer.post(`/me/jobs/${job.id}/close`),
    readJob: async () => managedJobSchema.parse((await employer.get(`/me/jobs/${job.id}`)).body),
  };
}
type Story = Awaited<ReturnType<typeof startStory>>;

/** Nothing about the applicant reaches the employer, by any way there is. */
async function expectNoAccess({ employer, application, oldLink, job, readJob, repositories }: Story, hiddenBecause: TurnedDown) {
  expect(await readJob()).toMatchObject({ hiddenBecause, applications: [] });
  const overview = (await companiesOf(employer))[0]!.jobs.find(({ id }) => id === job.id);
  expect(overview).toMatchObject({ hiddenBecause, applications: 0, newApplications: 0 });
  const answers = [
    await employer.get(`/me/jobs/${job.id}`),
    await employer.get("/me/jobs"),
    await employer.get(oldLink),
    await employer.post(`/applications/${application.id}/cv-link`),
    await employer.patch(`/applications/${application.id}/status`, { status: "offer" }),
  ];
  expect(answers.map(({ status }) => status)).toEqual([200, 200, 404, 404, 403]);
  for (const { body } of answers) for (const secret of secrets) expect(JSON.stringify(body)).not.toContain(secret);
  expect((await repositories.applications.find(realScope, application.id))!.status).toBe("received");
}

async function expectAccess({ employer, application, readJob }: Story) {
  expect(await readJob()).toMatchObject({ hiddenBecause: null, applications: [{ applicant: { name: "Nadia Secret" }, note: "Only for the employer", cv: "own" }] });
  expect((await companiesOf(employer))[0]!.jobs[0]).toMatchObject({ hiddenBecause: null, applications: 1 });
  const { path } = (await employer.post(`/applications/${application.id}/cv-link`)).body;
  expect((await employer.get(path)).body).toEqual(aPdf("my life"));
  expect((await employer.patch(`/applications/${application.id}/status`, { status: "in_review" })).status).toBe(204);
}

/** They have done nothing wrong, so nothing changes for them. An admin can still look, and it is written down. */
async function expectOthersKeepTheirs({ learner, admin, application, repositories }: Story) {
  const own = (await applicationsOf(learner)).find(({ id }) => id === application.id);
  expect(own).toMatchObject({ jobTitle: "Map Developer", company: "Umbrella Maps", note: "Only for the employer", cvName: "secret-cv.pdf" });
  const ownLink = (await learner.post(`/applications/${application.id}/cv-link`)).body.path;
  expect((await learner.get(ownLink)).body).toEqual(aPdf("my life"));
  const { path } = (await admin.post(`/admin/applications/${application.id}/cv-link`)).body;
  expect((await admin.get(path)).body).toEqual(aPdf("my life"));
  expect((await repositories.audit.list(onlyReal, { limit: 1, offset: 0 })).entries[0]).toMatchObject({ action: "cv.opened", targetId: application.id });
}

describe("after an admin has said no", () => {
  it("to the company, its employer loses all applications at once, and nobody else loses anything", async () => {
    const story = await startStory();
    expect((await story.employer.get(story.oldLink)).status).toBe(200);
    await story.decide("companies", false);
    await expectNoAccess(story, "company");
    await expectOthersKeepTheirs(story);
  });

  it("to the company, a change of the company brings nothing back", async () => {
    const story = await startStory();
    await story.decide("companies", false);
    expect((await story.editCompany()).status).toBe(204);
    expect((await companiesOf(story.employer))[0]!.status).toBe("pending");
    await expectNoAccess(story, "company");
    // Not even a change of the job, which has its own approval.
    await story.editJob();
    await story.closeJob();
    await expectNoAccess(story, "company");
  });

  it("to the job alone, its employer loses the applications of this job, but not of others", async () => {
    const story = await startStory();
    const { repositories, company, learner, employer } = story;
    const { id: other } = (await employer.post("/me/jobs", { ...aPost(), companyId: company.id })).body;
    const application = anApplication(learner.user.id, other);
    await repositories.applications.create(realScope, application, anEvent(application.id));
    await story.decide("jobs", false);
    expect((await companiesOf(employer))[0]!.jobs.find(({ id }) => id === other)).toMatchObject({ hiddenBecause: null, applications: 1 });
    expect((await employer.post(`/applications/${application.id}/cv-link`)).status).toBe(200);
    await expectNoAccess(story, "job");
    await expectOthersKeepTheirs(story);
  });

  it("to the job, changing it, saving it as a draft or closing it brings nothing back", async () => {
    const story = await startStory();
    await story.decide("jobs", false);
    const steps = [() => story.editJob({ title: "Another Title" }), () => story.editJob({ isDraft: true }), story.closeJob, () => story.editJob()];
    for (const step of steps) {
      expect((await step()).status).toBe(204);
      await expectNoAccess(story, "job");
    }
  });

  it("only a new yes brings the applications back, for the company and for the job", async () => {
    const story = await startStory();
    await story.decide("companies", false);
    await story.decide("jobs", false);
    await story.editCompany();
    await story.decide("companies", true);
    await expectNoAccess(story, "job");
    await story.editJob();
    await story.decide("jobs", true);
    await expectAccess(story);
  });
});

describe("without a no", () => {
  it("a job that was closed, or whose last day is over, keeps its applications", async () => {
    const closed = await startStory();
    await closed.closeJob();
    await expectAccess(closed);

    const over = await startStory();
    await over.repositories.jobs.update(realScope, over.job.id, { closesAt: new Date("2027-01-09T18:00:00Z"), updatedAt: over.site.now() });
    expect((await over.readJob()).status).toBe("closed");
    await expectAccess(over);
  });

  it("a change that waits for a new yes takes nothing away", async () => {
    const story = await startStory();
    await story.editCompany();
    await story.editJob();
    expect(await story.readJob()).toMatchObject({ status: "pending", company: { status: "pending" } });
    await expectAccess(story);
  });
});

describe("somebody who is not an employer any more", () => {
  it.each(["learner", "admin"] as const)("opens no received CV as %s, and the jobs are not shown to others", async (role) => {
    const story = await startStory();
    const { repositories, employer, learner, job, application, oldLink, visitor } = story;
    expect((await jobsOf(learner, "?search=map")).jobs.map(({ id }) => id)).toContain(job.id);
    await repositories.users.update(realScope, employer.user.id, { role });

    expect((await employer.get(oldLink)).status).toBe(404);
    expect([403, 404]).toContain((await employer.post(`/applications/${application.id}/cv-link`)).status);
    for (const answer of [await employer.get("/me/jobs"), await employer.get(`/me/jobs/${job.id}`), await employer.patch(`/applications/${application.id}/status`, { status: "offer" })]) {
      expect(answer.status).toBe(403);
    }
    for (const browser of [learner, employer, visitor()]) {
      expect((await browser.get(`/jobs/${job.id}`)).status).toBe(404);
      expect((await jobsOf(browser)).jobs.map(({ id }) => id)).not.toContain(job.id);
      expect(String((await browser.get("/jobs/export.csv")).body)).not.toContain(job.id);
    }
    const late = await learner.post(`/jobs/${job.id}/applications`, { cvId: "sample", note: "" });
    expect(late.status).toBe(404);
    expect(await applicationsOf(learner)).toMatchObject([{ jobTitle: "Map Developer", jobId: null }]);
  });
});
