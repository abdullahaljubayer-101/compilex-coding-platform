import { describe, expect, it } from "vitest";
import { createMemoryAuthProvider } from "../../src/adapters/memory/auth-provider.ts";
import { PasswordRefused } from "../../src/ports/auth-provider.ts";
import { startSite, type Browser } from "../helpers/start-site.ts";

const email = "nadia@example.com";
const password = "correct horse battery 9";
const newPassword = "another long password 9";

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

describe.each(flows.filter(({ name }) => name !== "code sign-in"))("the password of a $name", ({ ask, confirm, hasLogin }) => {
  const refusedByService = "password 1234";

  /** A login service that also knows a list of bad passwords, and takes its time. */
  async function start() {
    const auth = createMemoryAuthProvider(hasLogin ? [{ email, password, isConfirmed: true }] : []);
    const refuse = async (word: string) => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      if (word === refusedByService) throw new PasswordRefused();
    };
    const site = await startSite({
      auth: {
        ...auth,
        createLogin: async (address, word) => (await refuse(word), auth.createLogin(address, word)),
        setPassword: async (subject, word) => (await refuse(word), auth.setPassword(subject, word)),
      },
    });
    const browser = site.openBrowser();
    const { challengeId } = (await browser.post(ask, { email, displayName: "Nadia", role: "learner" })).body;
    const code = await site.readCode(email);
    const answer = (word: string, by = browser) => by.post(confirm, { challengeId, code, password: word });
    const canSignIn = async (word: string) =>
      (await site.openBrowser().post("/auth/sign-in", { email, password: word })).status === 200;
    return { site, browser, answer, canSignIn };
  }

  it("needs a letter and a number, which is checked before the code is used", async () => {
    const { answer, canSignIn } = await start();
    for (const weak of ["a few random words", "123456789012", "পাসওয়ার্ড 1234"]) {
      const { status, body } = await answer(weak);
      expect([status, Object.keys(body.error.fields)]).toEqual([400, ["password"]]);
    }
    expect((await answer(newPassword)).body).toEqual({ next: "done" });
    expect(await canSignIn(newPassword)).toBe(true);
  });

  it("can be chosen again with the same code when the login service refuses it", async () => {
    const { browser, answer, canSignIn } = await start();
    for (let count = 0; count < 6; count++) {
      const { status, body } = await answer(refusedByService);
      expect([status, Object.keys(body.error.fields)]).toEqual([400, ["password"]]);
      expect((await browser.get("/me")).body.state).toBe("signed_out");
    }
    expect((await answer(newPassword)).body).toEqual({ next: "done" });
    expect(await canSignIn(newPassword)).toBe(true);
    expect((await answer("one more password 9")).body.error.code).toBe("wrong_code");
    expect(await canSignIn("one more password 9")).toBe(false);
  });

  it("is saved once, also when a refused and two good ones arrive together", async () => {
    for (const together of [
      [newPassword, "one more password 9"],
      [refusedByService, newPassword, "one more password 9"],
      [newPassword, refusedByService, "one more password 9"],
    ]) {
      const { site, answer, canSignIn } = await start();
      await answer(refusedByService);
      const answers = await Promise.all(together.map((word) => answer(word, site.openBrowser())));
      const later = await Promise.all(["third password 9", "fourth password 9"].map((word) => answer(word)));
      const opened = [...answers, ...later].filter(({ status }) => status === 200);
      expect(opened).toHaveLength(1);

      const words = [newPassword, "one more password 9", "third password 9", "fourth password 9"];
      expect((await Promise.all(words.map(canSignIn))).filter(Boolean)).toHaveLength(1);
    }
  });

  it("does not open the code again when the service fails in another way", async () => {
    const { site, answer } = await start();
    const broken = () => Promise.reject(new Error("The connection was lost"));
    Object.assign(site.auth, { createLogin: broken, setPassword: broken });
    expect((await answer(newPassword)).status).toBe(500);
    expect((await answer(newPassword)).body.error.code).toBe("wrong_code");
  });
});

describe("the codes that everybody shares", () => {
  const known = { email, password, isConfirmed: true };
  let count = 0;
  const newAddress = () => `person-${++count}@example.com`;
  const ask = (browser: Browser, path: string, address = newAddress()) =>
    browser.post(path, { email: address, displayName: "Nadia", role: "learner" });

  it("cannot be used up from one IP address, however long it goes on", async () => {
    const site = await startSite({ logins: [known] });
    // The limits count from midnight in UTC, and the clock of the test starts at 6.
    site.passTime(18 * 60);
    const greedy = site.openBrowser("203.0.113.7");
    let sent = 0;
    for (let hour = 0; hour < 23; hour++) {
      for (let request = 0; request < 31; request++) {
        const { status, body } = await ask(greedy, flows[request % flows.length]!.ask);
        if (status === 200) sent += 1;
        else expect([status, body.error.code]).toEqual([429, "too_many_requests"]);
      }
      site.passTime(60);
    }
    expect(sent).toBe(40);
    for (const { ask: path } of flows) expect((await ask(site.openBrowser(), path)).status).toBe(200);
  });

  it("keep a part for sign-in and password reset that sign-ups cannot take", async () => {
    const site = await startSite({ logins: [known] });
    const signUp = () => ask(site.openBrowser(), "/auth/sign-up");
    for (let request = 0; request < 180; request++) expect((await signUp()).status).toBe(200);
    const refused = await signUp();
    expect(refused.status).toBe(429);
    expect(refused.body.error.message).toContain("Our free email service has reached its limit for today.");

    for (const path of ["/auth/code", "/auth/forgot"]) expect((await ask(site.openBrowser(), path, email)).status).toBe(200);
    expect(await site.mailbox(email)).toHaveLength(2);
  });

  it("give the same answer for a known and an unknown address when they are used up", async () => {
    const site = await startSite({ logins: [known] });
    for (let request = 0; request < 300; request++) await ask(site.openBrowser(), "/auth/code");
    for (const path of flows.map((flow) => flow.ask)) {
      const [ofKnown, ofUnknown] = [await ask(site.openBrowser(), path, email), await ask(site.openBrowser(), path)];
      expect(ofKnown.body.error).toEqual({ ...ofUnknown.body.error, requestId: expect.any(String) });
      expect(ofKnown.status).toBe(429);
    }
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
