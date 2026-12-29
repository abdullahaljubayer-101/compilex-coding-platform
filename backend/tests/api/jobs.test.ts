import { describe, expect, it } from "vitest";
import { jobOf, jobsOf, sampleJob, startJobSite } from "../helpers/job-site.ts";
import type { Browser } from "../helpers/start-site.ts";

/** Without the first sign and split into lines, still with the quotes. */
async function exportOf(browser: Browser, query = "") {
  const { status, headers, body } = await browser.get(`/jobs/export.csv${query}`);
  return { status, headers, lines: String(body).trim().split("\r\n") };
}

describe("the job board", () => {
  it("shows the sample jobs to everyone, the newest first, with 10 on a page", async () => {
    const { visitor } = await startJobSite();
    const browser = visitor();
    const pages = await Promise.all([1, 2, 3, 4].map((page) => jobsOf(browser, `?page=${page}`)));
    expect(pages.map(({ jobs }) => jobs.length)).toEqual([10, 10, 4, 0]);
    const all = pages.flatMap(({ jobs }) => jobs);
    expect(all.map(({ publishedAt }) => publishedAt)).toEqual(all.map(({ publishedAt }) => publishedAt).toSorted().toReversed());
    expect(new Set(all.map(({ id }) => id)).size).toBe(24);
    for (const { total, pageSize } of pages) expect([total, pageSize]).toEqual([24, 10]);
    for (const job of all) expect(job).toMatchObject({ isSample: true, isPrivate: false, application: null });
  });

  it("searches and filters, and refuses filters that do not exist", async () => {
    const { visitor } = await startJobSite();
    const browser = visitor();
    const found = await jobsOf(browser, "?search=mango%20intern&type=internship&level=entry&place=on_site");
    expect(found.jobs.map(({ title, company }) => [title, company])).toEqual([["Game Developer Intern", "Mango Comet Games"]]);
    expect((await jobsOf(browser, "?place=remote")).jobs.every(({ isRemote }) => isRemote)).toBe(true);
    expect((await jobsOf(browser, "?search=no-such-job")).total).toBe(0);
    for (const query of ["?type=nothing", "?level=1", "?place=moon", "?page=0", "?page=x", `?search=${"a".repeat(101)}`, "?search=%00"]) {
      expect([query, (await browser.get(`/jobs${query}`)).status]).toEqual([query, 400]);
    }
  });

  it("shows one job with its company, and says the same for every id that nobody may see", async () => {
    const { visitor, signedIn, addJob } = await startJobSite();
    const browser = visitor();
    const { id } = await sampleJob(browser);
    expect(await jobOf(browser, id)).toMatchObject({
      title: "Game Developer Intern",
      aboutCompany: { name: "Mango Comet Games", website: null, isSample: true },
      isAutomatic: true,
      isYours: false,
    });
    expect((await jobOf(browser, id)).description).toContain("sharing fruit");

    const { user } = await signedIn({ role: "employer" });
    const ids = [
      (await addJob(user, {})).job.id,
      (await addJob(user, { job: { status: "draft" } })).job.id,
      crypto.randomUUID(),
      "not-an-id",
      "%00",
    ];
    const answers = await Promise.all(ids.map((id) => browser.get(`/jobs/${id}`)));
    for (const { status, body } of answers) expect([status, body.error.message]).toEqual([404, "This job does not exist or is closed."]);
  });

  it("shows real jobs only to real accounts, and never in the demo, not even in a count or in the file", async () => {
    const { visitor, signedIn, demo, addJob } = await startJobSite();
    const employer = await signedIn({ role: "employer" });
    const { job } = await addJob(employer.user, { company: { name: "Real Rivers" }, job: { title: "Real Job" } });
    const before = { visitor: 24, demo: (await jobsOf(await demo())).total };

    const learner = await signedIn();
    expect((await jobsOf(learner)).total).toBe(25);
    expect(await jobOf(learner, job.id)).toMatchObject({ isSample: false, isPrivate: false, isAutomatic: false, isYours: false });
    expect(await jobOf(employer, job.id)).toMatchObject({ isYours: true });
    expect((await exportOf(learner)).lines).toHaveLength(26);

    for (const [browser, total] of [[visitor(), before.visitor], [await demo(), before.demo], [await demo("employer"), before.demo], [await demo("admin"), before.demo]] as const) {
      expect((await jobsOf(browser)).total).toBe(total);
      expect((await jobsOf(browser, "?search=Real")).total).toBe(0);
      expect((await browser.get(`/jobs/${job.id}`)).status).toBe(404);
      const { lines } = await exportOf(browser);
      expect(lines).toHaveLength(total + 1);
      expect(lines.join()).not.toContain("Real Rivers");
    }
  });

  it("closes a job after its last day in Dhaka", async () => {
    const { site, signedIn, addJob } = await startJobSite();
    const { user } = await signedIn({ role: "employer" });
    // It is noon there on 10 January.
    const { job } = await addJob(user, { job: { closesAt: new Date("2027-01-10T18:00:00Z") } });
    const learner = await signedIn();
    expect((await jobOf(learner, job.id)).closesOn).toBe("2027-01-10");
    site.passTime(11 * 60 + 59);
    expect((await learner.get(`/jobs/${job.id}`)).status).toBe(200);
    site.passTime(1);
    expect((await learner.get(`/jobs/${job.id}`)).status).toBe(404);
  });
});

describe("the file with the jobs", () => {
  it("has all jobs that fit the filters, and the browser saves it", async () => {
    const { visitor } = await startJobSite();
    const { status, headers, lines } = await exportOf(visitor(), "?type=internship");
    expect(status).toBe(200);
    expect(headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(headers.get("Content-Disposition")).toBe('attachment; filename=compilex-jobs-2027-01-10.csv');
    expect(lines[0]).toContain('"Title","Company","Location","Remote","Type","Level","Salary","Skills","Posted on","Last day to apply","Sample","Link"');
    expect(lines).toHaveLength(5);
    const [game] = lines.filter((line) => line.includes("Mango Comet Games"));
    expect(game).toContain('"Game Developer Intern","Mango Comet Games","Dhaka","no","Internship","Entry level","BDT 20,000 a month","JavaScript, Canvas, Git",');
    expect(game).toMatch(/"yes","https:\/\/compilex\.example\.com\/jobs\/[\da-f-]{36}"$/);
  });

  it("holds no formula, whatever an employer has written", async () => {
    const { signedIn, addJob } = await startJobSite();
    const { user } = await signedIn({ role: "employer" });
    const evil = '=HYPERLINK("https://evil.example","Click")';
    await addJob(user, { company: { name: "@SUM(1)" }, job: { title: evil, location: "+1", salary: "-1", skills: ["=1", "C++"] } });
    const { lines } = await exportOf(await signedIn(), "?search=evil.example");
    expect(lines[1]).toContain(`"'=HYPERLINK(""https://evil.example"",""Click"")","'@SUM(1)","'+1","no","Full-time","Entry level","'-1","'=1, C++"`);
  });

  it("can be asked for 20 times in 10 minutes from one address", async () => {
    const { site } = await startJobSite();
    const browser = site.openBrowser("203.0.113.9");
    for (let count = 0; count < 20; count++) expect((await exportOf(browser)).status).toBe(200);
    expect((await browser.get("/jobs/export.csv")).status).toBe(429);
    expect((await exportOf(site.openBrowser("203.0.113.10"))).status).toBe(200);
  });
});
