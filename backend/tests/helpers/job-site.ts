import { applicationListSchema, employerSchema, jobDetailsSchema, jobListSchema, type JobInput } from "@compilex/shared";
import type { Repositories } from "../../src/ports/database.ts";
import type { Scope } from "../../src/ports/scope.ts";
import type { User } from "../../src/ports/user-repository.ts";
import { aCompany, aJob } from "./jobs.ts";
import { realScope } from "./people.ts";
import { startSite, type Browser, type Site } from "./start-site.ts";

/** The site with the sample world, and quick ways to be somebody and to have a job. */
export async function startJobSite(options: Parameters<typeof startSite>[0] = {}) {
  const site = await startSite(options);
  await site.services.sampleWorld.save();
  const { repositories } = site.database;

  return {
    site,
    repositories,
    visitor: () => site.openBrowser(),
    signedIn: async (changes: Parameters<typeof site.addUser>[0] = {}) => {
      const browser = site.openBrowser();
      const user = await site.addUser(changes);
      await site.enterAs(browser, user);
      return Object.assign(browser, { user });
    },
    demo: async (role = "learner") => {
      const browser = site.openBrowser();
      await browser.post("/demo/enter", { role });
      return browser;
    },
    addJob: (owner: User, changes: AddedJob = {}) => addJob(repositories, owner, changes),
  };
}

interface AddedJob {
  company?: Parameters<typeof aCompany>[1];
  job?: Parameters<typeof aJob>[1];
  scope?: Scope;
}

export async function turnOnTwoStep(site: Site, { id }: User) {
  const { twoFactor } = site.database.repositories;
  await twoFactor.start(id, "x");
  await twoFactor.enable(id, { enabledAt: site.now(), step: 1, recoveryCodeHashes: ["x"] });
}

/** A company with one job, straight into the database. */
async function addJob({ companies, jobs }: Repositories, owner: User, { company: about, job: changes, scope = realScope }: AddedJob) {
  const company = aCompany(owner.id, about);
  const job = aJob(company.id, changes);
  await companies.create(scope, company);
  await jobs.create(scope, job);
  return { company, job };
}

export const jobsOf = async (browser: Browser, query = "") => jobListSchema.parse((await browser.get(`/jobs${query}`)).body);
export const jobOf = async (browser: Browser, id: string) => jobDetailsSchema.parse((await browser.get(`/jobs/${id}`)).body);
export const applicationsOf = async (browser: Browser) =>
  applicationListSchema.parse((await browser.get("/me/applications")).body).applications;
export const companiesOf = async (browser: Browser) => employerSchema.parse((await browser.get("/me/jobs")).body).companies;

/** The first job of the sample world with these words. */
export async function sampleJob(browser: Browser, words = "Game Developer Intern") {
  const { jobs } = await jobsOf(browser, `?search=${encodeURIComponent(words)}`);
  if (!jobs[0]) throw new Error(`No job fits ${words}`);
  return jobs[0];
}

export const aPost = (changes: Partial<JobInput> = {}): JobInput => ({
  title: "Rain Map Developer",
  location: "Sylhet",
  isRemote: false,
  type: "full_time",
  level: "entry",
  salary: null,
  skills: ["SQL", "Maps"],
  description: "You draw maps that show where it rains. You work with two other people and a lot of tea.",
  closesOn: null,
  isDraft: false,
  ...changes,
});
