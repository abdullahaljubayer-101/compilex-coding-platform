import { describe, expect, it } from "vitest";
import { languageOf, listOf, solution, standingOf, startPracticeSite, submit } from "../helpers/solving.ts";

/** Minutes until something happens. The clock of the tests starts on Sunday, 10 January 2027, at noon in Dhaka. */
const untilMidnight = 12 * 60;
const aDay = 24 * 60;

describe("the own points, level and streak", () => {
  it("start at nothing for a new account, and grow with each solved problem", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    const before = await standingOf(browser);
    expect(before).toMatchObject({ xp: 0, rank: null, streak: { current: 0, longest: 0, isTodayDone: false } });

    const { xp, bonusXp } = await submit(browser, "two-sum");
    const after = await standingOf(browser);
    expect(after).toMatchObject({ xp: xp + bonusXp, people: before.people + 1, streak: { current: 1, longest: 1, isTodayDone: true } });
    expect(after.rank).toBeLessThanOrEqual(after.people);
  });

  it("count a day by the clock in Dhaka, and a streak lives until the next day is over", async () => {
    const { site, signedIn } = await startPracticeSite();
    const { user } = await signedIn();
    const streak = async () => {
      const browser = site.openBrowser();
      await site.enterAs(browser, user);
      return Object.values((await standingOf(browser)).streak);
    };
    const solve = async (code: string) => {
      const browser = site.openBrowser();
      await site.enterAs(browser, user);
      await submit(browser, "two-sum", solution(code));
    };

    site.passTime(untilMidnight - 1);
    await solve("right");
    expect(await streak()).toEqual([1, 1, true]);
    // Two minutes later it is another day, although it is still the same evening in UTC.
    site.passTime(2);
    expect(await streak()).toEqual([1, 1, false]);
    await solve("right again");
    expect(await streak()).toEqual([2, 2, true]);

    site.passTime(2 * aDay - 2);
    expect(await streak()).toEqual([2, 2, false]);
    site.passTime(1);
    expect(await streak()).toEqual([0, 2, false]);
    await solve("right once more");
    expect(await streak()).toEqual([1, 2, true]);
  });

  it("do not grow by wrong answers, by Run, or by a second answer on the same day", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    await submit(browser, "two-sum", solution("wrong"));
    await browser.post("/problems/two-sum/run", solution());
    expect(await standingOf(browser)).toMatchObject({ xp: 0, streak: { current: 0 } });
    await submit(browser, "two-sum");
    await submit(browser, "three-sum");
    expect((await standingOf(browser)).streak).toEqual({ current: 1, longest: 1, isTodayDone: true });
  });

  it("do not grow by code that was accepted before, whatever its spaces, line breaks and language are", async () => {
    const { site, signedIn } = await startPracticeSite();
    const { user } = await signedIn();
    const nextDay = async (slug: string, ...answers: ReturnType<typeof solution>[]) => {
      site.passTime(aDay);
      const browser = site.openBrowser();
      await site.enterAs(browser, user);
      const results = [];
      for (const answer of answers) results.push((await submit(browser, slug, answer)).needsNewCode);
      return [...results, (await standingOf(browser)).streak.current];
    };
    expect(await nextDay("two-sum", solution("if right:\n    print(1)"))).toEqual([false, 1]);
    expect(await nextDay("two-sum", solution("if right:\n    print(1)"), solution("if  right :\r\n\tprint( 1 )\n\n"))).toEqual([true, true, 1]);
    // Nothing was handed in that counts, so the streak is over and starts again with new code for the old problem.
    expect(await nextDay("two-sum", solution("if right:\n    print(1)", "java"), solution("if right:\n    print(2)"))).toEqual([true, false, 1]);
    // Another problem is something else, also with the same text. Afterwards the day counts already.
    expect(await nextDay("three-sum", solution("if right:\n    print(1)"), solution("if right:\n    print(1)"))).toEqual([false, false, 2]);
    // A wrong answer was never accepted, so making it right later counts.
    expect(await nextDay("two-sum", solution("wrong"), solution("right at last"))).toEqual([false, false, 3]);
  });

  it("count a day once and correctly when the same code arrives twice at the same moment", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    const results = await Promise.all([1, 2, 3].map(() => submit(browser, "two-sum")));
    expect(results.map(({ needsNewCode }) => needsNewCode)).toEqual([false, false, false]);
    expect((await standingOf(browser)).streak).toEqual({ current: 1, longest: 1, isTodayDone: true });
  });

  it("do not exist for employers and admins", async () => {
    const { site, signedIn, demo } = await startPracticeSite();
    const [employer, admin] = [await signedIn({ role: "employer" }), await signedIn({ role: "admin" })];
    await submit(admin, "two-sum");
    for (const browser of [employer, admin, await demo("employer"), await demo("admin")]) {
      expect((await listOf(browser)).progress?.standing).toBeNull();
    }
    expect(await site.database.repositories.activity.days([admin.user.id])).toEqual(new Map());
  });

  it("are there at once in the demo: a streak of three days that waits for today, at every time of the day", async () => {
    for (const minutes of [0, untilMidnight - 1, untilMidnight + 1]) {
      const { site, demo } = await startPracticeSite();
      site.passTime(minutes);
      const browser = await demo();
      expect(await standingOf(browser)).toMatchObject({ xp: 150, streak: { current: 3, longest: 3, isTodayDone: false } });
      await submit(browser, "three-sum");
      expect((await standingOf(browser)).streak).toEqual({ current: 4, longest: 4, isTodayDone: true });
    }
  });
});

describe("levels and badges after an answer", () => {
  it("are told once, when they are new", async () => {
    const { signedIn } = await startPracticeSite();
    const browser = await signedIn();
    const { weekly } = await listOf(browser);
    expect(await submit(browser, weekly.slug, solution("wrong", languageOf(weekly.slug)))).toMatchObject({ newLevel: null, newBadges: [] });
    const first = await submit(browser, weekly.slug);
    expect(first.newBadges).toEqual(["first_solve", "weekly_winner"]);
    expect(first.newLevel).toBe(2);
    expect(await submit(browser, weekly.slug)).toMatchObject({ xp: 0, newLevel: null, newBadges: [] });
  });

  it("come once when the two answers that they need arrive at the same moment", async () => {
    const { site, signedIn } = await startPracticeSite();
    const browser = await signedIn();
    for (const slug of ["two-sum", "linked-list", "format-a-relative-time"]) await submit(browser, slug);
    const last = ["parse-a-query-string", "employees-by-department"];
    const results = await Promise.all([...last, ...last].map((slug) => submit(browser, slug)));
    expect(results.flatMap(({ newBadges }) => newBadges)).toEqual(["all_categories"]);
    const kept = await site.database.repositories.badges.list(browser.user.id);
    expect(kept.filter(({ badge }) => badge === "all_categories")).toHaveLength(1);
  });

  it("are not for admins", async () => {
    const { site, signedIn } = await startPracticeSite();
    const admin = await signedIn({ role: "admin" });
    expect(await submit(admin, "two-sum")).toMatchObject({ verdict: "accepted", newLevel: null, newBadges: [] });
    expect(await site.database.repositories.badges.list(admin.user.id)).toEqual([]);
  });

  it("need no answer that a new demo visit has given already", async () => {
    const { demo } = await startPracticeSite();
    const { newBadges } = await submit(await demo(), "three-sum");
    expect(newBadges).not.toContain("first_solve");
  });
});
