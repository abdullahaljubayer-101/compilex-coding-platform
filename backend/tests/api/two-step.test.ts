import { Secret, TOTP } from "otpauth";
import { describe, expect, it } from "vitest";
import { cronJob } from "../../src/http/route.ts";
import { isAllowed } from "../../src/policies/permissions.ts";
import { startSite, type Browser, type Site } from "../helpers/start-site.ts";

const email = "nadia@example.com";
const password = "correct horse battery 9";

/** What the authenticator app of the person shows. */
const appCode = (site: Site, secret: string) =>
  new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: site.now().getTime() });

async function start() {
  const site = await startSite({ logins: [{ email, password, isConfirmed: true }] });
  const signIn = async () => {
    const browser = site.openBrowser();
    const { body } = await browser.post("/auth/sign-in", { email, password });
    return { browser, next: body.next as string };
  };
  const stateOf = async (browser: Browser) => (await browser.get("/me")).body.state as string;
  return { site, signIn, stateOf };
}

async function withTwoStep() {
  const { site, signIn, stateOf } = await start();
  const { browser: owner } = await signIn();
  const { secret } = (await owner.post("/me/two-factor/start", { password })).body;
  const { recoveryCodes } = (await owner.post("/me/two-factor/confirm", { code: appCode(site, secret) })).body;
  site.passTime(1);
  return { site, signIn, stateOf, owner, secret: secret as string, recoveryCodes: recoveryCodes as string[] };
}

describe("two-step sign-in", () => {
  it("is on only after the app has proved that it works", async () => {
    const { site, signIn } = await start();
    const { browser } = await signIn();
    const { secret, uri } = (await browser.post("/me/two-factor/start", { password })).body;
    expect(uri).toContain(secret);
    expect((await signIn()).next).toBe("done");

    const wrong = await browser.post("/me/two-factor/confirm", { code: "000000" });
    expect(wrong.body.error.fields).toHaveProperty("code");
    expect((await browser.get("/me/two-factor")).body).toEqual({ isOn: false, recoveryCodesLeft: 0 });

    const { recoveryCodes } = (await browser.post("/me/two-factor/confirm", { code: appCode(site, secret) })).body;
    expect(recoveryCodes).toHaveLength(8);
    expect((await browser.get("/me/two-factor")).body).toEqual({ isOn: true, recoveryCodesLeft: 8 });
    expect((await browser.get("/me")).body.user.hasTwoStep).toBe(true);
    expect((await site.mailbox(email)).at(-1)?.subject).toBe("Two-step sign-in is on");
  });

  it("starts only with the password, so an open browser is not enough to lock the owner out", async () => {
    const { site, signIn, stateOf } = await start();
    const { browser: elsewhere } = await signIn();
    const { browser: leftOpen } = await signIn();
    for (const input of [{}, { password: "" }, { password: "a guess" }]) {
      const { status, body } = await leftOpen.post("/me/two-factor/start", input);
      expect(status).toBe(400);
      expect(body.error.fields).toHaveProperty("password");
      expect(body).not.toHaveProperty("secret");
    }
    expect((await leftOpen.post("/me/two-factor/confirm", { code: "123456" })).status).toBe(400);
    expect((await leftOpen.get("/me/two-factor")).body.isOn).toBe(false);
    expect(await stateOf(elsewhere)).toBe("signed_in");

    for (let count = 0; count < 10; count++) await leftOpen.post("/me/two-factor/start", { password: "a guess" });
    expect((await leftOpen.post("/me/two-factor/start", { password })).status).toBe(429);
    site.passTime(15);
    expect((await leftOpen.post("/me/two-factor/start", { password })).status).toBe(200);
  });

  it("ends the sessions that never passed the second step", async () => {
    const { site, signIn, stateOf } = await start();
    const { browser: elsewhere } = await signIn();
    const { browser } = await signIn();
    const { secret } = (await browser.post("/me/two-factor/start", { password })).body;
    await browser.post("/me/two-factor/confirm", { code: appCode(site, secret) });

    expect(await stateOf(elsewhere)).toBe("signed_out");
    expect(await stateOf(browser)).toBe("signed_in");
  });

  it("opens nothing before the second step, on no route that needs an account", async () => {
    const { site, signIn, stateOf, secret } = await withTwoStep();
    const { browser, next } = await signIn();
    expect(next).toBe("second_step");
    expect(await stateOf(browser)).toBe("second_step");
    expect((await browser.get("/me")).body.user).toBeNull();

    const closed = site.routes.filter(({ allow }) => allow !== cronJob && !isAllowed("half_signed_in", allow));
    expect(closed.length).toBeGreaterThan(8);
    for (const { method, path } of closed) {
      const { status, body } = await browser.send(method.toUpperCase(), path, method === "get" ? undefined : {});
      expect([path, status, body.error.code]).toEqual([path, 401, "second_step_needed"]);
    }

    expect((await browser.post("/auth/second-step", { code: appCode(site, secret) })).body).toEqual({ next: "done" });
    expect(await stateOf(browser)).toBe("signed_in");
  });

  it("is asked for after an emailed code and after a password reset too", async () => {
    const { site, stateOf } = await withTwoStep();
    for (const [ask, confirm] of [
      ["/auth/code", "/auth/code/confirm"],
      ["/auth/forgot", "/auth/reset"],
    ] as const) {
      const browser = site.openBrowser();
      const { challengeId } = (await browser.post(ask, { email })).body;
      const input = { challengeId, code: await site.readCode(email), password: "another long password 9" };
      expect((await browser.post(confirm, input)).body).toEqual({ next: "second_step" });
      expect(await stateOf(browser)).toBe("second_step");
    }
  });

  it("refuses a wrong code, a used code and an old code", async () => {
    const { site, signIn, stateOf, secret } = await withTwoStep();
    const code = appCode(site, secret);
    const first = await signIn();
    expect((await first.browser.post("/auth/second-step", { code: code === "000000" ? "000001" : "000000" })).status).toBe(400);
    expect((await first.browser.post("/auth/second-step", { code })).status).toBe(200);

    const second = await signIn();
    expect((await second.browser.post("/auth/second-step", { code })).body.error.fields.code).toContain("already used");
    site.passTime(5);
    expect((await second.browser.post("/auth/second-step", { code })).status).toBe(400);
    expect(await stateOf(second.browser)).toBe("second_step");
  });

  it("stops after 10 tries, also when each one comes with a new sign-in", async () => {
    const { site, signIn, secret } = await withTwoStep();
    const { browser } = await signIn();
    const right = appCode(site, secret);
    for (let count = 0; count < 9; count++) {
      await browser.post("/auth/second-step", { code: String((Number(right) + 5 + count) % 1_000_000).padStart(6, "0") });
    }
    const other = await signIn();
    await other.browser.post("/auth/second-step", { code: "ABCDE-FGHJK" });
    expect((await other.browser.post("/auth/second-step", { code: right })).status).toBe(429);
  });

  it("ends a half-open session after 10 minutes", async () => {
    const { site, signIn, stateOf } = await withTwoStep();
    const { browser } = await signIn();
    site.passTime(10);
    expect(await stateOf(browser)).toBe("signed_out");
  });

  it("accepts each recovery code once, written in any way", async () => {
    const { signIn, owner, recoveryCodes } = await withTwoStep();
    const [code = ""] = recoveryCodes;
    const first = await signIn();
    expect((await first.browser.post("/auth/second-step", { code: ` ${code.toLowerCase().replace("-", " ")} ` })).status).toBe(200);
    expect((await owner.get("/me/two-factor")).body.recoveryCodesLeft).toBe(7);

    const second = await signIn();
    expect((await second.browser.post("/auth/second-step", { code })).status).toBe(400);
  });

  it("can be turned off only with the password and a code", async () => {
    const { site, signIn, owner, secret, recoveryCodes } = await withTwoStep();
    const code = appCode(site, secret);
    expect((await owner.post("/me/two-factor/disable", { password: "wrong", code })).body.error.fields).toHaveProperty("password");
    expect((await owner.post("/me/two-factor/disable", { password, code: "ABCDE-FGHJK" })).body.error.fields).toHaveProperty("code");
    expect((await signIn()).next).toBe("second_step");

    expect((await owner.post("/me/two-factor/disable", { password, code })).status).toBe(204);
    expect((await signIn()).next).toBe("done");
    expect((await owner.post("/me/two-factor/disable", { password, code: recoveryCodes[0] })).status).toBe(400);
  });

  it("does not show or replace the secret while it is on", async () => {
    const { owner, secret } = await withTwoStep();
    const again = await owner.post("/me/two-factor/start", { password });
    expect(again.status).toBe(400);
    expect(JSON.stringify(again.body)).not.toContain(secret);
  });
});
