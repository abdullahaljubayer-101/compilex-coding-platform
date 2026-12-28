import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createKyselyForPool, createPool } from "../../src/adapters/postgres/connection.ts";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import { createSupabaseFileStorage } from "../../src/adapters/supabase/file-storage.ts";
import { aPdf } from "../helpers/jobs.ts";
import { aPost, applicationsOf, companiesOf, jobsOf, sampleJob, startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { createPreparedDatabase, testServerUrl } from "../helpers/real-postgres.ts";
import { createTestBucket, startGateway, storageServerUrl, testServerKey } from "../helpers/supabase-servers.ts";

/** One connection, like on Vercel. Whatever would wait for a second one hangs here and fails. */
describe.skipIf(!testServerUrl || !storageServerUrl)("jobs, on a real Postgres and a real file server", () => {
  let prepared: Awaited<ReturnType<typeof createPreparedDatabase>>;
  let gateway: Awaited<ReturnType<typeof startGateway>>;

  beforeAll(async () => {
    [prepared, gateway] = await Promise.all([createPreparedDatabase(testServerUrl!), startGateway({ storage: storageServerUrl })]);
  });
  afterAll(async () => {
    gateway.close();
    await prepared.drop();
  });

  it("go from the employer to the applicant and back, and leave no file behind", async () => {
    const db = createKyselyForPool(createPool({ url: prepared.appUrl, caCertificate: undefined, maxConnections: 1, onIdleError: () => {} }));
    await migrateToLatest(db);
    const fileStorage = createSupabaseFileStorage({ url: gateway.url, secretKey: testServerKey }, await createTestBucket(gateway.url));
    const { site, repositories, signedIn, demo } = await startJobSite({ database: createPostgresDatabase(db), fileStorage });
    const [employer, learner, admin] = [await signedIn({ role: "employer" }), await signedIn({ displayName: "Nadia" }), await signedIn({ role: "admin" })];
    await turnOnTwoStep(site, admin.user);
    const visitor = await demo();
    const seenInDemo = (await jobsOf(visitor)).total;

    const companies = await Promise.all([1, 2, 3].map(() => employer.post("/me/companies", { name: "Rain Department", website: null, about: "We tell people that it will rain." })));
    expect(companies.map(({ status }) => status).toSorted()).toEqual([200, 400, 400]);
    const companyId = companies.find(({ status }) => status === 200)!.body.id as string;
    const { id } = (await employer.post("/me/jobs", { ...aPost({ closesOn: "2027-02-01" }), companyId })).body;
    for (const kind of ["companies", "jobs"]) {
      const { updatedAt, id } = (await admin.get(`/admin/${kind}`)).body[kind][0];
      expect((await admin.post(`/admin/${kind}/${id}/decision`, { isApproved: true, note: "", seen: updatedAt })).status).toBe(204);
    }
    expect((await jobsOf(learner, "?search=rain+sylhet+sql&type=full_time&level=entry&place=on_site")).jobs).toMatchObject([{ id }]);
    expect((await jobsOf(learner, "?search=100%25")).total).toBe(0);

    const uploads = await Promise.all(Array.from({ length: 7 }, (_, index) => learner.upload(aPdf(`version ${index}`))));
    expect(uploads.filter(({ status }) => status === 200)).toHaveLength(5);
    const cvId = uploads.find(({ status }) => status === 200)!.body.id as string;
    const { id: sampleId } = await sampleJob(learner);
    for (const jobId of [id, sampleId]) {
      const answers = await Promise.all([1, 2, 3].map(() => learner.post(`/jobs/${jobId}/applications`, { cvId, note: "I like rain." })));
      expect(answers.map(({ status }) => status).toSorted()).toEqual([200, 400, 400]);
    }
    const [application] = (await employer.get(`/me/jobs/${id}`)).body.applications;
    const { path } = (await employer.post(`/applications/${application.id}/cv-link`)).body;
    expect(String((await employer.get(path)).body)).toMatch(/^%PDF-1.7\n%version \d/);
    expect((await visitor.get(path)).status).toBe(404);
    expect((await employer.patch(`/applications/${application.id}/status`, { status: "interview" })).status).toBe(204);
    expect((await applicationsOf(learner)).find(({ jobId }) => jobId === id)).toMatchObject({ status: "interview" });
    expect((await companiesOf(employer))[0]!.jobs[0]).toMatchObject({ applications: 1, newApplications: 0 });

    await site.services.nightly.run();
    expect((await companiesOf(employer)).map(({ jobs }) => jobs.length)).toEqual([1, 3]);
    expect((await jobsOf(visitor)).total).toBe(seenInDemo);
    expect((await visitor.get("/jobs/export.csv")).body).not.toContain("Rain Department");

    expect((await learner.delete(`/me/cvs/${cvId}`)).status).toBe(204);
    expect((await employer.get(path)).status).toBe(404);
    await site.database.transaction(({ users }) => users.remove({ reads: ["live"], writes: "live" }, learner.user.id));
    await site.settle();
    await site.services.cvs.cleanUp();
    expect(await repositories.cvFiles.totalSize()).toBe(0);
    expect((await employer.get(`/me/jobs/${id}`)).body.applications).toEqual([]);
    expect(site.log).toEqual([]);
  });
});
