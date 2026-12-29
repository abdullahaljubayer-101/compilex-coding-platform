import { contentItemSchema, contentLimits, contentListSchema, lessonSchema, noticeVersion, problemSchema, tutorialSchema, type ContentItem } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { courses } from "../../content/courses/index.ts";
import { problems } from "../../content/problems/index.ts";
import { tutorials } from "../../content/tutorials/index.ts";
import { everyonesContent } from "../../src/ports/content-edit-repository.ts";
import { turnOnTwoStep } from "../helpers/job-site.ts";
import { onlyReal } from "../helpers/people.ts";
import { lastEvent, listOf, solution, startPracticeSite, submit } from "../helpers/solving.ts";
import type { Browser } from "../helpers/start-site.ts";

async function start() {
  const { site, signedIn, demo } = await startPracticeSite();
  const addAdmin = async () => {
    const admin = site.openBrowser();
    const user = await site.addUser({ role: "admin" });
    await turnOnTwoStep(site, user);
    await site.enterAs(admin, user);
    return Object.assign(admin, { user });
  };
  const enterAs = async (role: string) => {
    const browser = site.openBrowser();
    await browser.post("/demo/enter", { role });
    return browser;
  };
  const weekly = (await listOf(site.openBrowser())).weekly.slug;
  const [one, two] = problems.map(({ slug }) => slug).filter((slug) => slug !== weekly);
  return { site, signedIn, demo, addAdmin, enterAs, weekly, one: one!, two: two!, audit: async () => (await site.database.repositories.audit.list(onlyReal, { limit: 50, offset: 0 })).entries };
}

const read = async (admin: Browser, path: string) => contentItemSchema.parse((await admin.get(`/admin/content/${path}`)).body);
const textsOf = ({ fields }: ContentItem) => Object.fromEntries(fields.map(({ key, text }) => [key, text]));

/** Changes some texts and sends all others as they are, like the page does. */
async function change(admin: Browser, path: string, texts: Record<string, string>) {
  const item = await read(admin, path);
  return admin.put(`/admin/content/${path}`, { texts: { ...textsOf(item), ...texts }, seen: item.updatedAt });
}
const setHidden = async (admin: Browser, path: string, isHidden: boolean) =>
  admin.post(`/admin/content/${path}/visibility`, { isHidden, seen: (await read(admin, path)).updatedAt });

const problemOf = async (browser: Browser, slug: string) => problemSchema.parse((await browser.get(`/problems/${slug}`)).body);

describe("a real admin who changes a text", () => {
  it("changes it at once for everyone, also in the demo, and it is written down", async () => {
    const { site, addAdmin, demo, audit, one } = await start();
    const admin = await addAdmin();
    const { status, body } = await change(admin, `problem/${one}`, { title: "Another title", statement: "First part\n\nSecond `part`\r\n\r\n" });
    expect(status).toBe(200);
    expect(contentItemSchema.parse(body)).toMatchObject({ title: "Another title", isEdited: true, isHidden: false, isOutdated: false });

    for (const browser of [site.openBrowser(), await demo(), admin]) {
      expect(await problemOf(browser, one)).toMatchObject({ title: "Another title", statement: ["First part", "Second `part`"] });
      expect((await listOf(browser)).problems.find(({ slug }) => slug === one)!.title).toBe("Another title");
    }
    expect(await audit()).toMatchObject([
      { action: "content.edited", actorId: admin.user.id, targetId: `problem/${one}`, detail: "The card: Title, The problem: What to do" },
    ]);
  });

  it("does it in courses, lessons with their quiz, and tutorials too", async () => {
    const { site, addAdmin, signedIn } = await start();
    const admin = await addAdmin();
    const course = courses[0]!;
    const lesson = course.lessons.find(({ quiz }) => quiz.some(({ code }) => !code))!;
    const question = lesson.quiz.findIndex(({ code }) => !code);
    const right = lesson.quiz[question]!.options.findIndex(({ isRight }) => isRight);
    await change(admin, `course/${course.slug}`, { title: "A new course", goals: "Goal one\n\nGoal two" });
    await change(admin, `lesson/${course.slug}.${lesson.slug}`, {
      "sections.0.title": "A new part",
      [`quiz.${question}.prompt`]: "A new question?",
      [`quiz.${question}.${right}.why`]: "Because it is new.",
    });
    await change(admin, `tutorial/${tutorials[0]!.slug}`, { title: "A new tutorial", needs: "Time" });

    const reader = await signedIn();
    const { body: learning } = await site.openBrowser().get("/learning");
    expect(learning.courses[0].title).toBe("A new course");
    expect((await reader.get(`/courses/${course.slug}`)).body).toMatchObject({ title: "A new course", goals: ["Goal one", "Goal two"] });
    const shown = lessonSchema.parse((await reader.get(`/courses/${course.slug}/lessons/${lesson.slug}`)).body);
    expect([shown.sections[0]!.title, shown.quiz[question]!.prompt]).toEqual(["A new part", "A new question?"]);
    const answers = lesson.quiz.map(({ options }) => options.findIndex(({ isRight }) => isRight));
    const { body: result } = await reader.post(`/courses/${course.slug}/lessons/${lesson.slug}/quiz`, { answers });
    expect(result).toMatchObject({ isPassed: true });
    expect(result.answers[question].why).toBe("Because it is new.");
    expect(tutorialSchema.parse((await reader.get(`/tutorials/${tutorials[0]!.slug}`)).body)).toMatchObject({ title: "A new tutorial", needs: ["Time"] });
  });

  it("is refused when somebody else was faster, when a text is empty or too long, and when a text is missing", async () => {
    const { addAdmin, audit, one } = await start();
    const [admin, other] = [await addAdmin(), await addAdmin()];
    const path = `problem/${one}`;
    const item = await read(admin, path);
    const send = (texts: Record<string, string>, seen = item.updatedAt) => admin.put(`/admin/content/${path}`, { texts, seen });

    expect((await change(other, path, { title: "I was first" })).status).toBe(200);
    const late = await send({ ...textsOf(item), title: "I was second" });
    expect([late.status, late.body.error.message]).toEqual([400, expect.stringContaining("Somebody has changed this")]);
    expect((await read(admin, path)).title).toBe("I was first");

    const { updatedAt } = await read(admin, path);
    const bad = await send({ ...textsOf(item), title: "  ", summary: "x".repeat(251), hints: "x".repeat(4_000) }, updatedAt);
    expect(Object.keys(bad.body.error.fields)).toEqual(["title", "summary"]);
    expect((await send({ ...textsOf(item), "sections.0.title": "Strange" }, updatedAt)).status).toBe(400);
    expect((await send({ title: "Only this" }, updatedAt)).status).toBe(400);
    expect(await audit()).toHaveLength(1);
  });

  it("can bring the original back, for one text or for all of them", async () => {
    const { addAdmin, audit, one, site } = await start();
    const admin = await addAdmin();
    const path = `problem/${one}`;
    const original = await read(admin, path);
    await change(admin, path, { title: "New title", summary: "New summary" });
    const edited = await read(admin, path);
    expect(edited.fields.filter(({ text, original }) => text !== original).map(({ key }) => key)).toEqual(["title", "summary"]);
    await change(admin, path, { title: original.title });
    expect((await problemOf(site.openBrowser(), one)).title).toBe(original.title);

    const { updatedAt } = await read(admin, path);
    const { status, body } = await admin.post(`/admin/content/${path}/reset`, { seen: updatedAt });
    expect([status, contentItemSchema.parse(body)]).toEqual([200, original]);
    expect(await site.database.repositories.contentEdits.list([everyonesContent])).toEqual([]);
    expect((await audit()).map(({ action }) => action).toSorted()).toEqual(["content.edited", "content.edited", "content.reset"]);
    // Nothing is written down when nothing has changed.
    await change(admin, path, {});
    expect(await audit()).toHaveLength(3);
  });

  it("no longer counts when the file has changed since then, but the admin can still read it", async () => {
    const { addAdmin, one, site } = await start();
    const admin = await addAdmin();
    await site.database.repositories.contentEdits.save(
      {
        ...{ workspaceId: everyonesContent, type: "problem", slug: one, isHidden: false, editedBy: admin.user.id, updatedAt: site.now() },
        texts: { title: { was: "An older title", now: "My title" } },
      },
      null,
    );
    const item = await read(admin, `problem/${one}`);
    expect(item).toMatchObject({ isOutdated: true, isEdited: false });
    expect(item.fields.find(({ key }) => key === "title")).toMatchObject({ text: item.title, outdated: "My title" });
    expect((await problemOf(site.openBrowser(), one)).title).toBe(item.title);
    await change(admin, `problem/${one}`, { summary: "Something else" });
    expect(await read(admin, `problem/${one}`)).toMatchObject({ isOutdated: false, isEdited: true });
  });
});

describe("hiding", () => {
  it("takes a problem away from the lists, the page, the lessons and the judge, and brings it back", async () => {
    const { site, addAdmin, signedIn, audit, one } = await start();
    const admin = await addAdmin();
    const learner = await signedIn();
    await submit(learner, one);
    const profile = async () => (await learner.get(`/people/${(await learner.get("/me")).body.user.username}`)).body.learner;
    expect(await profile()).toMatchObject({ solved: 1, problems: problems.length });

    expect((await setHidden(admin, `problem/${one}`, true)).status).toBe(200);
    expect((await listOf(learner)).problems.map(({ slug }) => slug)).not.toContain(one);
    for (const path of [`/problems/${one}`, `/problems/${one}/submissions`, `/problems/${one}/drafts`]) expect((await learner.get(path)).status).toBe(404);
    for (const path of [`/problems/${one}/run`, `/problems/${one}/submissions`]) {
      const { status, body } = await learner.post(path, solution(one));
      expect(status === 404 || lastEvent({ status, body })).toBeTruthy();
      expect(JSON.stringify(body)).toContain("This problem does not exist.");
    }
    expect(await profile()).toMatchObject({ solved: 0, problems: problems.length - 1 });
    const { body: learning } = await site.openBrowser().get("/learning");
    for (const { slug } of learning.courses) {
      for (const { slug: lesson } of courses.find((course) => course.slug === slug)!.lessons) {
        expect(JSON.stringify((await learner.get(`/courses/${slug}/lessons/${lesson}`)).body.practice)).not.toContain(`"${one}"`);
      }
    }
    expect((await setHidden(admin, `problem/${one}`, false)).status).toBe(200);
    expect(await profile()).toMatchObject({ solved: 1, problems: problems.length });
    expect((await audit()).map(({ action }) => action).toSorted()).toEqual(["content.hidden", "content.shown"]);
  });

  it("works for tutorials, but not for courses, lessons or the challenge of this week", async () => {
    const { site, addAdmin, weekly } = await start();
    const admin = await addAdmin();
    const { slug } = tutorials[0]!;
    expect((await setHidden(admin, `tutorial/${slug}`, true)).status).toBe(200);
    expect((await site.openBrowser().get(`/tutorials/${slug}`)).status).toBe(404);
    expect((await site.openBrowser().get("/learning")).body.tutorials).toHaveLength(tutorials.length - 1);

    const [course] = courses;
    for (const path of [`course/${course!.slug}`, `lesson/${course!.slug}.${course!.lessons[0]!.slug}`]) {
      expect(await read(admin, path)).toMatchObject({ canHide: false });
      expect((await setHidden(admin, path, true)).status).toBe(400);
    }
    expect((await read(admin, `problem/${weekly}`)).mustStay).toContain("challenge of this week");
    expect((await setHidden(admin, `problem/${weekly}`, true)).body.error.message).toContain("challenge of this week");
  });

  it("keeps a hidden problem out of the weeks to come", async () => {
    const { site, addAdmin, weekly } = await start();
    const admin = await addAdmin();
    const others = problems.map(({ slug }) => slug).filter((slug) => slug !== weekly);
    const { contentEdits } = site.database.repositories;
    for (const slug of others.slice(3)) {
      await contentEdits.save({ workspaceId: everyonesContent, type: "problem", slug, texts: {}, isHidden: true, editedBy: admin.user.id, updatedAt: site.now() }, null);
    }
    const challenges: string[] = [];
    for (let week = 0; week < 8; week += 1) {
      site.passTime(7 * 24 * 60);
      challenges.push((await listOf(site.openBrowser())).weekly.slug);
    }
    const shown = [weekly, ...others.slice(0, 3)].toSorted();
    // Each of the four gets its turn before one comes back.
    expect(challenges.slice(0, 4).toSorted()).toEqual(shown);
    expect(challenges.slice(4).toSorted()).toEqual(shown);
  });
});

describe("a demo admin who changes a text", () => {
  it("changes it only for the own visit, in every role of it", async () => {
    const { site, enterAs, signedIn, one, two, audit } = await start();
    const [admin, stranger] = [await enterAs("admin"), await enterAs("admin")];
    const original = await read(stranger, `problem/${one}`);
    expect((await change(admin, `problem/${one}`, { title: "Only for me" })).status).toBe(200);
    expect((await setHidden(admin, `problem/${two}`, true)).status).toBe(200);

    await admin.post("/demo/switch", { role: "learner" });
    expect((await problemOf(admin, one)).title).toBe("Only for me");
    expect((await admin.get(`/problems/${two}`)).status).toBe(404);
    for (const browser of [stranger, await signedIn(), site.openBrowser()]) {
      expect((await problemOf(browser, one)).title).toBe(original.title);
      expect((await browser.get(`/problems/${two}`)).status).toBe(200);
    }
    expect(await read(stranger, `problem/${one}`)).toEqual(original);
    expect(await audit()).toEqual([]);
  });

  it("does not send the own text to an AI company, only what everyone reads", async () => {
    const { site, addAdmin, enterAs, one } = await start();
    const admin = await addAdmin();
    await change(admin, `problem/${one}`, { given: "Checked by a real admin" });
    const visitor = await enterAs("admin");
    await change(visitor, `problem/${one}`, { statement: "Written by a visitor", title: "Mine" });
    await visitor.post("/assistant/consent", { version: noticeVersion, isAdult: true });
    const { status, body } = await visitor.post("/assistant/messages", { task: "hint", problem: one, language: "python", code: "" });
    expect([status, body.chat.title]).toEqual([200, "Mine"]);
    const { instructions } = site.ai.asked.at(-1)!.question;
    expect(instructions).toContain("Checked by a real admin");
    expect(instructions).not.toMatch(/visitor|Mine/);
  });

  it("starts from what the real admins have changed, and can come back to that", async () => {
    const { addAdmin, enterAs, one, two } = await start();
    const admin = await addAdmin();
    const visitor = await enterAs("admin");
    await change(admin, `problem/${one}`, { title: "For everyone" });
    await setHidden(admin, `problem/${two}`, true);

    expect(await read(visitor, `problem/${one}`)).toMatchObject({ title: "For everyone", isEdited: false, updatedAt: null });
    await change(visitor, `problem/${one}`, { summary: "Mine" });
    expect(await problemOf(visitor, one)).toMatchObject({ title: "For everyone", summary: "Mine" });
    const { updatedAt } = await read(visitor, `problem/${one}`);
    await visitor.post(`/admin/content/problem/${one}/reset`, { seen: updatedAt });
    expect(await read(visitor, `problem/${one}`)).toMatchObject({ title: "For everyone", isEdited: false, updatedAt: null });

    expect((await read(visitor, `problem/${two}`)).isHidden).toBe(true);
    expect((await setHidden(visitor, `problem/${two}`, false)).status).toBe(200);
    expect((await visitor.get(`/problems/${two}`)).status).toBe(200);
    expect((await admin.get(`/problems/${two}`)).status).toBe(404);
    // The same as for everyone again, so there is nothing to keep.
    expect((await setHidden(visitor, `problem/${two}`, true)).body.updatedAt).toBeNull();
  });

  it("can change 20 pages, so nobody fills the database", async () => {
    const { enterAs } = await start();
    const admin = await enterAs("admin");
    for (const { slug } of problems.slice(0, 20)) expect((await change(admin, `problem/${slug}`, { title: "Changed" })).status).toBe(200);
    const { status, body } = await change(admin, `problem/${problems[20]!.slug}`, { title: "Changed" });
    expect([status, body.error.code]).toEqual([403, "demo_limited"]);
    expect((await change(admin, `problem/${problems[0]!.slug}`, { title: "Once more" })).status).toBe(200);
  });

  it("can save a certain number of characters, also when all pages are saved at once", async () => {
    const { enterAs } = await start();
    const admin = await enterAs("admin");
    const statement = "x".repeat(contentLimits.text);
    const answers = await Promise.all(problems.slice(0, 20).map(({ slug }) => change(admin, `problem/${slug}`, { statement })));
    const refused = answers.filter(({ status }) => status !== 200);
    expect(refused.length).toBeGreaterThanOrEqual(20 - Math.floor(60_000 / statement.length));
    expect(refused.length).toBeLessThan(20 - Math.floor(60_000 / statement.length) + 3);
    expect(refused[0]!.body.error.message).toContain("60,000 characters");
  });
});

describe("the list of the content", () => {
  it("has everything in the order of the site, and says what was changed", async () => {
    const { addAdmin, one, two } = await start();
    const admin = await addAdmin();
    await change(admin, `problem/${one}`, { title: "New" });
    await setHidden(admin, `problem/${two}`, true);
    const { entries } = contentListSchema.parse((await admin.get("/admin/content")).body);
    const lessons = courses.flatMap(({ lessons }) => lessons);
    expect(entries).toHaveLength(problems.length + courses.length + lessons.length + tutorials.length);
    expect(entries.filter(({ isEdited }) => isEdited)).toMatchObject([{ slug: one, title: "New" }]);
    expect(entries.filter(({ isHidden }) => isHidden)).toMatchObject([{ slug: two }]);
    for (const { type, slug } of entries) expect((await admin.get(`/admin/content/${type}/${slug}`)).status).toBe(200);
  });

  it("is only for admins, and names only what is there", async () => {
    const { site, addAdmin, signedIn, enterAs, one } = await start();
    for (const browser of [await signedIn(), await enterAs("learner"), await enterAs("employer")]) {
      expect((await browser.get("/admin/content")).status).toBe(403);
      expect((await browser.put(`/admin/content/problem/${one}`, { texts: {}, seen: null })).status).toBe(403);
    }
    expect((await site.openBrowser().get("/admin/content")).status).toBe(401);
    const admin = await addAdmin();
    for (const path of ["problem/nothing", `course/${one}`, `strange/${one}`]) expect((await admin.get(`/admin/content/${path}`)).status).toBe(404);
  });
});
