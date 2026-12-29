import { describe, expect, it } from "vitest";
import { realScope } from "../helpers/people.ts";
import { startSite } from "../helpers/start-site.ts";

const day = 24 * 60;

async function signedIn() {
  const site = await startSite();
  const user = await site.addUser({ displayName: "Nadia" });
  const browser = site.openBrowser();
  await site.enterAs(browser, user);
  const stateOf = async (candidate = browser) => (await candidate.get("/me")).body.state as string;
  return { site, user, browser, stateOf };
}

describe("sessions", () => {
  it("say who is signed in, without ids or the login", async () => {
    const { browser, user } = await signedIn();
    const { body } = await browser.get("/me");

    expect(body).toMatchObject({ state: "signed_in", user: { displayName: "Nadia", role: "learner", isDemo: false } });
    expect(JSON.stringify(body)).not.toContain(user.id);
    expect(JSON.stringify(body)).not.toContain(user.authSubject);
  });

  it("stay open while they are used, and end after 30 quiet days", async () => {
    const { site, stateOf } = await signedIn();
    site.passTime(29 * day);
    expect(await stateOf()).toBe("signed_in");
    site.passTime(29 * day);
    expect(await stateOf()).toBe("signed_in");
    site.passTime(30 * day);
    expect(await stateOf()).toBe("signed_out");
  });

  it("end on the server when the person signs out, so a copied cookie is worthless", async () => {
    const { site, browser, stateOf } = await signedIn();
    const thief = site.openBrowser();
    for (const [name, value] of browser.cookies) thief.setCookie(name, value);
    expect(await stateOf(thief)).toBe("signed_in");

    expect((await browser.post("/auth/sign-out")).status).toBe(204);
    expect(browser.cookies.size).toBe(0);
    expect(await stateOf(thief)).toBe("signed_out");
  });

  it("stay at 20 for each person, and one that waits for the second step never takes the place of a real one", async () => {
    const { site, user, stateOf } = await signedIn();
    for (let count = 0; count < 25; count++) {
      site.passTime(1);
      await site.enterAs(site.openBrowser(), user, "pending_second_step");
    }
    expect((await site.database.repositories.sessions.list(user.id, site.now())).filter(({ state }) => state === "pending_second_step")).toHaveLength(5);
    expect(await stateOf()).toBe("signed_in");

    const browsers = Array.from({ length: 20 }, () => site.openBrowser());
    for (const other of browsers) {
      site.passTime(1);
      await site.enterAs(other, user);
    }
    expect(await stateOf()).toBe("signed_out");
    expect(await stateOf(browsers[0])).toBe("signed_in");
  });

  it("stop at once for a suspended person", async () => {
    const { site, user, stateOf } = await signedIn();
    await site.database.repositories.users.update(realScope, user.id, { status: "suspended" });
    expect(await stateOf()).toBe("signed_out");
  });

  it("open nothing with an invented or empty token", async () => {
    const { site, stateOf } = await signedIn();
    const browser = site.openBrowser();
    for (const token of ["invented", "%00", "a".repeat(5000)]) {
      browser.setCookie("__Host-compilex", token);
      expect(await stateOf(browser)).toBe("signed_out");
    }
  });
});
