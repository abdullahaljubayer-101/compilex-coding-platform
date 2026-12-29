import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import type { JobSearch } from "../../../src/ports/job-repository.ts";
import { liveWorkspace, sampleWorkspace, type Scope } from "../../../src/ports/scope.ts";
import type { NewUser } from "../../../src/ports/user-repository.ts";
import { aCompany, aFile, aJob, anApplication, anEvent } from "../../helpers/jobs.ts";
import { aUser, demoScope, realScope, signedOutScope } from "../../helpers/people.ts";

const day = (number: number) => new Date(Date.UTC(2027, 0, number));
const now = day(10);
const everything = { words: [], now, limit: 50, offset: 0 };

/** Companies, jobs, applications, CV files and the log of the admins. */
export function describeJobs(database: () => Database) {
  describe("jobs", () => {
    let repositories: Repositories;
    beforeEach(() => {
      repositories = database().repositories;
    });
    /** The newest applications for a job. */
    const receivedFor = async (scope: Scope, jobId: string) =>
      (await repositories.applications.ofJob(scope, jobId, { limit: 50, offset: 0 })).applications;

    async function person(scope: Scope, username: string, changes: Partial<NewUser> = {}) {
      const user = aUser({ username, ...changes });
      await repositories.users.create(scope, user);
      return user;
    }

    async function samplePerson(username = "karen-sample", changes: Partial<NewUser> = {}) {
      const user = aUser({ username, isSample: true, role: "employer", ...changes });
      await repositories.users.saveSamples([user]);
      return user;
    }

    /** An employer with an approved company. */
    async function employer(scope: Scope, username: string, changes: Parameters<typeof aCompany>[1] = {}) {
      const owner = await person(scope, username, { role: "employer" });
      const company = aCompany(owner.id, changes);
      await repositories.companies.create(scope, company);
      return { owner, company };
    }

    async function post(scope: Scope, companyId: string, changes: Parameters<typeof aJob>[1] = {}) {
      const job = aJob(companyId, changes);
      await repositories.jobs.create(scope, job);
      return job;
    }

    async function apply(scope: Scope, applicantId: string, jobId: string, changes: Parameters<typeof anApplication>[2] = {}) {
      const application = anApplication(applicantId, jobId, changes);
      expect(await repositories.applications.create(scope, application, anEvent(application.id))).toBe(true);
      return application;
    }

    const titles = async (scope: Scope, search: Partial<JobSearch> = {}) => {
      const { jobs, total } = await repositories.jobs.search(scope, { ...everything, ...search });
      expect(total).toBeGreaterThanOrEqual(jobs.length);
      return jobs.map(({ title }) => title);
    };

    describe("companies", () => {
      it("are found by their owner and inside the scope only", async () => {
        const { companies } = repositories;
        const { owner, company } = await employer(realScope, "nadia");
        const saved = { ...company, workspaceId: liveWorkspace };
        expect(await companies.owned(realScope, owner.id)).toEqual([saved]);
        expect(await companies.find(realScope, company.id)).toEqual(saved);
        for (const scope of [signedOutScope, demoScope(randomUUID())]) {
          expect(await companies.owned(scope, owner.id)).toEqual([]);
          expect(await companies.find(scope, company.id)).toBeNull();
          expect(await companies.list(scope, { status: "approved", limit: 10, offset: 0 })).toEqual({ companies: [], total: 0 });
        }
        expect(await companies.owned(realScope, randomUUID())).toEqual([]);
        await expect(companies.create(realScope, aCompany(randomUUID()))).rejects.toThrow();
        await expect(companies.create(signedOutScope, aCompany(owner.id))).rejects.toThrow();
      });

      it("are listed by status with their owner and jobs, whoever waits longest first", async () => {
        const { companies } = repositories;
        const { company: second } = await employer(realScope, "omar", { status: "pending", updatedAt: day(5) });
        const { company: first } = await employer(realScope, "nadia", { status: "pending", updatedAt: day(4) });
        await employer(realScope, "lena");
        await post(realScope, first.id, { status: "draft" });
        const page = (offset: number) => companies.list(realScope, { status: "pending", limit: 1, offset });
        expect(await page(0)).toMatchObject({ total: 2, companies: [{ id: first.id, ownerName: "Some Person", jobs: 1 }] });
        expect(await page(1)).toMatchObject({ total: 2, companies: [{ id: second.id, jobs: 0 }] });
      });

      it("change only in the own workspace, and not when somebody else was faster", async () => {
        const { companies } = repositories;
        const { company } = await employer(realScope, "nadia", { status: "pending" });
        const change = { status: "approved" as const, reviewNote: "Welcome", turnedDownAt: day(2), updatedAt: day(3) };
        for (const scope of [signedOutScope, demoScope(randomUUID())]) expect(await companies.update(scope, company.id, change)).toBe(false);
        expect(await companies.update(realScope, company.id, change, day(1))).toBe(false);
        expect(await companies.update(realScope, company.id, change, company.updatedAt)).toBe(true);
        expect(await companies.update(realScope, company.id, change, company.updatedAt)).toBe(false);
        expect(await companies.find(realScope, company.id)).toEqual({ ...company, ...change, workspaceId: liveWorkspace });
        expect(await companies.update(realScope, company.id, { website: null, updatedAt: day(4) })).toBe(true);
        expect(await companies.find(realScope, company.id)).toMatchObject({ website: null, name: company.name, status: "approved", turnedDownAt: day(2) });
      });
    });

    describe("the search", () => {
      it("finds only jobs that are open", async () => {
        const { company } = await employer(realScope, "nadia");
        await post(realScope, company.id, { title: "Open" });
        await post(realScope, company.id, { title: "Open until tomorrow", closesAt: day(11), publishedAt: day(1) });
        await post(realScope, company.id, { title: "Over", closesAt: now });
        for (const status of ["draft", "pending", "rejected", "closed"] as const) await post(realScope, company.id, { title: status, status });
        for (const status of ["pending", "rejected"] as const) {
          const { company } = await employer(realScope, `company-${status}`, { status });
          await post(realScope, company.id, { title: `Company ${status}` });
        }
        const owners = { suspended: { status: "suspended" }, learning: { role: "learner" }, admin: { role: "admin" } } as const;
        const hidden: string[] = [];
        for (const [name, change] of Object.entries(owners)) {
          const { owner, company } = await employer(realScope, name);
          hidden.push((await post(realScope, company.id, { title: name })).id);
          await repositories.users.update(realScope, owner.id, change);
        }

        expect(await titles(realScope)).toEqual(["Open", "Open until tomorrow"]);
        for (const id of hidden) expect(await repositories.jobs.findOpen(realScope, id, now)).toBeNull();
        expect(await repositories.jobs.openOnes(realScope, hidden, now)).toEqual(new Set());
      });

      it("shows each reader exactly the own world", async () => {
        const { jobs, companies } = repositories;
        const [visit, otherVisit] = [demoScope(randomUUID()), demoScope(randomUUID())];
        const karen = await samplePerson();
        const sampleCompany = aCompany(karen.id, { isSample: true });
        const sampleJob = aJob(sampleCompany.id, { title: "sample", isSample: true });
        await companies.saveSamples([sampleCompany]);
        await jobs.saveSamples([sampleJob]);
        const ids: Record<string, string> = { sample: sampleJob.id };
        for (const [title, scope] of [["real", realScope], ["visit", visit], ["other visit", otherVisit]] as const) {
          const { company } = await employer(scope, "somebody");
          ids[title] = (await post(scope, company.id, { title, publishedAt: day(3) })).id;
        }
        const worlds = [
          [signedOutScope, ["sample"]],
          [realScope, ["real", "sample"]],
          [visit, ["visit", "sample"]],
          [otherVisit, ["other visit", "sample"]],
        ] as const;
        for (const [scope, expected] of worlds) {
          expect(await titles(scope)).toEqual(expected);
          expect((await jobs.search(scope, { ...everything, limit: 1 })).total).toBe(expected.length);
          expect((await jobs.list(scope, { statuses: ["published"], limit: 10, offset: 0 })).total).toBe(expected.length);
          for (const [title, id] of Object.entries(ids)) {
            const isSeen = (expected as readonly string[]).includes(title);
            expect((await jobs.findOpen(scope, id, now)) !== null).toBe(isSeen);
            expect((await jobs.find(scope, id)) !== null).toBe(isSeen);
            expect((await jobs.openOnes(scope, [id], now)).has(id)).toBe(isSeen);
          }
        }
      });

      it("needs every word, in the title, the company, the place or a skill", async () => {
        const { company } = await employer(realScope, "nadia", { name: "Quiet Rivers" });
        await post(realScope, company.id, { title: "Backend Developer", skills: ["C++", "100% SQL"], location: "Sylhet" });
        await post(realScope, company.id, { title: "Tester", skills: ["Patience"], location: "Dhaka", publishedAt: day(1) });
        const find = (...words: string[]) => titles(realScope, { words });
        expect(await find("BACKEND")).toEqual(["Backend Developer"]);
        expect(await find("rivers", "patience")).toEqual(["Tester"]);
        expect(await find("sylhet", "patience")).toEqual([]);
        expect(await find("c++")).toEqual(["Backend Developer"]);
        // These signs mean something in a pattern of the database.
        expect(await find("0%")).toEqual(["Backend Developer"]);
        expect(await find("%")).toEqual(["Backend Developer"]);
        expect(await find("_")).toEqual([]);
        expect(await find("\\")).toEqual([]);
        expect(await find("rivers")).toEqual(["Backend Developer", "Tester"]);
      });

      it("filters by type, level and place, and goes through the pages with the newest first", async () => {
        const { company } = await employer(realScope, "nadia");
        await post(realScope, company.id, { title: "A", type: "internship", publishedAt: day(3) });
        await post(realScope, company.id, { title: "B", level: "senior", isRemote: true, publishedAt: day(5) });
        await post(realScope, company.id, { title: "C", isRemote: true, publishedAt: day(4) });
        expect(await titles(realScope)).toEqual(["B", "C", "A"]);
        expect(await titles(realScope, { type: "internship" })).toEqual(["A"]);
        expect(await titles(realScope, { level: "senior" })).toEqual(["B"]);
        expect(await titles(realScope, { place: "remote" })).toEqual(["B", "C"]);
        expect(await titles(realScope, { place: "on_site" })).toEqual(["A"]);
        expect(await titles(realScope, { place: "remote", level: "entry" })).toEqual(["C"]);
        const { jobs, total } = await repositories.jobs.search(realScope, { ...everything, limit: 2, offset: 2 });
        expect([jobs.map(({ title }) => title), total]).toEqual([["A"], 3]);
      });
    });

    describe("one job", () => {
      it("comes back with its company and its skills in their order", async () => {
        const { company } = await employer(realScope, "nadia");
        const job = await post(realScope, company.id, { skills: ["Zig", "Ada", "C"], closesAt: day(20), salary: "By agreement" });
        const expected = { ...job, workspaceId: liveWorkspace };
        expect(await repositories.jobs.find(realScope, job.id)).toEqual({ ...expected, company: { ...company, workspaceId: liveWorkspace } });
        expect(await repositories.jobs.ofCompanies(realScope, [company.id])).toEqual([expected]);
        expect(await repositories.jobs.ofCompanies(signedOutScope, [company.id])).toEqual([]);
        expect(await repositories.jobs.ofCompanies(realScope, [])).toEqual([]);
        await expect(repositories.jobs.create(realScope, aJob(randomUUID()))).rejects.toThrow();
      });

      it("changes only in the own workspace, and not when somebody else was faster", async () => {
        const { jobs } = repositories;
        const { company } = await employer(realScope, "nadia");
        const job = await post(realScope, company.id, { status: "pending" });
        const change = { skills: ["Rust"], status: "published" as const, turnedDownAt: day(3), updatedAt: day(4) };
        for (const scope of [signedOutScope, demoScope(randomUUID())]) expect(await jobs.update(scope, job.id, change)).toBe(false);
        expect(await jobs.update(realScope, job.id, change, day(3))).toBe(false);
        expect((await jobs.find(realScope, job.id))?.skills).toEqual(["TypeScript", "SQL"]);
        expect(await jobs.update(realScope, job.id, change, job.updatedAt)).toBe(true);
        expect(await jobs.find(realScope, job.id)).toMatchObject({ ...change, title: job.title });
        await jobs.update(realScope, job.id, { status: "closed", updatedAt: day(5) });
        expect(await jobs.find(realScope, job.id)).toMatchObject({ skills: ["Rust"], status: "closed", turnedDownAt: day(3) });
      });

      it("waits for the admin in the order of the last change", async () => {
        const { company } = await employer(realScope, "nadia");
        await post(realScope, company.id, { title: "second", status: "pending", updatedAt: day(6) });
        await post(realScope, company.id, { title: "first", status: "pending", updatedAt: day(5) });
        await post(realScope, company.id, { title: "draft", status: "draft" });
        const { jobs, total } = await repositories.jobs.list(realScope, { statuses: ["pending"], limit: 1, offset: 0 });
        expect([jobs[0]?.title, jobs[0]?.company.name, total]).toEqual(["first", "Umbrella Maps", 2]);
      });
    });

    describe("applications", () => {
      it("come in pages, the newest first, with the number on all pages", async () => {
        const { applications } = repositories;
        const { company } = await employer(realScope, "nadia");
        const job = await post(realScope, company.id);
        for (let index = 1; index <= 5; index += 1) {
          await apply(realScope, (await person(realScope, `person-${index}`)).id, job.id, { createdAt: day(index) });
        }
        const page = async (offset: number) => {
          const { applications: found, total } = await applications.ofJob(realScope, job.id, { limit: 2, offset });
          return [found.map(({ applicant }) => applicant.username), total];
        };
        expect(await page(0)).toEqual([["person-5", "person-4"], 5]);
        expect(await page(4)).toEqual([["person-1"], 5]);
        expect(await page(6)).toEqual([[], 5]);
      });

      it("are kept once for each person and job, also when many arrive at the same moment", async () => {
        const { applications } = repositories;
        const { company } = await employer(realScope, "nadia");
        const [job, otherJob] = [await post(realScope, company.id), await post(realScope, company.id)];
        const omar = await person(realScope, "omar");
        const tries = await Promise.all(
          Array.from({ length: 8 }, () => {
            const application = anApplication(omar.id, job.id);
            return applications.create(realScope, application, anEvent(application.id));
          }),
        );
        expect(tries.filter(Boolean)).toHaveLength(1);
        const [saved] = await applications.ofApplicant(omar.id);
        expect(await applications.events([saved!.id])).toHaveLength(1);
        expect(await applications.count(realScope, [job.id])).toEqual(new Map([[job.id, { total: 1, received: 1 }]]));
        await apply(realScope, omar.id, otherJob.id, { createdAt: day(5) });
        expect((await applications.ofApplicant(omar.id)).map(({ jobId }) => jobId)).toEqual([otherJob.id, job.id]);
        expect((await applications.ofApplicantFor(omar.id, [job.id, randomUUID()])).map(({ jobId }) => jobId)).toEqual([job.id]);
        expect(await applications.ofApplicantFor(omar.id, [])).toEqual([]);
        await expect(applications.create(realScope, anApplication(omar.id, randomUUID()), anEvent(randomUUID()))).rejects.toThrow();
      });

      it("reach only readers of the same world, and nobody who is suspended is in them", async () => {
        const { applications, companies, jobs, users } = repositories;
        const visit = demoScope(randomUUID());
        const karen = await samplePerson();
        const maya = await samplePerson("maya-sample", { role: "learner" });
        const company = aCompany(karen.id, { isSample: true });
        const job = aJob(company.id, { isSample: true });
        await companies.saveSamples([company]);
        await jobs.saveSamples([job]);
        const ofMaya = anApplication(maya.id, job.id, { status: "interview" });
        await applications.replaceSamples([ofMaya], [anEvent(ofMaya.id)]);
        const real = await apply(realScope, (await person(realScope, "real", { isPublic: false })).id, job.id, { createdAt: day(5) });
        const visitor = await apply(visit, (await person(visit, "visitor")).id, job.id, { createdAt: day(5) });
        const suspended = await person(realScope, "suspended");
        await apply(realScope, suspended.id, job.id);
        await users.update(realScope, suspended.id, { status: "suspended" });

        const seen = async (scope: Scope) => {
          const found = await receivedFor(scope, job.id);
          expect((await applications.count(scope, [job.id])).get(job.id)?.total).toBe(found.length);
          return found.map(({ applicant }) => applicant.username);
        };
        expect(await seen(realScope)).toEqual(["real", "maya-sample"]);
        expect(await seen(visit)).toEqual(["visitor", "maya-sample"]);
        expect(await seen(signedOutScope)).toEqual(["maya-sample"]);
        expect((await receivedFor(realScope, job.id))[0]).toEqual({
          ...real,
          workspaceId: liveWorkspace,
          applicant: { displayName: "Some Person", username: "real", isPublic: false, isSample: false },
        });
        expect(await applications.find(visit, real.id)).toBeNull();
        expect(await applications.find(realScope, visitor.id)).toBeNull();
        expect(await applications.find(visit, visitor.id)).toMatchObject({ id: visitor.id });
      });

      it("change their status once, remember when, and stop counting after they were taken back", async () => {
        const { applications } = repositories;
        const { company } = await employer(realScope, "nadia");
        const job = await post(realScope, company.id);
        const { id } = await apply(realScope, (await person(realScope, "omar")).id, job.id);
        const review = anEvent(id, "in_review", day(3));
        expect(await applications.setStatus(demoScope(randomUUID()), review, ["received"])).toBe(false);
        expect(await applications.setStatus(realScope, review, ["interview"])).toBe(false);
        expect(await applications.setStatus(realScope, review, ["received", "interview"])).toBe(true);
        expect(await applications.setStatus(realScope, anEvent(id, "offer", day(4)), ["received"])).toBe(false);
        expect(await applications.count(realScope, [job.id])).toEqual(new Map([[job.id, { total: 1, received: 0 }]]));

        await applications.setStatus(realScope, anEvent(id, "withdrawn", day(5)), ["in_review"]);
        expect(await applications.find(realScope, id)).toMatchObject({ status: "withdrawn", updatedAt: day(5) });
        expect((await applications.events([id])).map(({ status }) => status)).toEqual(["received", "in_review", "withdrawn"]);
        expect(await applications.count(realScope, [job.id])).toEqual(new Map());
        expect(await receivedFor(realScope, job.id)).toHaveLength(1);
      });
    });

    describe("samples", () => {
      it("come again without doubles, bring their changes, and leave applications of real people alone", async () => {
        const { applications, companies, jobs } = repositories;
        const karen = await samplePerson();
        const maya = await samplePerson("maya-sample", { role: "learner" });
        const company = aCompany(karen.id, { isSample: true });
        const job = aJob(company.id, { isSample: true });
        const save = async (title: string) => {
          await companies.saveSamples([{ ...company, name: `${title} Company` }]);
          await jobs.saveSamples([{ ...job, title, skills: [title] }]);
          const application = anApplication(maya.id, job.id);
          await applications.replaceSamples([application], [anEvent(application.id)]);
        };
        await save("Old");
        const omar = await person(realScope, "omar");
        const mine = await apply(realScope, omar.id, job.id);
        await save("New");

        const found = await jobs.search(signedOutScope, everything);
        expect(found).toMatchObject({ total: 1, jobs: [{ title: "New", skills: ["New"], company: { name: "New Company" }, workspaceId: sampleWorkspace }] });
        expect(await applications.ofApplicant(maya.id)).toHaveLength(1);
        expect(await applications.ofApplicant(omar.id)).toEqual([{ ...mine, workspaceId: liveWorkspace }]);
        await applications.replaceSamples([], []);
        expect(await applications.ofApplicant(maya.id)).toEqual([]);
        expect(await applications.events([mine.id])).toHaveLength(1);
      });
    });

    it("a private copy arrives with everything in it, and only in its own world", async () => {
      const { applications, jobs } = repositories;
      const visit = demoScope(randomUUID());
      const [karen, maya] = [await samplePerson(), await samplePerson("maya-sample", { role: "learner" })];
      const company = aCompany(karen.id);
      const [first, second] = [aJob(company.id, { title: "First" }), aJob(company.id, { title: "Second", skills: ["Go"], publishedAt: day(1) })];
      const application = anApplication(maya.id, first.id);
      const copy = { companies: [company], jobs: [first, second], applications: [application], events: [anEvent(application.id)] };
      await jobs.addCopy(visit, copy);
      await jobs.addCopy(visit, { companies: [], jobs: [], applications: [], events: [] });
      expect(await titles(visit)).toEqual(["First", "Second"]);
      expect((await jobs.find(visit, second.id))?.skills).toEqual(["Go"]);
      expect(await receivedFor(visit, first.id)).toHaveLength(1);
      expect(await applications.events([application.id])).toHaveLength(1);
      expect(await titles(realScope)).toEqual([]);
      await expect(jobs.addCopy(signedOutScope, copy)).rejects.toThrow();
      await expect(jobs.addCopy(visit, { ...copy, companies: [aCompany(randomUUID())], jobs: [], applications: [], events: [] })).rejects.toThrow();
    });

    describe("CV files", () => {
      it("belong to one person, and nobody else finds or removes them", async () => {
        const { cvFiles } = repositories;
        expect(await cvFiles.totalSize()).toBe(0);
        const [nadia, omar] = [await person(realScope, "nadia"), await person(realScope, "omar")];
        const [older, newer] = [aFile(nadia.id), aFile(nadia.id, { createdAt: day(5) })];
        for (const file of [older, newer]) await cvFiles.create(realScope, file);
        expect(await cvFiles.list(nadia.id)).toEqual([newer, older]);
        expect(await cvFiles.list(omar.id)).toEqual([]);
        expect(await cvFiles.totalSize()).toBe(older.size + newer.size);
        expect(await cvFiles.letGo(omar.id, older.id)).toBe(false);
        expect(await cvFiles.find(older.id)).toEqual(older);
        expect(await cvFiles.find(randomUUID())).toBeNull();
        await expect(cvFiles.create(signedOutScope, aFile(nadia.id))).rejects.toThrow();
        await expect(cvFiles.create(realScope, aFile(randomUUID()))).rejects.toThrow();
      });

      it("are found nowhere after they were let go, and wait until the storage has removed them", async () => {
        const { applications, cvFiles } = repositories;
        const { company } = await employer(realScope, "nadia");
        const job = await post(realScope, company.id);
        const omar = await person(realScope, "omar");
        const [gone, kept] = [aFile(omar.id), aFile(omar.id)];
        for (const file of [gone, kept]) await cvFiles.create(realScope, file);
        const { id } = await apply(realScope, omar.id, job.id, { usesSampleCv: false, cvFileId: gone.id });

        expect(await cvFiles.letGo(omar.id, gone.id)).toBe(true);
        expect(await cvFiles.letGo(omar.id, gone.id)).toBe(false);
        expect(await cvFiles.find(gone.id)).toBeNull();
        expect(await cvFiles.list(omar.id)).toEqual([kept]);
        expect(await applications.find(realScope, id)).toMatchObject({ cvFileId: null, usesSampleCv: false });

        expect(await cvFiles.listLetGo(10)).toEqual([{ id: gone.id, storageKey: gone.storageKey }]);
        expect(await cvFiles.totalSize()).toBe(gone.size + kept.size);
        await cvFiles.forget([gone.id, kept.id]);
        expect(await cvFiles.listLetGo(10)).toEqual([]);
        expect(await cvFiles.list(omar.id)).toEqual([kept]);
      });
    });

    describe("when somebody leaves", () => {
      it("an applicant takes applications and files along, and only the keys of the files stay for the clean-up", async () => {
        const { applications, cvFiles, users } = repositories;
        const { company } = await employer(realScope, "nadia");
        const job = await post(realScope, company.id);
        const [omar, lena] = [await person(realScope, "omar"), await person(realScope, "lena")];
        const file = aFile(omar.id);
        await cvFiles.create(realScope, file);
        const { id } = await apply(realScope, omar.id, job.id, { usesSampleCv: false, cvFileId: file.id });
        await apply(realScope, lena.id, job.id);

        expect(await users.remove(realScope, omar.id)).toBe(true);
        expect((await receivedFor(realScope, job.id)).map(({ applicant }) => applicant.username)).toEqual(["lena"]);
        expect(await applications.events([id])).toEqual([]);
        expect(await cvFiles.find(file.id)).toBeNull();
        expect(await cvFiles.listLetGo(10)).toEqual([{ id: file.id, storageKey: file.storageKey }]);
      });

      it("an employer takes companies, jobs and the practice copy along, and applicants keep their history", async () => {
        const { applications, audit, companies, jobs, users } = repositories;
        const maya = await samplePerson("maya-sample", { role: "learner" });
        const karen = await samplePerson();
        const { owner, company } = await employer(realScope, "nadia");
        const job = await post(realScope, company.id);
        const omar = await person(realScope, "omar");
        await apply(realScope, omar.id, job.id);
        const practice: Scope = { reads: [owner.id], writes: owner.id };
        const [ownPractice, waiting] = [aCompany(owner.id), aCompany(karen.id, { status: "pending" })];
        for (const entry of [ownPractice, waiting]) await companies.create(practice, entry);
        const practiceJob = await post(practice, ownPractice.id);
        await apply(practice, maya.id, practiceJob.id);
        await audit.add(practice, { id: randomUUID(), actorId: owner.id, action: "job.approved", targetId: practiceJob.id, detail: null, createdAt: day(2) });

        expect(await users.remove(realScope, owner.id)).toBe(true);
        expect(await companies.find(realScope, company.id)).toBeNull();
        expect(await jobs.find(realScope, job.id)).toBeNull();
        expect(await applications.ofApplicant(omar.id)).toMatchObject([{ jobId: null, jobTitle: "Map Developer", companyName: "Umbrella Maps" }]);
        expect(await companies.find(practice, waiting.id)).toBeNull();
        expect(await jobs.find(practice, practiceJob.id)).toBeNull();
        expect(await applications.ofApplicant(maya.id)).toEqual([]);
        expect((await audit.list(practice, { limit: 10, offset: 0 })).entries).toEqual([]);
      });

      it("an old demo visit takes everything along, also what belongs to sample people", async () => {
        const { applications, audit, companies, cvFiles, demoVisits, jobs } = repositories;
        const karen = await samplePerson();
        const maya = await samplePerson("maya-sample", { role: "learner" });
        const visits = [randomUUID(), randomUUID()] as const;
        for (const [index, id] of visits.entries()) {
          const [scope, time] = [demoScope(id), day(index === 0 ? 1 : 9)];
          await demoVisits.create({ id, visitorHash: `visitor ${index}`, createdAt: time, lastSeenAt: time });
          const { owner, company } = await employer(scope, "demo-employer");
          await companies.create(scope, aCompany(karen.id, { status: "pending" }));
          await apply(scope, maya.id, (await post(scope, company.id)).id);
          await cvFiles.create(scope, aFile(owner.id));
          await audit.add(scope, { id: randomUUID(), actorId: owner.id, action: "company.approved", targetId: company.id, detail: null, createdAt: time });
        }
        await database().transaction((repositories) => repositories.demoVisits.removeOld({ startedBefore: day(5), quietSince: day(5) }));

        const left = async (id: string) => {
          const scope = demoScope(id);
          const [pending, approved] = await Promise.all(
            (["pending", "approved"] as const).map((status) => companies.list(scope, { status, limit: 10, offset: 0 })),
          );
          return [pending!.total, approved!.total, (await jobs.search(scope, everything)).total, ((await audit.list(scope, { limit: 10, offset: 0 })).entries).length];
        };
        expect(await left(visits[0])).toEqual([0, 0, 0, 0]);
        expect(await left(visits[1])).toEqual([1, 1, 1, 1]);
        expect(await applications.ofApplicant(maya.id)).toHaveLength(1);
        expect(await cvFiles.listLetGo(10)).toHaveLength(1);
      });
    });

    it("the log of the admins is read in its own world, and outlives the account of an admin", async () => {
      const { audit, users } = repositories;
      const admin = await person(realScope, "admin-one", { role: "admin" });
      const entries = [2, 3].map((on) => ({
        ...{ id: randomUUID(), actorId: admin.id, action: "cv.opened" as const, targetId: randomUUID() },
        ...{ detail: on === 2 ? null : "learner to employer", createdAt: day(on) },
      }));
      for (const entry of entries) await audit.add(realScope, entry);
      expect((await audit.list(realScope, { limit: 10, offset: 0 })).entries).toMatchObject(entries.toReversed());
      expect(await audit.list(realScope, { limit: 1, offset: 1 })).toMatchObject({ entries: [entries[0]], total: 2 });
      expect(await audit.list(realScope, { actions: ["user.role"], limit: 10, offset: 0 })).toEqual({ entries: [], total: 0 });
      for (const scope of [signedOutScope, demoScope(randomUUID())]) expect((await audit.list(scope, { limit: 10, offset: 0 })).entries).toEqual([]);
      await expect(audit.add(signedOutScope, entries[0]!)).rejects.toThrow();
      await users.remove(realScope, admin.id);
      expect((await audit.list(realScope, { limit: 10, offset: 0 })).entries).toMatchObject([{ actorId: null, actor: null }, { actorId: null, actor: null }]);
    });

    it("the log of the admins has the names of what it is about, as long as it is there", async () => {
      const { audit, users } = repositories;
      const admin = await person(realScope, "admin-one", { role: "admin", displayName: "Ada Admin" });
      const { owner, company } = await employer(realScope, "nadia", { name: "Rain Department" });
      const job = await post(realScope, company.id, { title: "Map Developer" });
      const application = await apply(realScope, (await person(realScope, "omar", { displayName: "Omar Faruk" })).id, job.id);
      const about = [
        ["user.role", owner.id, owner.displayName],
        ["company.approved", company.id, "Rain Department"],
        ["job.approved", job.id, "Map Developer at Rain Department"],
        ["cv.opened", application.id, `Omar Faruk, ${application.jobTitle}`],
        ["content.edited", "problem/two-sum", null],
      ] as const;
      for (const [index, [action, targetId]] of about.entries()) {
        await audit.add(realScope, { id: randomUUID(), actorId: admin.id, action, targetId, detail: null, createdAt: day(index + 1) });
      }
      const named = async () => (await audit.list(realScope, { limit: 10, offset: 0 })).entries.map(({ target }) => target).toReversed();
      expect(await named()).toEqual(about.map(([, , name]) => name));
      expect((await audit.list(realScope, { limit: 1, offset: 0 })).entries[0]!.actor).toEqual({ displayName: "Ada Admin", isSample: false });
      await users.remove(realScope, owner.id);
      expect((await named()).slice(0, 3)).toEqual([null, null, null]);
    });

    it("the log of the sample world is written again, and the real one stays", async () => {
      const { audit } = repositories;
      const entry = (on: number) => ({ id: randomUUID(), actorId: null, action: "content.hidden" as const, targetId: "tutorial/x", detail: null, createdAt: day(on) });
      await audit.add(realScope, entry(1));
      await audit.replaceSamples([entry(2), entry(3)]);
      const latest = entry(4);
      await audit.replaceSamples([latest]);
      expect((await audit.list(signedOutScope, { limit: 10, offset: 0 })).entries).toMatchObject([latest]);
      expect((await audit.list(realScope, { limit: 10, offset: 0 })).total).toBe(2);
      await audit.replaceSamples([]);
      expect((await audit.list(realScope, { limit: 10, offset: 0 })).total).toBe(1);
    });
  });
}
