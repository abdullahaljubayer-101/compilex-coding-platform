import { describe, expect, it } from "vitest";
import { startSite, type Browser } from "../helpers/start-site.ts";

const email = "nadia@example.com";
const password = "correct horse battery 9";
const form = { email, displayName: "Nadia Khan", role: "learner" };

async function askForCode(browser: Browser, input: object = form) {
  const { status, body } = await browser.post("/auth/sign-up", input);
  expect(status).toBe(200);
  return body.challengeId as string;
}

const confirm = (browser: Browser, input: object) => browser.post("/auth/sign-up/confirm", input);

describe("sign-up", () => {
  it("creates the account after the code and the password, and signs the person in", async () => {
    const site = await startSite();
    const browser = site.openBrowser();
    const challengeId = await askForCode(browser, { ...form, email: " Nadia@Example.com " });
    const code = await site.readCode(email);

    expect(await site.auth.findLogin(email)).toBeNull();
    expect((await confirm(browser, { challengeId, code })).body).toEqual({ next: "choose_password" });
    expect((await browser.get("/me")).body.state).toBe("signed_out");
    expect((await confirm(browser, { challengeId, code, password })).body).toEqual({ next: "done" });

    const { user } = (await browser.get("/me")).body;
    expect(user).toMatchObject({ email, displayName: "Nadia Khan", role: "learner", needsWelcome: false });
    expect(user.username).toMatch(/^nadia-khan-\d{4}$/);
    expect(await site.auth.checkPassword(email, password)).not.toBeNull();
  });

  it("offers only learner and employer, whatever a request asks for", async () => {
    const site = await startSite();
    for (const role of ["admin", "Admin", "", null]) {
      const { status, body } = await site.openBrowser().post("/auth/sign-up", { ...form, role });
      expect(status).toBe(400);
      expect(body.error.fields).toHaveProperty("role");
    }
  });

  it("names every wrong input, and a weak password only when there is one", async () => {
    const site = await startSite();
    const browser = site.openBrowser();
    const { body } = await browser.post("/auth/sign-up", { email: "nadia", displayName: "N", role: "learner" });
    expect(Object.keys(body.error.fields).toSorted()).toEqual(["displayName", "email"]);

    const challengeId = await askForCode(browser);
    const code = await site.readCode(email);
    for (const weak of ["short", "x".repeat(73), "é".repeat(40)]) {
      const answer = await confirm(browser, { challengeId, code, password: weak });
      expect(answer.body.error.fields).toHaveProperty("password");
    }
    expect((await confirm(browser, { challengeId, code, password })).status).toBe(200);
  });

  describe("with an address that already has a login from another app", () => {
    const logins = [{ email, password: "the old password 9", isConfirmed: true }];

    it("gives the same answer, says so only in the mailbox, and never changes the password", async () => {
      const site = await startSite({ logins });
      const [known, unknown] = [site.openBrowser(), site.openBrowser()];
      const knownAnswer = await known.post("/auth/sign-up", form);
      const unknownAnswer = await unknown.post("/auth/sign-up", { ...form, email: "someone-new@example.com" });
      expect(knownAnswer.status).toBe(unknownAnswer.status);
      expect(Object.keys(knownAnswer.body)).toEqual(Object.keys(unknownAnswer.body));

      const [mail] = await site.mailbox(email);
      expect(mail?.text).toContain("already have a login");

      const { challengeId } = knownAnswer.body;
      const code = await site.readCode(email);
      expect((await confirm(known, { challengeId, code, password: "a stranger's wish 9" })).body).toEqual({ next: "done" });
      expect((await known.get("/me")).body.user).toMatchObject({ displayName: "Nadia Khan", needsWelcome: false });
      expect(await site.auth.checkPassword(email, "the old password 9")).not.toBeNull();
      expect(await site.auth.checkPassword(email, "a stranger's wish 9")).toBeNull();
    });

    it("does not change an account that is already here", async () => {
      const site = await startSite({ logins });
      const first = site.openBrowser();
      await first.post("/auth/sign-in", { email, password: "the old password 9" });
      const { username } = (await first.get("/me")).body.user;

      const second = site.openBrowser();
      const challengeId = await askForCode(second, { ...form, displayName: "Other Name", role: "employer" });
      await confirm(second, { challengeId, code: await site.readCode(email) });
      expect((await second.get("/me")).body.user).toMatchObject({ username, role: "learner" });
    });
  });

  it("does not let a password work that a stranger prepared for this address", async () => {
    const site = await startSite({ logins: [{ email, password: "prepared by a stranger 9", isConfirmed: false }] });
    const browser = site.openBrowser();
    const challengeId = await askForCode(browser);
    const code = await site.readCode(email);
    expect((await confirm(browser, { challengeId, code })).body).toEqual({ next: "choose_password" });
    await confirm(browser, { challengeId, code, password });

    expect((await site.openBrowser().post("/auth/sign-in", { email, password: "prepared by a stranger 9" })).status).toBe(401);
    expect((await site.openBrowser().post("/auth/sign-in", { email, password })).status).toBe(200);
  });
});
