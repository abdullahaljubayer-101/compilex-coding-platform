import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { startSite, type Browser } from "../helpers/start-site.ts";

const roles = ["learner", "employer", "admin"] as const;
const userOf = async (browser: Browser) => (await browser.get("/me")).body.user;
const aProfile = {
  displayName: "Changed Name",
  username: "changed-name",
  bio: "Look at my advertisement",
  links: { website: null, github: null, linkedin: null },
  isPublic: true,
};

async function start() {
  const site = await startSite();
  await site.services.sampleWorld.save();
  const enter = async (role: (typeof roles)[number] = "learner", browser = site.openBrowser()) => {
    const { status, body } = await browser.post("/demo/enter", { role });
    return { browser, status, body };
  };
  return { site, enter };
}

describe("the demo", () => {
  it.each(roles)("opens in one click as %s, without an email or a password", async (role) => {
    const { site, enter } = await start();
    const { browser, status } = await enter(role);
    expect(status).toBe(204);
    expect(await userOf(browser)).toMatchObject({ role, isDemo: true, needsWelcome: false, needsTwoStep: false });
    expect(await site.auth.findLogin(`demo-${role}@example.com`)).toBeNull();
  });

  it("switches the role inside the same visit and keeps what was changed", async () => {
    const { enter } = await start();
    const { browser } = await enter("learner");
    await browser.patch("/me/profile", aProfile);

    await browser.post("/demo/switch", { role: "admin" });
    expect((await userOf(browser)).role).toBe("admin");
    const { body } = await browser.get("/admin/users?search=changed");
    expect(body).toMatchObject({ total: 1, users: [{ username: "changed-name", role: "learner" }] });

    await browser.post("/demo/switch", { role: "learner" });
    expect(await userOf(browser)).toMatchObject({ role: "learner", displayName: "Changed Name" });
  });

  it("gives every visitor a private copy, so nobody reads what another visitor wrote", async () => {
    const { site, enter } = await start();
    const { browser: writer } = await enter("learner");
    await writer.patch("/me/profile", aProfile);

    const readers = [(await enter("admin")).browser, site.openBrowser()];
    for (const reader of readers) expect((await reader.get("/people/changed-name")).status).toBe(404);
    const { body } = await readers[0]!.get("/admin/users");
    expect(body.total).toBe(51);
    expect(JSON.stringify(body)).not.toContain("changed-name");
  });

  it("comes back to the same visit in the same browser, for one day", async () => {
    const { site, enter } = await start();
    const { browser } = await enter("learner");
    await browser.patch("/me/profile", aProfile);
    expect((await browser.post("/demo/leave")).status).toBe(204);
    expect((await browser.get("/me")).body.state).toBe("signed_out");

    await enter("learner", browser);
    expect((await userOf(browser)).displayName).toBe("Changed Name");

    site.passTime(24 * 60);
    expect((await browser.get("/me")).body.state).toBe("signed_out");
    await enter("learner", browser);
    expect((await userOf(browser)).displayName).toBe("Demo Learner");
  });

  it("allows 30 new visits a day for one address, and coming back is not a new one", async () => {
    const { site } = await start();
    const visit = (browser: Browser) => browser.post("/demo/enter", { role: "learner" });
    const address = "203.0.113.7";
    const first = site.openBrowser(address);
    for (let count = 0; count < 5; count++) expect((await visit(first)).status).toBe(204);
    for (let count = 1; count < 30; count++) expect((await visit(site.openBrowser(address))).status).toBe(204);

    const late = site.openBrowser(address);
    const { status, body } = await visit(late);
    expect([status, body.error.code]).toEqual([503, "demo_full"]);
    expect((await late.get("/people/mira-joshi-sample")).status).toBe(200);
    expect((await visit(first)).status).toBe(204);
    expect((await visit(site.openBrowser("203.0.113.8"))).status).toBe(204);
  });

  it("has room for 300 visits, and makes room when old ones were left", async () => {
    const { site, enter } = await start();
    // Empty ones, because the database of the tests copies everything for each change.
    for (let count = 0; count < 295; count += 1) {
      const visit = { id: randomUUID(), visitorHash: `visitor ${count}`, createdAt: site.now(), lastSeenAt: site.now() };
      await site.database.repositories.demoVisits.create(visit);
    }
    for (let count = 295; count < 300; count += 1) expect((await enter()).status).toBe(204);
    expect((await enter()).body.error.code).toBe("demo_full");
    site.passTime(3 * 60);
    expect((await enter()).status).toBe(204);
  });

  it("refuses everything about the login, and says why", async () => {
    const { enter } = await start();
    const { browser } = await enter("employer");
    for (const [method, path] of [
      ["POST", "/me/password"],
      ["GET", "/me/two-factor"],
      ["POST", "/me/two-factor/start"],
      ["POST", "/me/two-factor/confirm"],
      ["POST", "/me/two-factor/disable"],
      ["POST", "/me/delete"],
    ] as const) {
      const { status, body } = await browser.send(method, path, method === "GET" ? undefined : {});
      expect([path, status, body.error.code]).toEqual([path, 403, "demo_limited"]);
      expect(body.error.message).toContain("Demo accounts have no password");
    }
  });

  it("shows the emails that it would send, and sends none", async () => {
    const { site, enter } = await start();
    const { browser } = await enter();
    const { body } = await browser.get("/demo/emails");
    expect(Object.keys(body).toSorted()).toEqual(["reset", "signIn", "signUp"]);
    expect(body.signUp.title).toBe("Welcome, Demo Learner");
    expect(await site.mailbox("demo-learner@example.com")).toEqual([]);
    expect((await site.openBrowser().get("/demo/emails")).status).toBe(401);
  });

  it("does not let a real account switch into a role of the demo", async () => {
    const { site } = await start();
    const browser = site.openBrowser();
    await site.enterAs(browser, await site.addUser());
    expect((await browser.post("/demo/switch", { role: "admin" })).status).toBe(403);
  });

  it("ends the real session when a signed-in person enters it", async () => {
    const { site, enter } = await start();
    const browser = site.openBrowser();
    await site.enterAs(browser, await site.addUser());
    const copy = site.openBrowser();
    copy.setCookie("__Host-compilex", browser.cookies.get("__Host-compilex")!);
    await enter("learner", browser);
    expect((await copy.get("/me")).body.state).toBe("signed_out");
  });
});
