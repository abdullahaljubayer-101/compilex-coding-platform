import { Secret, TOTP } from "otpauth";
import { describe, expect, it } from "vitest";
import { startSite, type Browser } from "../helpers/start-site.ts";

const email = "nadia@example.com";
const password = "correct horse battery 9";
const newPassword = "another long password 9";

async function start() {
  const site = await startSite({
    logins: [
      { email, password, isConfirmed: true },
      { email: "omar@example.com", password, isConfirmed: true },
    ],
  });
  const signIn = async (address = email, word = password) => {
    const browser = site.openBrowser();
    const { status } = await browser.post("/auth/sign-in", { email: address, password: word });
    return { browser, status };
  };
  const stateOf = async (browser: Browser) => (await browser.get("/me")).body.state as string;
  const { browser: owner } = await signIn();
  return { site, signIn, stateOf, owner };
}

describe("changing the password", () => {
  it("asks for the current one, ends the other sessions and tells the owner", async () => {
    const { site, signIn, stateOf, owner } = await start();
    const { browser: elsewhere } = await signIn();

    const wrong = await owner.post("/me/password", { currentPassword: "wrong", newPassword });
    expect(wrong.body.error.fields).toHaveProperty("currentPassword");
    expect((await signIn(email, password)).status).toBe(200);

    expect((await owner.post("/me/password", { currentPassword: password, newPassword })).status).toBe(204);
    expect(await stateOf(owner)).toBe("signed_in");
    expect(await stateOf(elsewhere)).toBe("signed_out");
    expect((await signIn(email, password)).status).toBe(401);
    expect((await signIn(email, newPassword)).status).toBe(200);
    expect((await site.mailbox(email)).at(-1)?.subject).toBe("Your CompileX password was changed");
  });

  it("refuses a weak password and the same one again", async () => {
    const { owner } = await start();
    for (const refused of ["short", password]) {
      const { body } = await owner.post("/me/password", { currentPassword: password, newPassword: refused });
      expect(body.error.fields).toHaveProperty("newPassword");
    }
  });

  it("cannot be used to guess the current password", async () => {
    const { owner } = await start();
    for (let count = 0; count < 10; count++) await owner.post("/me/password", { currentPassword: "wrong", newPassword });
    expect((await owner.post("/me/password", { currentPassword: password, newPassword })).status).toBe(429);
  });
});

describe("signing out other devices", () => {
  it("ends all sessions of this person except this one, and nobody else's", async () => {
    const { signIn, stateOf, owner } = await start();
    const others = [(await signIn()).browser, (await signIn()).browser];
    const { browser: omar } = await signIn("omar@example.com");

    const devices = (await owner.get("/me/sessions")).body.devices as { isThisOne: boolean }[];
    expect(devices).toHaveLength(3);
    expect(devices.filter(({ isThisOne }) => isThisOne)).toHaveLength(1);

    expect((await owner.post("/auth/sign-out-others")).body).toEqual({ count: 2 });
    for (const browser of others) expect(await stateOf(browser)).toBe("signed_out");
    expect(await stateOf(owner)).toBe("signed_in");
    expect(await stateOf(omar)).toBe("signed_in");
    expect((await owner.get("/me/sessions")).body.devices).toHaveLength(1);
  });
});

describe("deleting the account", () => {
  it("asks for the password and removes everything of this person, but keeps the shared login", async () => {
    const { site, signIn, stateOf, owner } = await start();
    const { browser: elsewhere } = await signIn();
    const { browser: omar } = await signIn("omar@example.com");
    const { username } = (await owner.get("/me")).body.user;
    const { users } = site.database.repositories;
    const { subject } = (await site.auth.checkPassword(email, password))!;
    const before = (await users.findBySubject(subject))!;
    // Later than the first account, so the new one can be told apart by its time too.
    site.passTime(1);

    expect((await owner.post("/me/delete", { password: "wrong" })).body.error.fields).toHaveProperty("password");
    expect((await owner.post("/me/delete", { password })).status).toBe(204);

    expect(await stateOf(owner)).toBe("signed_out");
    expect(await stateOf(elsewhere)).toBe("signed_out");
    expect(await stateOf(omar)).toBe("signed_in");
    const everyone = { reads: ["live"], writes: null };
    expect(await users.findByUsername(everyone, username)).toBeNull();
    expect(await users.find(everyone, before.id)).toBeNull();
    expect((await site.mailbox(email)).at(-1)?.subject).toBe("Your CompileX account was deleted");

    expect(await site.auth.checkPassword(email, password)).not.toBeNull();
    const { browser: again } = await signIn();
    expect((await again.get("/me")).body.user).toMatchObject({ needsWelcome: true, bio: "" });
    // It is a new account for the same login. The username is made with a random number and may be the same by chance.
    const after = (await users.findBySubject(subject))!;
    expect(after.id).not.toBe(before.id);
    expect(after.createdAt.getTime()).toBeGreaterThan(before.createdAt.getTime());
  });

  it("is not possible for the only admin, because then nobody could open the admin area", async () => {
    const { site, signIn, stateOf, owner } = await start();
    await signIn("omar@example.com");
    const { users } = site.database.repositories;
    const makeAdmin = async (address: string) => {
      const { subject } = (await site.auth.checkPassword(address, password))!;
      await users.update({ reads: ["live"], writes: "live" }, (await users.findBySubject(subject))!.id, { role: "admin" });
    };
    await makeAdmin(email);
    const { status, body } = await owner.post("/me/delete", { password });
    expect([status, body.error.message]).toEqual([400, "You are the only admin. Please make somebody else an admin first."]);
    expect(await stateOf(owner)).toBe("signed_in");

    await makeAdmin("omar@example.com");
    expect((await owner.post("/me/delete", { password })).status).toBe(204);
  });

  it("also asks for a code when two-step sign-in is on", async () => {
    const { site, stateOf, owner } = await start();
    const { secret } = (await owner.post("/me/two-factor/start", { password })).body;
    const appCode = () => new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: site.now().getTime() });
    await owner.post("/me/two-factor/confirm", { code: appCode() });
    site.passTime(1);

    expect((await owner.post("/me/delete", { password })).body.error.fields).toHaveProperty("code");
    expect((await owner.post("/me/delete", { password, code: "ABCDE-FGHJK" })).body.error.fields).toHaveProperty("code");
    expect(await stateOf(owner)).toBe("signed_in");
    expect((await owner.post("/me/delete", { password, code: appCode() })).status).toBe(204);
  });
});
