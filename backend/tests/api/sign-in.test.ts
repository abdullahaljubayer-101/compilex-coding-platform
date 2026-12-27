import { describe, expect, it } from "vitest";
import { startSite } from "../helpers/start-site.ts";

const email = "nadia@example.com";
const password = "correct horse battery 9";
const logins = [{ email, password, isConfirmed: true }];

describe("password sign-in", () => {
  it("creates the CompileX account when someone with a login from another app comes for the first time", async () => {
    const site = await startSite({ logins });
    const browser = site.openBrowser();
    const { status, body, headers } = await browser.post("/auth/sign-in", { email: "Nadia@example.com", password });

    expect([status, body]).toEqual([200, { next: "done" }]);
    expect(headers.getSetCookie()).toEqual([
      expect.stringMatching(/^__Host-compilex=[\w-]{43}; Path=\/; Expires=[^;]+; HttpOnly; Secure; SameSite=Lax$/),
    ]);
    expect((await browser.get("/me")).body.user).toMatchObject({ role: "learner", needsWelcome: true });

    const { username } = (await browser.get("/me")).body.user;
    const again = site.openBrowser();
    await again.post("/auth/sign-in", { email, password });
    expect((await again.get("/me")).body.user.username).toBe(username);
  });

  it("says the same for a wrong password, an unknown address and one that was never confirmed", async () => {
    const site = await startSite({ logins: [...logins, { email: "new@example.com", password, isConfirmed: false }] });
    const answers = [];
    for (const input of [
      { email, password: "wrong" },
      { email: "nobody@example.com", password },
      { email: "new@example.com", password },
    ]) {
      const { status, body } = await site.openBrowser().post("/auth/sign-in", input);
      answers.push({ status, code: body.error.code, message: body.error.message });
    }
    expect(answers[0]).toMatchObject({ status: 401, code: "wrong_credentials" });
    expect(new Set(answers.map((answer) => JSON.stringify(answer))).size).toBe(1);
  });

  it("stops after 10 tries for one address, whoever tries, and opens again later", async () => {
    const site = await startSite({ logins });
    for (let count = 0; count < 10; count++) {
      expect((await site.openBrowser().post("/auth/sign-in", { email, password: "wrong" })).status).toBe(401);
    }
    const refused = await site.openBrowser().post("/auth/sign-in", { email, password });
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get("Retry-After"))).toBeGreaterThan(0);

    site.passTime(15);
    expect((await site.openBrowser().post("/auth/sign-in", { email, password })).status).toBe(200);
  });

  it("gives a new session each time and ends the one that was in this browser", async () => {
    const site = await startSite({ logins });
    const browser = site.openBrowser();
    await browser.post("/auth/sign-in", { email, password });
    const old = site.openBrowser();
    old.setCookie("__Host-compilex", browser.cookies.get("__Host-compilex")!);

    await browser.post("/auth/sign-in", { email, password });
    expect((await old.get("/me")).body.state).toBe("signed_out");
    expect((await browser.get("/me")).body.state).toBe("signed_in");
  });

  it("does not let a suspended person in", async () => {
    const site = await startSite({ logins });
    const browser = site.openBrowser();
    await browser.post("/auth/sign-in", { email, password });
    const { users } = site.database.repositories;
    const user = await users.findBySubject((await site.auth.findLogin(email))!.subject);
    await users.update({ reads: ["live"], writes: "live" }, user!.id, { status: "suspended" });

    const refused = await site.openBrowser().post("/auth/sign-in", { email, password });
    expect(refused.status).toBe(403);
    expect(refused.body.error.message).toContain("suspended");
  });
});

describe("password reset", () => {
  it("sets the new password, ends every other session and tells the owner", async () => {
    const site = await startSite({ logins });
    const elsewhere = site.openBrowser();
    await elsewhere.post("/auth/sign-in", { email, password });

    const browser = site.openBrowser();
    const { challengeId } = (await browser.post("/auth/forgot", { email })).body;
    const code = await site.readCode(email);
    await browser.post("/auth/reset", { challengeId, code, password: "another long password 9" });

    expect((await browser.get("/me")).body.state).toBe("signed_in");
    expect((await elsewhere.get("/me")).body.state).toBe("signed_out");
    expect((await site.mailbox(email)).at(-1)?.subject).toBe("Your CompileX password was changed");
    expect((await site.openBrowser().post("/auth/sign-in", { email, password })).status).toBe(401);
  });
});

it("stops before the mail account reaches its own daily limit, says why, and goes on the next day", async () => {
  const site = await startSite();
  const ask = (number: number, path: string) =>
    site.openBrowser().post(path, {
      email: `person-${number}@example.com`,
      displayName: "Someone",
      role: "learner",
    });
  for (let number = 0; number < 300; number++) expect((await ask(number, "/auth/code")).status).toBe(200);

  const refused = await ask(300, "/auth/sign-up");
  expect(refused.status).toBe(429);
  expect(refused.body.error.message).toMatch(/free email service .* today\. Please try again in \d+ hours\./);
  expect(await site.mailbox("person-300@example.com")).toEqual([]);

  site.passTime(24 * 60);
  expect((await ask(300, "/auth/sign-up")).status).toBe(200);
});
