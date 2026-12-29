import { describe, expect, it } from "vitest";
import { describeSamplePeople } from "../../src/services/people/samples.ts";
import { startSite } from "../helpers/start-site.ts";

const visitId = "0b7c1f0e-7d52-4a57-9c2f-3f6f6a0d1c11";
const otherVisitId = "5d0a7c55-0b1e-4a55-8f5b-6a0c0a9d2e22";
const noLinks = { website: null, github: null, linkedin: null };
const profile = { displayName: "Nadia Khan", username: "nadia", bio: "Hello", links: noLinks, isPublic: true };

describe("the own profile", () => {
  it("is saved and shown to other people, without the email address", async () => {
    const site = await startSite();
    const [nadia, omar] = [site.openBrowser(), site.openBrowser()];
    await site.enterAs(nadia, await site.addUser({ email: "nadia@example.com" }));
    await site.enterAs(omar, await site.addUser());

    const links = { ...noLinks, github: "https://github.com/nadia" };
    expect((await nadia.patch("/me/profile", { ...profile, username: " Nadia ", links })).status).toBe(204);

    const { body } = await omar.get("/people/nadia");
    expect(body).toMatchObject({ username: "nadia", displayName: "Nadia Khan", bio: "Hello", links, isYou: false });
    expect(JSON.stringify(body)).not.toContain("nadia@example.com");
    expect((await nadia.get("/people/nadia")).body.isYou).toBe(true);
  });

  it("refuses names that are taken, reserved or look like a sample person, and links that are not https", async () => {
    const site = await startSite();
    await site.addUser({ username: "omar" });
    const browser = site.openBrowser();
    await site.enterAs(browser, await site.addUser());

    for (const username of ["omar", "admin", "maya-sample", "a", "with space", "-start", "two--hyphens", "x".repeat(31)]) {
      const { status, body } = await browser.patch("/me/profile", { ...profile, username });
      expect([username, status]).toEqual([username, 400]);
      expect(body.error.fields).toHaveProperty("username");
    }
    for (const website of ["javascript:alert(1)", "http://example.com", "example.com"]) {
      const { body } = await browser.patch("/me/profile", { ...profile, links: { ...noLinks, website } });
      expect(Object.keys(body.error.fields)).toEqual(["links.website"]);
    }
  });

  it("cannot change the role, the email or anything else that is not on the form", async () => {
    const site = await startSite();
    const browser = site.openBrowser();
    await site.enterAs(browser, await site.addUser({ email: "nadia@example.com" }));
    await browser.patch("/me/profile", { ...profile, role: "admin", email: "other@example.com", isSample: true });
    expect((await browser.get("/me")).body.user).toMatchObject({ role: "learner", email: "nadia@example.com" });
  });

  it("can be hidden from everyone else", async () => {
    const site = await startSite();
    const [nadia, omar] = [site.openBrowser(), site.openBrowser()];
    await site.enterAs(nadia, await site.addUser());
    await site.enterAs(omar, await site.addUser());
    await nadia.patch("/me/profile", { ...profile, isPublic: false });

    expect((await omar.get("/people/nadia")).status).toBe(404);
    expect((await nadia.get("/people/nadia")).status).toBe(200);
  });

  it("asks someone with a login from another app for a name and a role, once and never for admin", async () => {
    const site = await startSite();
    const browser = site.openBrowser();
    await site.enterAs(browser, await site.addUser({ welcomedAt: null }));

    expect((await browser.post("/me/welcome", { displayName: "Nadia", role: "admin" })).status).toBe(400);
    expect((await browser.post("/me/welcome", { displayName: "Nadia", role: "employer" })).status).toBe(204);
    expect((await browser.get("/me")).body.user).toMatchObject({ role: "employer", needsWelcome: false });
    expect((await browser.post("/me/welcome", { displayName: "Nadia", role: "learner" })).status).toBe(400);
  });

  it("does not take the role of an admin away", async () => {
    const site = await startSite();
    const browser = site.openBrowser();
    await site.enterAs(browser, await site.addUser({ welcomedAt: null, role: "admin" }));
    expect((await browser.post("/me/welcome", { displayName: "Nadia", role: "learner" })).status).toBe(204);
    expect((await browser.get("/me")).body.user).toMatchObject({ role: "admin", displayName: "Nadia", needsWelcome: false });
  });
});

describe("the sample people", () => {
  it("are 40 made-up people with clear marks and no address that could reach anyone", () => {
    const people = describeSamplePeople(new Date());
    expect(people).toHaveLength(40);
    expect(new Set(people.map(({ id }) => id)).size).toBe(40);
    for (const person of people) {
      expect(person.username).toMatch(/^[a-z-]{1,23}-sample$/);
      expect(person.email).toMatch(/@example\.com$/);
      expect(person).toMatchObject({ isSample: true, authSubject: null });
      expect(person.bio.length).toBeGreaterThan(10);
    }
  });

  it("can be saved again without doubles, and their dates move along", async () => {
    const site = await startSite();
    await site.services.sampleWorld.save();
    const joinedAt = async () => (await site.openBrowser().get("/people/mira-joshi-sample")).body.joinedAt as string;
    const before = await joinedAt();
    site.passTime(24 * 60);
    await site.services.sampleWorld.save();

    expect(new Date(await joinedAt()).getTime() - new Date(before).getTime()).toBe(24 * 60 * 60_000);
    const { total } = await site.database.repositories.users.list({ reads: ["sample"], writes: null }, { limit: 1, offset: 0 });
    expect(total).toBe(40);
  });
});

describe("who can see a real person", () => {
  async function start() {
    const site = await startSite();
    await site.services.sampleWorld.save();
    await site.addUser({ username: "real-one", displayName: "Real Person", email: "real-one@mail.example" });
    await site.addUser({ username: "real-two", displayName: "Real Person", email: "real-two@mail.example" });
    await site.addDemoUser(otherVisitId, { username: "other-visitor", displayName: "Other Visitor" });
    const enterDemoAs = async (role: "learner" | "employer" | "admin") => {
      const browser = site.openBrowser();
      await site.enterAs(browser, await site.addDemoUser(visitId, { role, username: `demo-${role}` }));
      return browser;
    };
    return { site, enterDemoAs };
  }

  it("is not a demo visitor in any role, and not a signed-out visitor", async () => {
    const { site, enterDemoAs } = await start();
    const strangers = [
      site.openBrowser(),
      await enterDemoAs("learner"),
      await enterDemoAs("employer"),
      await enterDemoAs("admin"),
    ];
    for (const browser of strangers) {
      for (const username of ["real-one", "real-two", "other-visitor"]) {
        const { status, body } = await browser.get(`/people/${username}`);
        const nobody = await browser.get("/people/nobody-at-all");
        expect([status, body.error.message]).toEqual([404, nobody.body.error.message]);
      }
      expect((await browser.get("/people/mira-joshi-sample")).status).toBe(200);
    }
  });

  it("is not the demo admin, not by any search and not in any number", async () => {
    const { site, enterDemoAs } = await start();
    const admin = await enterDemoAs("admin");
    const everyone = (await admin.get("/admin/users")).body;
    expect(everyone.total).toBe(41);

    for (const query of ["search=real", "search=mail.example", "search=Real%20Person", "search=other-visitor", "search=Other"]) {
      expect((await admin.get(`/admin/users?${query}`)).body).toMatchObject({ users: [], total: 0 });
    }
    const allPages = [];
    for (const page of [1, 2, 3]) allPages.push((await admin.get(`/admin/users?page=${page}`)).body);
    expect(JSON.stringify(allPages)).not.toMatch(/real|other-visitor/i);

    // Whatever happens among real people, no number that the demo shows may move.
    const numbers = async () =>
      Promise.all(["", "?role=learner", "?role=employer", "?role=admin"].map(async (q) => (await admin.get(`/admin/users${q}`)).body.total));
    const before = await numbers();
    for (const role of ["learner", "employer", "admin"] as const) await site.addUser({ role });
    expect(await numbers()).toEqual(before);
  });

  it("does not find out that a username is taken by a real person", async () => {
    const { enterDemoAs } = await start();
    const learner = await enterDemoAs("learner");
    expect((await learner.patch("/me/profile", { ...profile, username: "real-one" })).status).toBe(204);
    expect((await learner.get("/people/real-one")).body).toMatchObject({ isYou: true, displayName: "Nadia Khan" });
  });

  it("is a real admin, but only with two-step sign-in on", async () => {
    const { site } = await start();
    const admin = await site.addUser({ role: "admin" });
    const browser = site.openBrowser();
    await site.enterAs(browser, admin);
    expect((await browser.get("/me")).body.user.needsTwoStep).toBe(true);
    expect((await browser.get("/admin/users")).body.error.code).toBe("two_step_needed");

    const { twoFactor } = site.database.repositories;
    await twoFactor.start(admin.id, "secret");
    await twoFactor.enable(admin.id, { enabledAt: site.now(), step: 1, recoveryCodeHashes: ["x"] });
    const { body } = await browser.get("/admin/users?search=real");
    expect(body.total).toBe(2);
    expect((await browser.get("/admin/users")).body.total).toBe(43);
    expect((await browser.get("/admin/users?search=other-visitor")).body.total).toBe(0);
  });

  it("is not a learner or an employer who tries the admin route", async () => {
    const { site, enterDemoAs } = await start();
    for (const role of ["learner", "employer"] as const) {
      const browser = site.openBrowser();
      await site.enterAs(browser, await site.addUser({ role }));
      expect((await browser.get("/admin/users")).body.error.code).toBe("not_allowed");
      expect((await (await enterDemoAs(role)).get("/admin/users")).body.error.code).toBe("not_allowed");
    }
    expect((await site.openBrowser().get("/admin/users")).body.error.code).toBe("sign_in_needed");
  });
});
