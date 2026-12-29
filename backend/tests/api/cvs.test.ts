import { cvListSchema, maxCvBytes } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { createMemoryFileStorage } from "../../src/adapters/memory/file-storage.ts";
import { cvLimits } from "../../src/policies/limits.ts";
import type { FileStorage } from "../../src/ports/file-storage.ts";
import { sampleCv } from "../../src/services/jobs/sample-cv.ts";
import { aFile, anApplication, anEvent, aPdf } from "../helpers/jobs.ts";
import { sampleJob, startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { onlyReal, realScope } from "../helpers/people.ts";
import type { Browser } from "../helpers/start-site.ts";

const cvsOf = async (browser: Browser) => cvListSchema.parse((await browser.get("/me/cvs")).body);
const isPrivate = "This CV is not there, or you cannot open it any more.";
const isOver = "This link does not work any more. Please open the CV again.";

/** A learner with an own CV who has applied for the job of an employer. */
async function startStory(options?: Parameters<typeof startJobSite>[0]) {
  const world = await startJobSite(options);
  const [employer, learner] = [await world.signedIn({ role: "employer" }), await world.signedIn()];
  const { job } = await world.addJob(employer.user);
  const { id: cvId } = (await learner.upload(aPdf("my life"), "Nadia CV.pdf")).body;
  const application = anApplication(learner.user.id, job.id, { usesSampleCv: false, cvFileId: cvId });
  await world.repositories.applications.create(realScope, application, anEvent(application.id));
  const link = async (browser: Browser, path = `/applications/${application.id}/cv-link`) => (await browser.post(path)).body.path as string;
  return { ...world, employer, learner, job, cvId, application, link };
}

describe("own CVs", () => {
  it("can be added, opened and deleted, and the sample is always there", async () => {
    const { site, signedIn } = await startJobSite();
    const learner = await signedIn();
    expect(await cvsOf(learner)).toMatchObject({ cvs: [{ id: "sample", name: "sample-cv.pdf", isSample: true }], max: 5 });
    const { status, body } = await learner.upload(aPdf(), "folder/My CV ü.pdf");
    expect(status).toBe(200);
    expect((await cvsOf(learner)).cvs).toMatchObject([{ id: body.id, name: "My CV ü.pdf", isSample: false, uses: 0 }, { id: "sample" }]);

    const { path } = (await learner.post(`/me/cvs/${body.id}/link`)).body;
    const file = await learner.get(path);
    expect([file.status, file.headers.get("Content-Type"), file.headers.get("Cache-Control")]).toEqual([200, "application/pdf", "no-store"]);
    expect(file.headers.get("Content-Disposition")).toBe(`attachment; filename="My CV ?.pdf"; filename*=UTF-8''My%20CV%20%C3%BC.pdf`);
    expect(file.body).toEqual(aPdf());

    const [stored] = await site.database.repositories.cvFiles.list(learner.user.id);
    expect(await site.fileStorage.read(stored!.storageKey)).not.toBeNull();
    expect((await learner.delete(`/me/cvs/${body.id}`)).status).toBe(204);
    await site.settle();
    expect(await site.fileStorage.read(stored!.storageKey)).toBeNull();
    expect(await site.database.repositories.cvFiles.listLetGo(10)).toEqual([]);
    expect((await learner.get(path)).status).toBe(404);
    expect((await learner.delete(`/me/cvs/${body.id}`)).status).toBe(404);
    expect((await learner.delete("/me/cvs/sample")).status).toBe(403);
  });

  it("must be real PDFs of at most 2 MB", async () => {
    const { signedIn } = await startJobSite();
    const learner = await signedIn();
    expect((await learner.upload(aPdf("large", maxCvBytes))).status).toBe(200);
    const tooLarge = await learner.upload(aPdf("large", maxCvBytes + 1));
    expect([tooLarge.status, tooLarge.body.error.code]).toEqual([413, "too_large"]);
    const fakes = [
      await learner.upload(Buffer.from("<script>alert(1)</script>"), "cv.pdf"),
      await learner.upload(Buffer.from("%PDF-1.7\nfake\n%%EOF"), "cv.pdf"),
      await learner.upload(Buffer.alloc(0)),
      await learner.upload(aPdf(), "cv.pdf", "text/html"),
      await learner.post("/me/cvs", { name: "cv.pdf" }),
    ];
    for (const { status, body } of fakes) expect([status, Object.keys(body.error.fields)]).toEqual([400, ["file"]]);
    expect((await cvsOf(learner)).cvs).toHaveLength(2);
  });

  it("have a number for each person, also when all come at once, and a size for all together", async () => {
    const { site, signedIn, demo, repositories } = await startJobSite();
    const learner = await signedIn();
    const answers = await Promise.all(Array.from({ length: 8 }, () => learner.upload(aPdf())));
    expect(answers.filter(({ status }) => status === 200)).toHaveLength(5);
    const visitor = await demo();
    for (const status of [200, 200, 400]) expect((await visitor.upload(aPdf())).status).toBe(status);
    expect((await cvsOf(visitor)).max).toBe(2);

    // Ten a day, whether they were taken or not.
    expect((await learner.upload(aPdf())).status).toBe(400);
    expect((await learner.upload(aPdf())).status).toBe(400);
    expect((await learner.upload(aPdf())).status).toBe(429);

    const next = await signedIn();
    await repositories.cvFiles.create(realScope, aFile(learner.user.id, { size: cvLimits.totalBytes }));
    const full = await next.upload(aPdf());
    expect([full.status, full.body.error.message]).toEqual([503, "Our free file storage is full. Please use the sample CV for now."]);
    expect(site.log).toHaveLength(1);
  });

  it("are for learners, and of others there is nothing to see", async () => {
    const { signedIn, demo, visitor, cvId } = await startStory();
    for (const browser of [await signedIn({ role: "employer" }), await signedIn({ role: "admin" }), await demo("employer"), await demo("admin")]) {
      for (const answer of [await browser.get("/me/cvs"), await browser.upload(aPdf()), await browser.post(`/me/cvs/${cvId}/link`)]) {
        expect(answer.status).toBe(403);
      }
    }
    expect((await visitor().upload(aPdf())).status).toBe(401);
    for (const browser of [await signedIn(), await demo()]) {
      expect((await browser.post(`/me/cvs/${cvId}/link`)).body.error.message).toBe(isPrivate);
      expect((await browser.delete(`/me/cvs/${cvId}`)).status).toBe(404);
      expect((await cvsOf(browser)).cvs).toHaveLength(1);
    }
  });
});

describe("the CV of an application", () => {
  it("opens for the applicant and for the employer who got it", async () => {
    const { employer, learner, link } = await startStory();
    for (const browser of [employer, learner]) {
      const { status, headers, body } = await browser.get(await link(browser));
      expect([status, headers.get("Content-Disposition")]).toEqual([200, 'attachment; filename="Nadia CV.pdf"']);
      expect(body).toEqual(aPdf("my life"));
    }
  });

  it("opens for nobody else, whoever asks", async () => {
    const { application, employer, learner, signedIn, demo, visitor, link } = await startStory();
    const path = `/applications/${application.id}/cv-link`;
    for (const browser of [await signedIn(), await signedIn({ role: "employer" }), await demo(), await demo("employer")]) {
      const { status, body } = await browser.post(path);
      expect([status, body.error.message]).toEqual([404, isPrivate]);
    }
    expect((await visitor().post(path)).status).toBe(401);
    // An admin has another way, which is written down.
    expect((await (await signedIn({ role: "admin" })).post(path)).status).toBe(403);
    expect((await (await demo("admin")).post(`/admin${path}`)).status).toBe(404);

    // A link that somebody else gets hold of opens nothing.
    const links = [await link(employer), await link(learner)];
    for (const stolen of links) {
      expect((await visitor().get(stolen)).status).toBe(401);
      for (const browser of [await signedIn(), await signedIn({ role: "employer" }), await signedIn({ role: "admin" }), await demo("admin")]) {
        const { status, body } = await browser.get(stolen);
        expect([status, body.error.message]).toEqual([404, isOver]);
      }
    }
    expect((await learner.get(links[0]!)).status).toBe(404);
  });

  it("has a link that ends after a minute and cannot be changed", async () => {
    const { site, employer, link } = await startStory();
    const path = await link(employer);
    site.passTime(59 / 60);
    expect((await employer.get(path)).status).toBe(200);
    site.passTime(1 / 60);
    expect((await employer.get(path)).body.error.message).toBe(isOver);
    const fresh = await link(employer);
    const middle = Math.floor(fresh.length / 2);
    const changed = fresh.slice(0, middle) + (fresh[middle] === "A" ? "B" : "A") + fresh.slice(middle + 1);
    for (const wrong of [changed, "/cv/x", `/cv/${"A".repeat(60)}`]) expect((await employer.get(wrong)).status).toBe(404);
  });

  it("is gone for the employer as soon as the applicant takes the application back, deletes the file or is suspended", async () => {
    const ways: ((story: Awaited<ReturnType<typeof startStory>>) => Promise<unknown>)[] = [
      ({ repositories, application }) => repositories.applications.setStatus(realScope, anEvent(application.id, "withdrawn"), ["received"]),
      ({ learner, cvId }) => learner.delete(`/me/cvs/${cvId}`),
      ({ repositories, learner }) => repositories.users.update(realScope, learner.user.id, { status: "suspended" }),
      ({ repositories, learner }) => repositories.users.remove(realScope, learner.user.id),
    ];
    for (const leave of ways) {
      const story = await startStory();
      const path = await story.link(story.employer);
      expect((await story.employer.get(path)).status).toBe(200);
      await leave(story);
      expect((await story.employer.get(path)).status).toBe(404);
      expect((await story.employer.post(`/applications/${story.application.id}/cv-link`)).status).toBe(404);
    }
  });

  it("is gone too when the employer gets another role, is suspended or is deleted, also with an old link and an open session", async () => {
    const ways: [number, (repositories: Awaited<ReturnType<typeof startStory>>["repositories"], id: string) => Promise<unknown>][] = [
      [404, (repositories, id) => repositories.users.update(realScope, id, { role: "learner" })],
      [404, (repositories, id) => repositories.users.update(realScope, id, { role: "admin" })],
      [401, (repositories, id) => repositories.users.update(realScope, id, { status: "suspended" })],
      [401, (repositories, id) => repositories.users.remove(realScope, id)],
    ];
    for (const [status, change] of ways) {
      const { repositories, employer, link, application } = await startStory();
      const path = await link(employer);
      await change(repositories, employer.user.id);
      expect((await employer.get(path)).status).toBe(status);
      expect((await employer.get("/me/jobs")).status).toBe(status === 401 ? 401 : 403);
      expect((await employer.post(`/applications/${application.id}/cv-link`)).status).toBeGreaterThanOrEqual(401);
    }
  });

  it("opens for a real admin with two-step sign-in, and each time is written down", async () => {
    const { site, application, signedIn, repositories, link } = await startStory();
    const admin = await signedIn({ role: "admin" });
    const path = `/admin/applications/${application.id}/cv-link`;
    expect((await admin.post(path)).body.error.code).toBe("two_step_needed");
    await turnOnTwoStep(site, admin.user);
    expect((await admin.get(await link(admin, path))).body).toEqual(aPdf("my life"));
    expect((await repositories.audit.list(onlyReal, { limit: 10, offset: 0 })).entries).toMatchObject([{ actorId: admin.user.id, action: "cv.opened", targetId: application.id }]);
    expect((await admin.post("/admin/applications/x/cv-link")).status).toBe(404);
    // Whoever is no admin any more has no use for an old link.
    const old = await link(admin, path);
    await repositories.users.update(realScope, admin.user.id, { role: "learner" });
    expect((await admin.get(old)).status).toBe(404);
  });

  it("can be the sample, which opens without the storage and without limits for everybody together", async () => {
    const broken: FileStorage = { ...createMemoryFileStorage(), read: () => Promise.reject(new Error("down")) };
    const { signedIn, repositories } = await startJobSite({ fileStorage: broken });
    const learner = await signedIn();
    const { id } = await sampleJob(learner);
    const application = anApplication(learner.user.id, id, { isAutomatic: true });
    await repositories.applications.create(realScope, application, anEvent(application.id));
    for (const path of [`/applications/${application.id}/cv-link`, "/me/cvs/sample/link"]) {
      const { headers, body } = await learner.get((await learner.post(path)).body.path);
      expect(headers.get("Content-Disposition")).toBe("attachment; filename=sample-cv.pdf");
      expect(body).toEqual(Buffer.from(sampleCv));
    }
  });
});

describe("when the file storage has a problem", () => {
  it("nothing is lost and nothing is promised", async () => {
    let isDown = true;
    const working = createMemoryFileStorage();
    const answer = <T>(step: () => Promise<T>) => (isDown ? Promise.reject(new Error("down")) : step());
    const fileStorage: FileStorage = {
      put: (...file) => answer(() => working.put(...file)),
      read: (key) => answer(() => working.read(key)),
      remove: (keys) => answer(() => working.remove(keys)),
    };
    const { site, signedIn, repositories } = await startJobSite({ fileStorage });
    const learner = await signedIn();
    const failed = await learner.upload(aPdf());
    expect([failed.status, failed.body.error.code]).toEqual([503, "unavailable"]);
    expect(JSON.stringify(failed.body)).not.toContain("down");
    expect((await cvsOf(learner)).cvs).toHaveLength(1);

    isDown = false;
    const { id } = (await learner.upload(aPdf())).body;
    const { path } = (await learner.post(`/me/cvs/${id}/link`)).body;
    isDown = true;
    expect((await learner.get(path)).status).toBe(503);
    // The night goes on without the storage, and the next one removes what is left.
    expect(await site.services.nightly.run()).toEqual({ status: "done" });
    expect(await repositories.cvFiles.listLetGo(10)).toHaveLength(1);
    isDown = false;
    site.passTime(24 * 60);
    await site.services.nightly.run();
    expect(await repositories.cvFiles.listLetGo(10)).toEqual([]);
    expect((await cvsOf(learner)).cvs).toHaveLength(2);
  });
});

describe("the files of people who leave", () => {
  it("leave the storage with an account and with an old demo visit", async () => {
    const keys: string[] = [];
    const storage = createMemoryFileStorage();
    const fileStorage: FileStorage = { ...storage, put: (key, ...rest) => (keys.push(key), storage.put(key, ...rest)) };
    const { site, signedIn, demo, repositories } = await startJobSite({ fileStorage });
    const [learner, visitor] = [await signedIn(), await demo()];
    for (const browser of [learner, visitor]) expect((await browser.upload(aPdf())).status).toBe(200);
    const isThere = () => Promise.all(keys.map(async (key) => (await storage.read(key)) !== null));
    expect(await isThere()).toEqual([true, true]);

    site.passTime(3 * 60);
    await site.services.nightly.run();
    expect(await isThere()).toEqual([true, false]);
    await repositories.users.remove(realScope, learner.user.id);
    expect(await site.services.cvs.cleanUp()).toBe(1);
    expect(await isThere()).toEqual([false, false]);
  });
});
