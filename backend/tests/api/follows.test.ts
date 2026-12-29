import { publicProfileSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { limits } from "../../src/policies/limits.ts";
import { solution, startPracticeSite, submit } from "../helpers/solving.ts";
import type { Browser } from "../helpers/start-site.ts";

const sample = "grace-kim-sample";
const profileOf = async (browser: Browser, username: string) =>
  publicProfileSchema.parse((await browser.get(`/people/${username}`)).body);
const learnerOf = async (browser: Browser, username: string) => (await profileOf(browser, username)).learner!;
const follow = (browser: Browser, username: string, method: "PUT" | "DELETE" = "PUT") =>
  browser.send(method, `/people/${username}/follow`);

describe("following somebody", () => {
  it("shows at once for both, works twice, and can be taken back", async () => {
    const { signedIn } = await startPracticeSite();
    const [nadia, omar] = [await signedIn({ username: "nadia" }), await signedIn({ username: "omar" })];
    for (const attempt of [1, 2]) expect([attempt, (await follow(nadia, "omar")).status]).toEqual([attempt, 204]);
    expect(await learnerOf(nadia, "omar")).toMatchObject({ followers: 1, following: 0, isFollowed: true });
    expect(await learnerOf(omar, "omar")).toMatchObject({ followers: 1, isFollowed: false });
    expect(await learnerOf(omar, "nadia")).toMatchObject({ followers: 0, following: 1, isFollowed: false });

    for (const attempt of [1, 2]) expect([attempt, (await follow(nadia, "omar", "DELETE")).status]).toEqual([attempt, 204]);
    expect(await learnerOf(nadia, "omar")).toMatchObject({ followers: 0, isFollowed: false });
  });

  it("is refused for yourself, for people who are no learners, and for people who cannot be seen", async () => {
    const { site, signedIn, demo } = await startPracticeSite();
    const nadia = await signedIn({ username: "nadia" });
    await signedIn({ username: "boss", role: "employer" });
    await signedIn({ username: "hidden", isPublic: false });
    await signedIn({ username: "suspended", status: "suspended" });
    await demo();

    const itself = await follow(nadia, "nadia");
    expect([itself.status, itself.body.error.message]).toEqual([400, expect.stringContaining("cannot follow yourself")]);
    expect((await follow(nadia, "boss")).status).toBe(400);
    expect((await follow(nadia, "sofia-lund-sample")).status).toBe(400);
    const unknown = await follow(nadia, "nobody-at-all");
    for (const username of ["hidden", "suspended", "demo-learner"]) {
      const { status, body } = await follow(nadia, username);
      expect([username, status, body.error.message]).toEqual([username, 404, unknown.body.error.message]);
    }
    expect((await learnerOf(nadia, "nadia")).following).toBe(0);
    expect((await follow(site.openBrowser(), sample)).status).toBe(401);
    for (const employer of [await signedIn({ role: "employer" }), await demo("employer")]) {
      expect((await follow(employer, sample)).status).toBe(403);
    }
  });

  it("does not show a hidden person, neither as a follower nor on a list", async () => {
    const { site, signedIn } = await startPracticeSite();
    const [nadia, omar] = [await signedIn({ username: "nadia" }), await signedIn({ username: "omar" })];
    await follow(nadia, "omar");
    await follow(omar, "nadia");
    const { users } = site.database.repositories;
    await users.update({ reads: ["live"], writes: "live" }, nadia.user.id, { isPublic: false });

    expect(await learnerOf(omar, "omar")).toMatchObject({ followers: 0, following: 0 });
    // Nadia still sees everything.
    expect(await learnerOf(nadia, "nadia")).toMatchObject({ followers: 1, following: 1 });
    expect(await learnerOf(nadia, "omar")).toMatchObject({ followers: 1, isFollowed: true });
    await users.update({ reads: ["live"], writes: "live" }, nadia.user.id, { isPublic: true });
    expect(await learnerOf(omar, "nadia")).toMatchObject({ isFollowed: true });
  });

  it("has a limit for each minute", async () => {
    const { signedIn } = await startPracticeSite();
    const nadia = await signedIn();
    for (let count = 0; count < limits.savesPerUser.max; count++) await follow(nadia, sample);
    expect((await follow(nadia, sample)).status).toBe(429);
  });

  it("ends on both sides when an account is deleted", async () => {
    const { site, signedIn } = await startPracticeSite();
    const [nadia, omar] = [await signedIn({ username: "nadia" }), await signedIn({ username: "omar" })];
    await follow(nadia, "omar");
    await follow(omar, "nadia");
    await site.database.repositories.users.remove({ reads: ["live"], writes: "live" }, nadia.user.id);
    expect(await learnerOf(omar, "omar")).toMatchObject({ followers: 0, following: 0 });
  });
});

describe("a public profile", () => {
  it("shows what a learner has done, and nothing private", async () => {
    const { signedIn } = await startPracticeSite();
    const nadia = await signedIn({ username: "nadia", email: "nadia@private.example" });
    await submit(nadia, "two-sum", solution("wrong and secret"));
    await submit(nadia, "two-sum", solution("right and secret"));
    await submit(nadia, "two-sum", solution("right and secret too"));

    const omar = await signedIn();
    const { body } = await omar.get("/people/nadia");
    const { learner } = publicProfileSchema.strict().parse(body);
    expect(learner).toMatchObject({
      solved: 1,
      lastSolved: [{ slug: "two-sum", title: "Two Sum" }],
      badges: expect.arrayContaining([{ badge: "first_solve", earnedOn: "2027-01-10" }]),
      standing: { streak: { current: 1, longest: 1 } },
    });
    expect(learner!.standing.rank).toBeGreaterThan(0);
    for (const secret of ["private.example", "secret", nadia.user.id]) expect(JSON.stringify(body)).not.toContain(secret);
  });

  it("dates a streak badge with the day in Dhaka on which the streak was long enough", async () => {
    const { site, signedIn } = await startPracticeSite();
    const { user } = await signedIn({ username: "nadia" });
    // Shortly after midnight in Dhaka. In Europe and America it is still the day before.
    site.passTime(12 * 60 + 5);
    const browser = site.openBrowser();
    for (let day = 0; day < 7; day++) {
      await site.enterAs(browser, user);
      await submit(browser, "two-sum", solution(`right on day ${day}`));
      if (day < 6) site.passTime(24 * 60);
    }
    expect((await learnerOf(browser, "nadia")).badges).toEqual(
      expect.arrayContaining([{ badge: "first_solve", earnedOn: "2027-01-11" }, { badge: "streak_7", earnedOn: "2027-01-17" }]),
    );
  });

  it("has nothing about points for employers and admins", async () => {
    const { site } = await startPracticeSite();
    const browser = site.openBrowser();
    for (const username of ["karen-lindqvist-sample", "sofia-lund-sample"]) {
      expect((await profileOf(browser, username)).learner).toBeNull();
    }
  });

  it("does not tell a demo visitor or a stranger about followers and places of real people", async () => {
    const { site, signedIn, demo } = await startPracticeSite();
    const [visitor, otherVisitor, stranger] = [await demo(), await demo(), site.openBrowser()];
    const seen = () => Promise.all([visitor, stranger].map((browser) => profileOf(browser, sample)));
    const before = await seen();

    const nadia = await signedIn();
    for (const browser of [nadia, otherVisitor]) {
      await follow(browser, sample);
      for (const slug of ["two-sum", "three-sum", "sql-optimization", "word-search-tree"]) await submit(browser, slug);
    }
    expect(await seen()).toEqual(before);
    expect((await learnerOf(nadia, sample)).followers).toBe(before[1]!.learner!.followers + 1);

    await follow(visitor, sample);
    expect((await learnerOf(visitor, sample)).followers).toBe(before[0]!.learner!.followers + 1);
    expect(await profileOf(stranger, sample)).toEqual(before[1]);
  });
});
