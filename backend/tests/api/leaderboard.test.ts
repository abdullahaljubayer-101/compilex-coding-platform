import { boardSchema, type BoardName } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import type { User } from "../../src/ports/user-repository.ts";
import { languageOf, listOf, solution, startPracticeSite, submit } from "../helpers/solving.ts";
import type { Browser } from "../helpers/start-site.ts";

const live = { reads: ["live"], writes: "live" };
/** Minutes. The clock of the tests starts on Sunday, 10 January 2027, at noon in Dhaka. */
const [aDay, untilMonday] = [24 * 60, 12 * 60];
const untilFebruary = untilMonday + 21 * aDay;

async function boardOf(browser: Browser, name: BoardName, page = 1) {
  const path = name === "friends" ? `/leaderboard/friends?page=${page}` : `/leaderboard?board=${name}&page=${page}`;
  return boardSchema.parse((await browser.get(path)).body);
}

/** Everybody on all pages. */
async function rowsOf(browser: Browser, name: BoardName) {
  const { rows, total, pageSize } = await boardOf(browser, name);
  for (let page = 2; page <= Math.ceil(total / pageSize); page++) rows.push(...(await boardOf(browser, name, page)).rows);
  expect(rows).toHaveLength(total);
  return rows;
}

async function start() {
  const practice = await startPracticeSite();
  const { site } = practice;
  /** Gives points at this moment, for tests that are not about solving. */
  const earn = (user: User, amount: number) =>
    site.database.repositories.xp.add(
      { reads: [], writes: user.workspaceId },
      { userId: user.id, reason: "problem_solved", ref: crypto.randomUUID(), amount, createdAt: site.now() },
    );
  /** A session ends when nobody uses it for a while, so a person signs in again after a long time. */
  const again = async (user: User) => {
    const browser = site.openBrowser();
    await site.enterAs(browser, user);
    return browser;
  };
  return { ...practice, earn, again };
}

describe("the leaderboard", () => {
  it("is full for everyone, from low to high, with a label on all sample people", async () => {
    const { site, signedIn, demo } = await start();
    const stranger = site.openBrowser();
    for (const name of ["all", "month", "improvers"] as const) {
      const rows = await rowsOf(stranger, name);
      expect(rows.length).toBeGreaterThan(14);
      expect(rows.every(({ isSample, username, isYou, isFollowed }) => isSample && username.endsWith("-sample") && !isYou && !isFollowed)).toBe(true);
      expect(rows.map(({ xp }) => xp)).toEqual(rows.map(({ xp }) => xp).toSorted((a, b) => b - a));
      expect(rows.at(-1)!.xp).toBe(10);
      expect(await rowsOf(await signedIn(), name)).toEqual(rows);
    }
    const inTheDemo = await rowsOf(await demo(), "all");
    expect(inTheDemo.filter(({ isSample }) => !isSample)).toMatchObject([{ username: "demo-learner", isYou: true, xp: 150, solved: 3, level: 2, streak: 3 }]);
  });

  it("lets a new learner pass somebody with the first easy problem, on every board", async () => {
    const { signedIn } = await start();
    const browser = await signedIn();
    expect((await boardOf(browser, "all")).you).toBeNull();
    const { weekly } = await listOf(browser);
    const slug = weekly.slug === "two-sum" ? "linked-list" : "two-sum";
    await submit(browser, slug);
    for (const name of ["all", "month", "improvers"] as const) {
      const { you, total } = await boardOf(browser, name);
      expect(you).toMatchObject({ isYou: true, isSample: false, xp: 50, solved: 1, level: 1, streak: 1, climbed: null });
      expect(you!.rank).toBeLessThanOrEqual(total - 3);
      expect((await rowsOf(browser, name)).filter(({ isYou }) => isYou)).toEqual([you]);
    }
  });

  it("gives people with the same points the same place, and leaves out the next one", async () => {
    const { site, signedIn, earn } = await start();
    const people = [await signedIn({ username: "first" }), await signedIn({ username: "second" }), await signedIn({ username: "third" })];
    for (const { user } of people) {
      await earn(user, 5000);
      site.passTime(1);
    }
    const rows = await rowsOf(people[0]!, "all");
    expect(rows.slice(0, 4).map(({ username, rank }) => [username, rank]).slice(0, 3)).toEqual([["first", 1], ["second", 1], ["third", 1]]);
    expect(rows[3]!.rank).toBe(4);
  });

  it("does not list learners with 0 XP, employers or admins", async () => {
    const { signedIn, earn } = await start();
    const learner = await signedIn({ username: "without-points" });
    const [employer, admin] = [await signedIn({ username: "boss", role: "employer" }), await signedIn({ username: "chief", role: "admin" })];
    for (const { user } of [employer, admin]) await earn(user, 9000);
    for (const browser of [learner, employer, admin]) {
      const { you } = await boardOf(browser, "all");
      expect(you).toBeNull();
      const names = (await rowsOf(browser, "all")).map(({ username }) => username);
      for (const name of ["without-points", "boss", "chief"]) expect(names).not.toContain(name);
    }
  });

  it("refuses what is no board and no page", async () => {
    const { site } = await start();
    const browser = site.openBrowser();
    for (const query of ["board=friends", "board=x", "page=0", "page=-1", "page=1.5", "page=x"]) {
      expect([query, (await browser.get(`/leaderboard?${query}`)).status]).toEqual([query, 400]);
    }
    expect(await boardOf(browser, "all", 999)).toMatchObject({ rows: [], you: null });
  });
});

describe("weeks and months", () => {
  it("start on Monday and on the first day, at midnight in Dhaka", async () => {
    const { site } = await start();
    const browser = site.openBrowser();
    const times = async (name: BoardName) => {
      const { startsAt, endsAt } = await boardOf(browser, name);
      return [startsAt, endsAt];
    };
    expect(await times("all")).toEqual([null, null]);
    expect(await times("month")).toEqual(["2026-12-31T18:00:00.000Z", "2027-01-31T18:00:00.000Z"]);
    expect(await times("improvers")).toEqual(["2027-01-03T18:00:00.000Z", "2027-01-10T18:00:00.000Z"]);
    site.passTime(untilMonday - 1);
    expect(await times("improvers")).toEqual(["2027-01-03T18:00:00.000Z", "2027-01-10T18:00:00.000Z"]);
    site.passTime(1);
    expect(await times("improvers")).toEqual(["2027-01-10T18:00:00.000Z", "2027-01-17T18:00:00.000Z"]);
    site.passTime(untilFebruary - untilMonday - 1);
    expect((await times("month"))[0]).toBe("2026-12-31T18:00:00.000Z");
    site.passTime(1);
    expect(await times("month")).toEqual(["2027-01-31T18:00:00.000Z", "2027-02-28T18:00:00.000Z"]);
  });

  it("begin again at nothing, while the points of all time stay", async () => {
    const { site, signedIn, again } = await start();
    const { user } = await signedIn();
    site.passTime(untilMonday - 1);
    await submit(await again(user), "three-sum");
    const pointsOn = async (name: BoardName) => (await boardOf(await again(user), name)).you?.xp ?? 0;
    const total = await pointsOn("all");
    expect(total).toBeGreaterThanOrEqual(100);
    expect([await pointsOn("month"), await pointsOn("improvers")]).toEqual([total, total]);

    // Midnight between Sunday and Monday.
    site.passTime(1);
    expect([await pointsOn("all"), await pointsOn("month"), await pointsOn("improvers")]).toEqual([total, total, 0]);
    // The first moment of February is also a Monday.
    site.passTime(untilFebruary - untilMonday);
    expect([await pointsOn("all"), await pointsOn("month"), await pointsOn("improvers")]).toEqual([total, 0, 0]);
    // The same answer again brings the day, but no points for a new month.
    await submit(await again(user), "three-sum", solution("right again"));
    expect(await pointsOn("month")).toBeLessThanOrEqual(50);
  });

  it("are full of sample people again after the nightly job, also in the first minutes", async () => {
    const { site } = await start();
    const browser = site.openBrowser();
    site.passTime(untilFebruary + 5);
    // Before the job has run, both boards are really empty, and the page has to say so.
    expect(await boardOf(browser, "month")).toMatchObject({ rows: [], total: 0 });
    await site.services.nightly.run();
    for (const name of ["month", "improvers"] as const) expect((await rowsOf(browser, name)).length).toBeGreaterThan(14);
  });

  it("show how many places somebody won since Monday", async () => {
    const { site, signedIn, earn, again } = await start();
    const [nadia, omar] = [await signedIn({ username: "nadia" }), await signedIn({ username: "omar" })];
    await earn(nadia.user, 5000);
    await earn(omar.user, 6000);
    site.passTime(untilMonday);
    await earn(nadia.user, 2000);
    await earn((await signedIn({ username: "fresh" })).user, 100);
    const rows = await rowsOf(await again(nadia.user), "improvers");
    expect(rows.find(({ isYou }) => isYou)).toMatchObject({ xp: 2000, rank: 1, climbed: 1 });
    expect(rows.find(({ username }) => username === "fresh")).toMatchObject({ xp: 100, climbed: null });
    expect(rows.map(({ username }) => username)).not.toContain("omar");
    expect((await rowsOf(await again(nadia.user), "all")).every(({ climbed }) => climbed === null)).toBe(true);
  });
});

describe("the board of friends", () => {
  it("compares the reader with the people whom the reader follows, also without points", async () => {
    const { signedIn, earn } = await start();
    const [nadia, omar, lena] = [await signedIn({ username: "nadia" }), await signedIn({ username: "omar" }), await signedIn({ username: "lena" })];
    expect(await boardOf(nadia, "friends")).toMatchObject({ total: 1, rows: [{ username: "nadia", isYou: true, rank: null, xp: 0 }] });

    await earn(omar.user, 70);
    await earn(lena.user, 500);
    await nadia.send("PUT", "/people/omar/follow");
    await nadia.send("PUT", "/people/mira-joshi-sample/follow");
    const rows = await rowsOf(nadia, "friends");
    expect(rows.map(({ username, rank, isFollowed }) => [username, rank, isFollowed])).toEqual([
      ["omar", 1, true],
      ["mira-joshi-sample", 2, true],
      ["nadia", null, false],
    ]);
    // Being followed changes nothing for the other one.
    expect(await boardOf(omar, "friends")).toMatchObject({ total: 1 });
    await nadia.send("DELETE", "/people/omar/follow");
    expect((await rowsOf(nadia, "friends")).map(({ username }) => username)).toEqual(["mira-joshi-sample", "nadia"]);
  });

  it("is there for admins without themselves, and not for employers and strangers", async () => {
    const { site, signedIn, demo } = await start();
    const admin = await signedIn({ role: "admin" });
    expect(await boardOf(admin, "friends")).toMatchObject({ total: 0, rows: [], you: null });
    await admin.send("PUT", "/people/mira-joshi-sample/follow");
    expect((await rowsOf(admin, "friends")).map(({ username }) => username)).toEqual(["mira-joshi-sample"]);
    expect((await site.openBrowser().get("/leaderboard/friends")).status).toBe(401);
    for (const employer of [await signedIn({ role: "employer" }), await demo("employer")]) {
      expect((await employer.get("/leaderboard/friends")).status).toBe(403);
    }
  });

  it("is filled in the demo, with people above and below", async () => {
    const { demo } = await start();
    const { rows, you } = await boardOf(await demo(), "friends");
    expect(rows).toHaveLength(5);
    expect(you!.rank).toBeGreaterThan(1);
    expect(you!.rank).toBeLessThan(5);
  });
});

describe("who is on the boards of whom", () => {
  it("never mixes demo visits with each other or with real people, not in a place and not in a number", async () => {
    const { site, signedIn, demo, earn } = await start();
    const names = ["all", "month", "improvers"] as const;
    const [visitor, stranger] = [await demo(), site.openBrowser()];
    const seenBy = (browser: Browser) => Promise.all(names.map((name) => rowsOf(browser, name)));
    const before = [await seenBy(visitor), await rowsOf(visitor, "friends"), await seenBy(stranger)];

    const real = await signedIn({ username: "real-one" });
    await earn(real.user, 7000);
    const otherVisitor = await demo();
    for (const slug of ["three-sum", "word-search-tree"]) await submit(otherVisitor, slug);
    expect([await seenBy(visitor), await rowsOf(visitor, "friends"), await seenBy(stranger)]).toEqual(before);

    const { weekly } = await listOf(visitor);
    await submit(visitor, weekly.slug, solution("right", languageOf(weekly.slug)));
    for (const rows of await seenBy(real)) expect(rows.map(({ username }) => username)).not.toContain("demo-learner");
    expect((await boardOf(real, "all")).you?.rank).toBe(1);
    expect((await boardOf(visitor, "all")).you!.xp).toBe(150 + weekly.xp + weekly.bonusXp);
  });

  it("leaves out people who hide, are suspended or have deleted their account, and closes the gap", async () => {
    const { site, signedIn, earn } = await start();
    const [reader, hidden, gone] = [await signedIn({ username: "reader" }), await signedIn({ username: "hidden" }), await signedIn({ username: "gone" })];
    await earn(reader.user, 5000);
    await earn(hidden.user, 6000);
    await earn(gone.user, 7000);
    await reader.send("PUT", "/people/hidden/follow");
    await reader.send("PUT", "/people/gone/follow");
    const mine = async () => [(await boardOf(reader, "all")).you!.rank, (await rowsOf(reader, "friends")).length];
    expect(await mine()).toEqual([3, 3]);

    const { users } = site.database.repositories;
    await users.update(live, hidden.user.id, { isPublic: false });
    expect(await mine()).toEqual([2, 2]);
    // The hidden person still sees the own place.
    expect((await boardOf(hidden, "all")).you).toMatchObject({ rank: 2, isYou: true });
    await users.update(live, hidden.user.id, { isPublic: true, status: "suspended" });
    expect(await mine()).toEqual([2, 2]);
    await users.remove(live, gone.user.id);
    expect(await mine()).toEqual([1, 1]);
  });

  it("shows no email address and no id of anybody", async () => {
    const { signedIn, earn } = await start();
    const nadia = await signedIn({ email: "nadia@private.example" });
    await earn(nadia.user, 300);
    const omar = await signedIn();
    for (const path of ["/leaderboard", "/leaderboard?board=month", "/leaderboard?board=improvers", "/leaderboard/friends"]) {
      const { status, body } = await omar.get(path);
      expect(status).toBe(200);
      // Exactly the fields of the shared description, and nothing that somebody added by mistake.
      expect(boardSchema.strict().parse(body)).toEqual(body);
      expect(Object.keys(body.rows[0]).toSorted()).toEqual(Object.keys(boardSchema.shape.rows.element.shape).toSorted());
      expect(JSON.stringify(body)).not.toMatch(/@|private|[\da-f]{8}-[\da-f]{4}-/);
    }
  });

  it("counts the points once when many right answers arrive at the same moment", async () => {
    const { site, signedIn } = await start();
    const browser = await signedIn();
    const second = site.openBrowser();
    await site.enterAs(second, browser.user);
    await Promise.all([browser, second, browser, second].map((tab, index) => submit(tab, "three-sum", solution(`right ${index % 2}`))));
    const { you } = await boardOf(browser, "all");
    const { weekly } = await listOf(browser);
    expect(you).toMatchObject({ xp: 100 + (weekly.slug === "three-sum" ? 50 : 0), solved: 1, streak: 1 });
  });
});
