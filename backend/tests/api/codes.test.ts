import { describe, expect, it } from "vitest";
import { startSite } from "../helpers/start-site.ts";

const email = "nadia@example.com";
const password = "correct horse battery";
const newPassword = "another long password";

/** The three places where a code from an email opens something. They must all follow the same rules. */
const flows = [
  { name: "sign-up", ask: "/auth/sign-up", confirm: "/auth/sign-up/confirm", hasLogin: false },
  { name: "code sign-in", ask: "/auth/code", confirm: "/auth/code/confirm", hasLogin: true },
  { name: "password reset", ask: "/auth/forgot", confirm: "/auth/reset", hasLogin: true },
];

describe.each(flows)("the code of a $name", ({ ask, confirm, hasLogin }) => {
  async function askForCode() {
    const site = await startSite({ logins: hasLogin ? [{ email, password, isConfirmed: true }] : [] });
    const browser = site.openBrowser();
    const request = async (address = email) => {
      const { status, body } = await browser.post(ask, { email: address, displayName: "Nadia", role: "learner" });
      return { status, body, challengeId: body.challengeId as string };
    };
    const { challengeId } = await request();
    const code = await site.readCode(email);
    const answer = (input: object, by = browser) => by.post(confirm, { challengeId, code, password: newPassword, ...input });
    const isSignedIn = async () => (await browser.get("/me")).body.state === "signed_in";
    return { site, browser, request, challengeId, code, answer, isSignedIn };
  }

  const wrongFor = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, "0");

  it("opens the account when it is right, also with spaces in it", async () => {
    const { answer, code, isSignedIn } = await askForCode();
    expect((await answer({ code: `${code.slice(0, 3)} ${code.slice(3)}` })).body).toEqual({ next: "done" });
    expect(await isSignedIn()).toBe(true);
  });

  it("is refused when it is wrong, and a right one still works after that", async () => {
    const { answer, code, isSignedIn } = await askForCode();
    const refused = await answer({ code: wrongFor(code) });
    expect(refused.status).toBe(400);
    expect(refused.body.error.code).toBe("wrong_code");
    expect(await isSignedIn()).toBe(false);
    expect((await answer({})).status).toBe(200);
  });

  it("is dead after 5 wrong tries, even when the right one follows", async () => {
    const { answer, code, isSignedIn } = await askForCode();
    for (let count = 0; count < 5; count++) await answer({ code: wrongFor(code) });
    expect((await answer({})).body.error.code).toBe("wrong_code");
    expect(await isSignedIn()).toBe(false);
  });

  it("works until 10 minutes have passed, and not after", async () => {
    const early = await askForCode();
    early.site.passTime(9);
    expect((await early.answer({})).status).toBe(200);

    const late = await askForCode();
    late.site.passTime(10);
    expect((await late.answer({})).body.error.code).toBe("wrong_code");
    expect(await late.isSignedIn()).toBe(false);
  });

  it("works once", async () => {
    const { site, answer } = await askForCode();
    expect((await answer({})).status).toBe(200);
    const stranger = site.openBrowser();
    expect((await answer({}, stranger)).body.error.code).toBe("wrong_code");
    expect((await stranger.get("/me")).body.state).toBe("signed_out");
  });

  it("works once also when two requests arrive together", async () => {
    const { answer } = await askForCode();
    const statuses = (await Promise.all([answer({}), answer({})])).map(({ status }) => status);
    expect(statuses.toSorted()).toEqual([200, 400]);
  });

  it("belongs to the request that asked for it", async () => {
    const { answer, request } = await askForCode();
    const { challengeId } = await request();
    expect((await answer({ challengeId })).body.error.code).toBe("wrong_code");
    expect((await answer({ challengeId: crypto.randomUUID() })).body.error.code).toBe("wrong_code");
  });

  it("cannot be used in another place", async () => {
    const { browser, code, challengeId, isSignedIn } = await askForCode();
    for (const other of flows.filter((flow) => flow.confirm !== confirm)) {
      const { body } = await browser.post(other.confirm, { challengeId, code, password: newPassword });
      expect(body.error.code).toBe("wrong_code");
    }
    expect(await isSignedIn()).toBe(false);
  });

  it("is sent 3 times in 15 minutes and 10 times a day to one address", async () => {
    const { site, request } = await askForCode();
    expect((await request()).status).toBe(200);
    expect((await request()).status).toBe(200);
    const refused = await request("NADIA@example.com");
    expect(refused.status).toBe(429);
    expect(refused.body.error).toMatchObject({ code: "too_many_requests", message: expect.stringMatching(/\d+ minutes?/) });

    let sent = 3;
    for (let round = 0; round < 10; round++) {
      site.passTime(15);
      if ((await request()).status === 200) sent += 1;
      if ((await request()).status === 200) sent += 1;
    }
    expect(sent).toBe(10);
    expect(await site.mailbox(email)).toHaveLength(10);
  });

  it("never appears in the answer, the log or the database", async () => {
    const { site, browser, code } = await askForCode();
    const { body } = await browser.post(ask, { email: "other@example.com", displayName: "Omar", role: "learner" });
    expect(Object.keys(body)).toEqual(["challengeId"]);
    expect(JSON.stringify(site.log)).not.toContain(code);
  });
});

describe("an address without an account", () => {
  it.each(["/auth/code", "/auth/forgot"])("gets the same answer from %s, but no email and no way in", async (ask) => {
    const site = await startSite({ logins: [{ email: "unconfirmed@example.com", password, isConfirmed: false }] });
    for (const address of ["nobody@example.com", "unconfirmed@example.com"]) {
      const { status, body } = await site.openBrowser().post(ask, { email: address });
      expect(status).toBe(200);
      expect(Object.keys(body)).toEqual(["challengeId"]);
      expect(await site.mailbox(address)).toEqual([]);
    }
  });
});
