import { publicProfileSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { courses, paths } from "../../content/courses/index.ts";
import { tutorials } from "../../content/tutorials/index.ts";
import { limits } from "../../src/policies/limits.ts";
import { dayOf } from "../../src/services/days.ts";
import { almostRight, answer, courseOf, learningOf, lessonOf, python, rightAnswers, tutorialOf, typescript } from "../helpers/learning.ts";
import { standingOf, startPracticeSite, submit } from "../helpers/solving.ts";
import type { Browser } from "../helpers/start-site.ts";

const aDay = 24 * 60;
const slugs = python.lessons.map(({ slug }) => slug);
const [first, second] = slugs as [string, string];
const put = (browser: Browser, path: string) => browser.send("PUT", path);
const summaryOf = async (browser: Browser, slug: string) => (await learningOf(browser)).courses.find((course) => course.slug === slug)!;

describe("the learning pages", () => {
  it("show all paths, courses and tutorials to everyone, with numbers from the real content", async () => {
    const { site } = await startPracticeSite();
    const seen = await learningOf(site.openBrowser());
    expect(seen.paths.map(({ slug }) => slug)).toEqual(paths.map(({ slug }) => slug));
    expect(seen.courses.map(({ slug, lessons }) => [slug, lessons])).toEqual(courses.map(({ slug, lessons }) => [slug, lessons.length]));
    expect(seen.tutorials.map(({ slug }) => slug)).toEqual(tutorials.map(({ slug }) => slug));
    expect(seen.next).toBeNull();
    for (const course of seen.courses) {
      expect(course).toMatchObject({ passed: 0, isEnrolled: false, isSaved: false });
      expect(course.minutes).toBeGreaterThan(0);
      const details = await courseOf(site.openBrowser(), course.slug);
      expect(details.plan).toHaveLength(course.lessons);
      expect(details.plan.reduce((sum, { minutes }) => sum + minutes, 0)).toBe(course.minutes);
      expect(details.next?.slug).toBe(details.plan[0]?.slug);
    }
  });

  it("show every tutorial to everyone, whole, but without what only the tests need", async () => {
    const { site, demo } = await startPracticeSite();
    for (const browser of [site.openBrowser(), await demo("employer")]) {
      for (const { slug, title, sections } of tutorials) {
        const read = await tutorialOf(browser, slug);
        expect(read).toMatchObject({ title, isSaved: false });
        expect(read.minutes).toBeGreaterThan(1);
        expect(read.sections.map(({ content }) => content.length)).toEqual(sections.map(({ content }) => content.length));
        expect(JSON.stringify(read)).not.toMatch(/"(keepsRunning|breaks)"/);
      }
    }
  });

  it("lead from lesson to lesson", async () => {
    const { site } = await startPracticeSite();
    const read = await Promise.all(slugs.map((slug) => lessonOf(site.openBrowser(), python.slug, slug)));
    expect(read.map(({ number }) => number)).toEqual([1, 2, 3, 4, 5]);
    expect(read.map(({ previous }) => previous?.slug)).toEqual([undefined, ...slugs.slice(0, -1)]);
    expect(read.map(({ following }) => following?.slug)).toEqual([...slugs.slice(1), undefined]);
  });

  it("offer problems and algorithms that fit the lesson", async () => {
    const { site } = await startPracticeSite();
    const read = await lessonOf(site.openBrowser(), python.slug, "lists-and-loops");
    expect(read).toMatchObject({ practice: [{ slug: "longest-common-start", title: "Longest Common Start", difficulty: "easy" }], watch: ["bubble-sort"] });
    expect(await lessonOf(site.openBrowser(), python.slug, first)).toMatchObject({ practice: [], watch: [] });
  });

  it("say when something does not exist", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    for (const path of ["/courses/nothing", "/courses/nothing/lessons/one", `/courses/${python.slug}/lessons/generics`, "/tutorials/nothing"]) {
      expect((await browser.get(path)).status).toBe(404);
    }
    expect((await browser.post(`/courses/${python.slug}/lessons/generics/quiz`, { answers: [0, 0, 0] })).status).toBe(404);
    for (const path of ["/enrollments/course/nothing", "/enrollments/path/nothing", "/bookmarks/course/nothing", "/bookmarks/tutorial/nothing", "/enrollments/tutorial/nothing"]) {
      expect((await put(browser, path)).status).toBe(404);
    }
  });
});

describe("the right answers", () => {
  /** Every explanation, and the names of the two fields that only the server knows. */
  const secrets = courses.flatMap(({ lessons }) => lessons.flatMap(({ quiz }) => quiz.flatMap(({ options }) => options.map(({ why }) => why))));
  const expectNoSecret = (body: unknown) => {
    const text = JSON.stringify(body);
    expect(text).not.toMatch(/"(isRight|why)"/);
    for (const secret of secrets) expect(text).not.toContain(JSON.stringify(secret).slice(1, -1));
  };

  it("never reach a browser that only reads, also not after passing", async () => {
    const { site, signedIn, demo } = await startPracticeSite();
    const passed = await signedIn();
    await answer(passed, python.slug, first);
    for (const browser of [site.openBrowser(), passed, await signedIn({ role: "admin" }), await demo("admin")]) {
      expectNoSecret((await browser.get("/learning")).body);
      for (const { slug, lessons } of courses) {
        expectNoSecret((await browser.get(`/courses/${slug}`)).body);
        for (const lesson of lessons) expectNoSecret((await browser.get(`/courses/${slug}/lessons/${lesson.slug}`)).body);
      }
    }
  });

  it("are not told by a wrong answer: it explains only what was chosen", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    const chosen = almostRight(python.slug, first);
    const { quiz } = python.lessons[0]!;
    const { body } = await browser.post(`/courses/${python.slug}/lessons/${first}/quiz`, { answers: chosen });
    expect(body).toEqual({
      answers: quiz.map(({ options }, index) => ({ isRight: index > 0, why: options[chosen[index]!]!.why })),
      ...{ isPassed: false, xp: 0, newLevel: null, newBadges: [], finishesCourse: false },
    });
    const right = quiz[0]!.options.find(({ isRight }) => isRight)!;
    expect(JSON.stringify(body)).not.toContain(JSON.stringify(right.why).slice(1, -1));
  });

  it("need one chosen option for every question, and nothing is told or kept before", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    const right = rightAnswers(python.slug, first);
    for (const answers of [[], right.slice(1), [...right, 0], [...right.slice(1), 3], [...right.slice(1), -1], [...right.slice(1), null], [...right.slice(1), 0.5], "012"]) {
      const { status, body } = await browser.post(`/courses/${python.slug}/lessons/${first}/quiz`, { answers });
      expect(status).toBe(400);
      expectNoSecret(body);
    }
    expect((await summaryOf(browser, python.slug)).passed).toBe(0);
  });
});

describe("a quiz", () => {
  it("brings 10 XP, the day for the streak and the course, but only the first time", async () => {
    const { site, signedIn } = await startPracticeSite();
    const browser = await signedIn();
    await answer(browser, python.slug, first, almostRight(python.slug, first));
    expect(await standingOf(browser)).toMatchObject({ xp: 0, streak: { current: 0 } });
    expect(await summaryOf(browser, python.slug)).toMatchObject({ passed: 0, isEnrolled: false });

    expect(await answer(browser, python.slug, first)).toMatchObject({ isPassed: true, xp: 10, newLevel: null, newBadges: [], finishesCourse: false });
    expect(await standingOf(browser)).toMatchObject({ xp: 10, streak: { current: 1, isTodayDone: true } });
    expect(await summaryOf(browser, python.slug)).toMatchObject({ passed: 1, isEnrolled: true });
    expect((await lessonOf(browser, python.slug, first)).passed).toEqual({ on: "2027-01-10", isSample: false });

    site.passTime(aDay);
    await site.enterAs(browser, browser.user);
    expect(await answer(browser, python.slug, first)).toMatchObject({ isPassed: true, xp: 0 });
    expect(await standingOf(browser)).toMatchObject({ xp: 10, streak: { current: 1, isTodayDone: false } });
    // The date of the first time stays, also after a wrong answer.
    await answer(browser, python.slug, first, almostRight(python.slug, first));
    expect((await lessonOf(browser, python.slug, first)).passed).toEqual({ on: "2027-01-10", isSample: false });
    await answer(browser, python.slug, second);
    expect(await standingOf(browser)).toMatchObject({ xp: 20, streak: { current: 2, isTodayDone: true } });
  });

  it("brings everything only once when many attempts arrive at the same moment", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    const results = await Promise.all(Array.from({ length: 8 }, () => answer(browser, python.slug, first)));
    expect(results.every(({ isPassed }) => isPassed)).toBe(true);
    expect(results.map(({ xp }) => xp).toSorted()).toEqual([0, 0, 0, 0, 0, 0, 0, 10]);
    expect((await standingOf(browser)).xp).toBe(10);
  });

  it("can bring a new level, and its day keeps a streak alive that began with a problem", async () => {
    const { site, signedIn } = await startPracticeSite();
    const browser = await signedIn();
    expect(await submit(browser, "two-sum")).toMatchObject({ xp: 50, bonusXp: 0 });
    site.passTime(aDay);
    await site.enterAs(browser, browser.user);
    const results = [];
    for (const lesson of slugs) results.push(await answer(browser, python.slug, lesson));
    expect(results.map(({ newLevel }) => newLevel)).toEqual([null, null, null, null, 2]);
    expect(await standingOf(browser)).toMatchObject({ xp: 100, streak: { current: 2 } });
  });

  it("gives the badge Course Finisher with the last missing lesson, whatever the order is", async () => {
    const { site, signedIn } = await startPracticeSite();
    const browser = await signedIn();
    for (const lesson of slugs.slice(2)) {
      expect(await answer(browser, python.slug, lesson)).toMatchObject({ newBadges: [], finishesCourse: false });
    }
    // A lesson of another course is not the missing one.
    expect(await answer(browser, typescript.slug, typescript.lessons[0]!.slug)).toMatchObject({ newBadges: [], finishesCourse: false });
    const last = await Promise.all([first, second, first, second].map((lesson) => answer(browser, python.slug, lesson)));
    expect(last.flatMap(({ newBadges }) => newBadges)).toEqual(["course_finisher"]);
    expect(last.filter(({ finishesCourse }) => finishesCourse)).toHaveLength(1);
    expect((await courseOf(browser, python.slug)).next).toBeNull();
    expect(await site.database.repositories.badges.list(browser.user.id)).toEqual([{ badge: "course_finisher", earnedAt: site.now() }]);

    expect(await answer(browser, python.slug, first)).toMatchObject({ newBadges: [], finishesCourse: false });
    for (const { slug } of typescript.lessons) expect((await answer(browser, typescript.slug, slug)).newBadges).toEqual([]);
  });

  it("keeps the progress of employers and admins, but gives them no points, badges or days", async () => {
    const { site, signedIn } = await startPracticeSite();
    for (const role of ["employer", "admin"] as const) {
      const browser = await signedIn({ role });
      const results = [];
      for (const lesson of slugs) results.push(await answer(browser, python.slug, lesson));
      expect(results.map(({ xp, newBadges, finishesCourse }) => [xp, newBadges, finishesCourse])).toEqual(slugs.map((slug) => [0, [], slug === slugs.at(-1)]));
      expect((await summaryOf(browser, python.slug)).passed).toBe(5);
      const { xp, badges, activity } = site.database.repositories;
      expect([await xp.list(browser.user.id), await badges.list(browser.user.id), await activity.days([browser.user.id])]).toEqual([[], [], new Map()]);
    }
  });

  it("cannot be tried without an end", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    const attempt = () => browser.post(`/courses/${python.slug}/lessons/${first}/quiz`, { answers: almostRight(python.slug, first) });
    for (let count = 0; count < limits.savesPerUser.max; count++) expect((await attempt()).status).toBe(200);
    expect((await attempt()).status).toBe(429);
  });
});

describe("starting, continuing and saving", () => {
  it("is empty for a new account, and goes on with the first lesson that is not passed", async () => {
    const { site, signedIn } = await startPracticeSite();
    const browser = await signedIn();
    expect((await learningOf(browser)).next).toBeNull();

    expect((await put(browser, `/enrollments/course/${python.slug}`)).status).toBe(204);
    expect((await learningOf(browser)).next).toMatchObject({ slug: first, number: 1, course: { slug: python.slug } });
    await answer(browser, python.slug, first);
    await answer(browser, python.slug, slugs[2]!);
    expect((await learningOf(browser)).next).toMatchObject({ slug: second, number: 2 });
    expect((await courseOf(browser, python.slug)).next?.slug).toBe(second);

    // The course with the newest activity comes first, and a finished one is over.
    site.passTime(1);
    await put(browser, `/enrollments/course/${typescript.slug}`);
    expect((await learningOf(browser)).next?.course.slug).toBe(typescript.slug);
    site.passTime(1);
    for (const lesson of slugs) await answer(browser, python.slug, lesson);
    expect((await learningOf(browser)).next?.course.slug).toBe(typescript.slug);
  });

  it("follows the order of a path", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    expect((await put(browser, "/enrollments/path/back-end-developer")).status).toBe(204);
    expect((await learningOf(browser)).paths.filter(({ isEnrolled }) => isEnrolled).map(({ slug }) => slug)).toEqual(["back-end-developer"]);
    const { courses: steps } = paths.find(({ slug }) => slug === "back-end-developer")!;
    expect(steps).toHaveLength(3);
    for (const { slug, lessons } of steps.map((step) => courses.find((course) => course.slug === step)!)) {
      expect((await learningOf(browser)).next?.course.slug).toBe(slug);
      for (const lesson of lessons) await answer(browser, slug, lesson.slug);
    }
    expect((await learningOf(browser)).next).toBeNull();
    expect((await browser.delete("/enrollments/path/back-end-developer")).status).toBe(204);
    expect((await learningOf(browser)).paths.some(({ isEnrolled }) => isEnrolled)).toBe(false);
  });

  it("can be undone without losing passed lessons", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    await answer(browser, python.slug, first);
    expect((await browser.delete(`/enrollments/course/${python.slug}`)).status).toBe(204);
    expect(await learningOf(browser)).toMatchObject({ next: null });
    expect(await summaryOf(browser, python.slug)).toMatchObject({ isEnrolled: false, passed: 1 });
  });

  it("saves a course for later without starting it", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    for (const { slug } of courses) {
      expect((await put(browser, `/bookmarks/course/${slug}`)).status).toBe(204);
      expect(await summaryOf(browser, slug)).toMatchObject({ isSaved: true, isEnrolled: false });
    }
    expect((await browser.delete(`/bookmarks/course/${python.slug}`)).status).toBe(204);
    expect((await summaryOf(browser, python.slug)).isSaved).toBe(false);
  });
});

describe("a tutorial", () => {
  const { slug } = tutorials[0]!;
  const savedIn = async (browser: Browser) => (await learningOf(browser)).tutorials.filter(({ isSaved }) => isSaved).map((entry) => entry.slug);

  it("can be saved and taken off the list again, and a course is another thing", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    expect((await put(browser, `/bookmarks/tutorial/${slug}`)).status).toBe(204);
    expect(await savedIn(browser)).toEqual([slug]);
    expect((await tutorialOf(browser, slug)).isSaved).toBe(true);
    expect((await learningOf(browser)).courses.some(({ isSaved }) => isSaved)).toBe(false);
    expect((await put(browser, `/bookmarks/course/${slug}`)).status).toBe(404);
    expect((await browser.delete(`/bookmarks/tutorial/${slug}`)).status).toBe(204);
    expect(await savedIn(browser)).toEqual([]);
  });

  it("is saved already for a demo learner, and its list is private", async () => {
    const { demo, signedIn } = await startPracticeSite();
    expect(await savedIn(await demo())).toEqual([slug]);
    expect(await savedIn(await signedIn())).toEqual([]);
  });
});

describe("the first look", () => {
  it("shows sample people at work, and marks each of them", async () => {
    const { site } = await startPracticeSite();
    for (const { slug } of courses) {
      const { learners, lastLearners } = await courseOf(site.openBrowser(), slug);
      expect(learners).toBeGreaterThanOrEqual(5);
      expect(lastLearners).toHaveLength(5);
      expect(lastLearners.every(({ isSample }) => isSample)).toBe(true);
    }
  });

  it("gives a demo learner something to go on with, marked as a sample", async () => {
    const { site, demo } = await startPracticeSite();
    const visitor = await demo();
    const seen = await learningOf(visitor);
    expect(seen.next).toMatchObject({ slug: slugs[2], number: 3, course: { slug: python.slug } });
    expect(seen.courses.filter(({ isEnrolled }) => isEnrolled).map(({ slug, passed }) => [slug, passed])).toEqual([[python.slug, 2]]);
    expect(seen.courses.filter(({ isSaved }) => isSaved).map(({ slug }) => slug)).toEqual([typescript.slug]);
    expect(seen.paths.filter(({ isEnrolled }) => isEnrolled)).toHaveLength(1);
    // Passing one of them again changes nothing, and a new one is not a sample.
    expect((await answer(visitor, python.slug, first)).xp).toBe(0);
    expect((await answer(visitor, python.slug, slugs[2]!)).xp).toBe(10);
    const { plan } = await courseOf(visitor, python.slug);
    expect(plan.map(({ passed }) => passed?.isSample ?? null)).toEqual([true, true, false, null, null]);
    expect(plan[2]!.passed!.on).toBe(dayOf(site.now()));
  });

  it("gives a new real account nothing that it has not done", async () => {
    const { signedIn } = await startPracticeSite();
    const seen = await learningOf(await signedIn());
    expect(seen.next).toBeNull();
    expect([...seen.courses, ...seen.paths].some(({ isEnrolled }) => isEnrolled)).toBe(false);
    expect(seen.courses.some(({ passed, isSaved }) => passed > 0 || isSaved)).toBe(false);
  });
});

describe("the profile", () => {
  const coursesOf = async (browser: Browser, username: string) =>
    publicProfileSchema.parse((await browser.get(`/people/${username}`)).body).learner?.courses;

  it("shows the started courses of a learner, and nothing for somebody who has started none", async () => {
    const { signedIn, demo } = await startPracticeSite();
    const [nadia, reader] = [await signedIn({ username: "nadia" }), await signedIn({ username: "reader" })];
    expect(await coursesOf(nadia, "nadia")).toEqual([]);
    await answer(nadia, python.slug, first);
    await put(nadia, `/enrollments/course/${typescript.slug}`);
    expect(await coursesOf(reader, "nadia")).toEqual([
      { slug: python.slug, title: python.title, lessons: 5, passed: 1 },
      { slug: typescript.slug, title: typescript.title, lessons: 5, passed: 0 },
    ]);
    expect(await coursesOf(await demo(), "demo-learner")).toEqual([{ slug: python.slug, title: python.title, lessons: 5, passed: 2 }]);
  });
});

describe("who sees what", () => {
  const changes = (browser: Browser) => [
    () => browser.post(`/courses/${python.slug}/lessons/${first}/quiz`, { answers: rightAnswers(python.slug, first) }),
    ...["/enrollments/course/", "/bookmarks/course/"].flatMap((path) => [
      () => put(browser, path + python.slug),
      () => browser.delete(path + python.slug),
    ]),
    () => put(browser, `/bookmarks/tutorial/${tutorials[0]!.slug}`),
    () => put(browser, "/enrollments/path/back-end-developer"),
  ];

  it("lets signed-out visitors read every lesson, but not answer, start or save", async () => {
    const { site } = await startPracticeSite();
    const stranger = site.openBrowser();
    expect((await stranger.get(`/courses/${python.slug}/lessons/${first}`)).status).toBe(200);
    for (const change of changes(stranger)) {
      const { status, body } = await change();
      expect(status).toBe(401);
      expect(JSON.stringify(body)).not.toMatch(/isRight|why/);
    }
  });

  it("lets everybody with an account or in the demo keep an own progress", async () => {
    const { signedIn, demo } = await startPracticeSite();
    for (const role of ["learner", "employer", "admin"] as const) {
      for (const browser of [await signedIn({ role }), await demo(role)]) {
        for (const change of changes(browser)) expect((await change()).status).toBeLessThan(300);
      }
    }
  });

  it("keeps two visitors apart, and never shows them a real person, not even in a count", async () => {
    const { signedIn, demo } = await startPracticeSite();
    const [one, other] = [await demo("employer"), await demo("employer")];
    const before = [await learningOf(other), await courseOf(other, python.slug)];

    const real = await signedIn({ username: "real-person", displayName: "Real Person" });
    await answer(real, python.slug, first);
    await answer(one, python.slug, first);
    await put(one, `/bookmarks/course/${typescript.slug}`);
    expect([await learningOf(other), await courseOf(other, python.slug)]).toEqual(before);

    const seenByOne = await courseOf(one, python.slug);
    expect(seenByOne.lastLearners[0]).toMatchObject({ username: "demo-employer", passed: 1 });
    expect(JSON.stringify(seenByOne)).not.toContain("real-person");
    const seenByReal = await courseOf(real, python.slug);
    expect(seenByReal.lastLearners[0]).toMatchObject({ username: "real-person", isSample: false });
    expect(JSON.stringify(seenByReal)).not.toContain("demo-employer");
  });

  it("does not show or count people with a hidden profile, except to themselves", async () => {
    const { signedIn } = await startPracticeSite();
    const [hidden, reader] = [await signedIn({ username: "hidden-person", isPublic: false }), await signedIn()];
    const before = await courseOf(reader, python.slug);
    await answer(hidden, python.slug, first);
    expect(await courseOf(reader, python.slug)).toEqual(before);
    expect(await courseOf(hidden, python.slug)).toMatchObject({ learners: before.learners + 1, lastLearners: [{ username: "hidden-person" }, ...before.lastLearners.slice(0, 4).map(() => expect.anything())] });
  });
});
