import { type Page } from "@playwright/test";
import { TOTP, Secret } from "otpauth";
import { account, enterDemo, password, signOut, signUp } from "../account.ts";
import { newAddress, readMailbox } from "../mailbox.ts";
import { maskColor, takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const section = (page: Page, name: string) => page.getByRole("region", { name });

/** What the authenticator app on the phone shows. Each code works only once, so `later` gives the next one. */
const codeOf = (secret: string, later = 0) =>
  new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: Date.now() + later * 30_000 });

async function signIn(page: Page, email: string, secret = password) {
  await page.goto("/sign-in?next=/settings");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("the settings ask for a sign-in and come back", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL("/sign-in?next=%2Fsettings");
  await signUp(page, newAddress("nadia"), "/sign-up?next=/settings");
  await expect(page).toHaveURL("/settings");
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
});

test("a person edits the profile, sees it and can hide it", async ({ page, browser }, { project }) => {
  const username = `nadia-${crypto.randomUUID().slice(0, 8)}`;
  await signUp(page, newAddress("nadia"), "/sign-up?next=/settings");
  const profile = section(page, "Profile");
  await profile.getByLabel("Username").fill("no spaces please");
  await profile.getByLabel("Website").fill("javascript:alert(1)");
  await profile.getByRole("button", { name: "Save the profile" }).click();
  await expect(profile.getByText("Use letters, numbers and single hyphens")).toBeVisible();
  await expect(profile.getByText("Use a full address that starts with https://")).toBeVisible();
  await expect(profile.getByLabel("Username")).toBeFocused();

  await profile.getByLabel("Username").fill(username);
  await profile.getByLabel("About you").fill("I like graphs.\nAnd tea.");
  await profile.getByLabel("Website").fill("https://example.com/nadia");
  await profile.getByRole("button", { name: "Save the profile" }).click();
  await expect(profile.getByText("Your profile is saved.")).toBeVisible();
  await takeScreenshot(page, `screenshots/settings-${project.name}.png`);

  await profile.getByRole("link", { name: "See your profile page" }).click();
  await expect(page).toHaveURL(`/people/${username}`);
  await expect(page.getByRole("heading", { name: "Nadia Khan" })).toBeVisible();
  await expect(page.getByText("And tea.")).toBeVisible();
  await expect(page.getByRole("link", { name: "example.com/nadia" })).toHaveAttribute("href", "https://example.com/nadia");
  await takeScreenshot(page, `screenshots/profile-${project.name}.png`);

  const visitor = await browser.newPage();
  await visitor.goto(page.url());
  await expect(visitor.getByRole("heading", { name: "Nobody to see here" })).toBeVisible();
  await visitor.close();
});

test("a new password signs out the other devices", async ({ page, browser }, { project }) => {
  const email = newAddress("nadia");
  await signUp(page, email, "/sign-up?next=/settings");
  const other = await browser.newPage();
  await signIn(other, email);
  await expect(section(other, "Devices").getByRole("listitem")).toHaveCount(2);
  await takeScreenshot(other, `screenshots/settings-devices-${project.name}.png`);
  await section(other, "Devices").getByRole("button", { name: "Sign out all other devices" }).click();
  await expect(section(other, "Devices").getByText("All other devices are signed out.")).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL("/sign-in?next=%2Fsettings");

  await signIn(page, email);
  const form = section(other, "Password");
  await form.getByLabel("Current password", { exact: true }).fill("not my password");
  await form.getByLabel("New password", { exact: true }).fill("a much better password 9");
  await form.getByRole("button", { name: "Change the password" }).click();
  await expect(form.getByLabel("Current password", { exact: true })).toBeFocused();
  await form.getByLabel("Current password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Change the password" }).click();
  await expect(form.getByText("Your new password is saved.")).toBeVisible();
  await expect(form.getByLabel("New password", { exact: true })).toHaveValue("");
  await other.close();

  await page.reload();
  await expect(page).toHaveURL("/sign-in?next=%2Fsettings");
  await signIn(page, email);
  await expect(page.getByRole("alert")).toContainText("The email or the password is wrong.");
  await signIn(page, email, "a much better password 9");
  await expect(page).toHaveURL("/settings");
});

test("two-step sign-in: turn on, sign in with the app and a recovery code, delete the account", async ({ page }, { project }) => {
  const email = newAddress("nadia");
  await signUp(page, email, "/sign-up?next=/settings");
  const twoStep = section(page, "Two-step sign-in");
  await twoStep.getByLabel("Password", { exact: true }).fill("not my password");
  await twoStep.getByRole("button", { name: "Go on" }).click();
  await expect(twoStep.getByText("This is not your password.")).toBeVisible();
  await expect(twoStep.getByRole("img", { name: "QR code for your authenticator app" })).toBeHidden();
  await twoStep.screenshot({ path: `screenshots/two-step-password-${project.name}.png` });
  await twoStep.getByLabel("Password", { exact: true }).fill(password);
  await twoStep.getByRole("button", { name: "Go on" }).click();
  const secret = (await twoStep.getByText(/^([A-Z2-7]{4} ?){8}$/).textContent())!.replaceAll(" ", "");
  await expect(twoStep.getByRole("img", { name: "QR code for your authenticator app" })).toBeVisible();
  await twoStep.getByLabel("6-digit code").fill(codeOf(secret, 10));
  await twoStep.getByRole("button", { name: "Turn it on" }).click();
  await expect(twoStep.getByLabel("6-digit code")).toHaveAttribute("aria-invalid", "true");
  await twoStep.getByLabel("6-digit code").fill(codeOf(secret));
  await twoStep.scrollIntoViewIfNeeded();
  await twoStep.screenshot({
    path: `screenshots/two-step-setup-${project.name}.png`,
    mask: [twoStep.getByRole("img"), twoStep.getByText(/^([A-Z2-7]{4} ?){8}$/), twoStep.getByLabel("6-digit code")],
    maskColor,
  });
  await twoStep.getByRole("button", { name: "Turn it on" }).click();

  const codes = twoStep.getByRole("list", { name: "Recovery codes" }).getByRole("listitem");
  await expect(codes).toHaveCount(8);
  const [firstCode] = await codes.allTextContents();
  await twoStep.screenshot({ path: `screenshots/recovery-codes-${project.name}.png`, mask: [codes], maskColor });
  await twoStep.getByRole("button", { name: "I saved them" }).click();
  await expect(twoStep.getByText("8 recovery codes are left.")).toBeVisible();
  await signOut(page);

  await signIn(page, email);
  await expect(page).toHaveURL("/second-step?next=%2Fsettings");
  await expect(page.getByRole("heading", { name: "Second step" })).toBeVisible();
  await takeScreenshot(page, `screenshots/second-step-${project.name}.png`);
  // The password alone opens nothing.
  await page.goto("/settings");
  await expect(page).toHaveURL("/second-step?next=%2Fsettings");
  await page.getByLabel("Code").fill("000000");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByLabel("Code")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Code").fill(codeOf(secret, 1));
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page).toHaveURL("/settings");
  await signOut(page);

  await signIn(page, email);
  await page.getByLabel("Code").fill(firstCode!.toLowerCase());
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(twoStep.getByText("7 recovery codes are left.")).toBeVisible();

  const remove = section(page, "Delete account");
  await remove.getByRole("button", { name: "Delete my account" }).click();
  await remove.getByLabel(/^Your password/).fill(password);
  await remove.getByLabel("Code from the app").fill(firstCode!);
  await remove.getByRole("button", { name: "Delete everything now" }).click();
  await expect(remove.getByLabel("Code from the app")).toHaveAttribute("aria-invalid", "true");
  await remove.screenshot({
    path: `screenshots/delete-account-${project.name}.png`,
    mask: [remove.getByLabel("Code from the app")],
    maskColor,
  });
});

test("a deleted account is gone, and the same address starts empty", async ({ page }, { project }) => {
  const email = newAddress("nadia");
  await signUp(page, email, "/sign-up?next=/settings");
  await section(page, "Profile").getByLabel("About you").fill("Remember me");
  await section(page, "Profile").getByRole("button", { name: "Save the profile" }).click();
  await expect(page.getByText("Your profile is saved.")).toBeVisible();

  const remove = section(page, "Delete account");
  await remove.getByRole("button", { name: "Delete my account" }).click();
  await remove.getByLabel(/^Your password/).fill(password);
  await remove.getByRole("button", { name: "Delete everything now" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("Your account is deleted", { exact: true })).toBeVisible();
  await expect(account(page)).toBeHidden();
  await expect.poll(() => readMailbox(email).length).toBe(2);

  // The login stays for other apps of the team, so the person is welcomed like someone who is here for the first time.
  await signIn(page, email);
  await expect(page).toHaveURL("/welcome?next=%2Fsettings");
  await expect(page.getByLabel("Name")).toBeVisible();
  await takeScreenshot(page, `screenshots/welcome-${project.name}.png`);
  await page.getByLabel("Name").fill("Nadia Khan");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL("/settings");
  await expect(section(page, "Profile").getByLabel("About you")).toHaveValue("");
});

test("the demo shows the settings and says what it cannot save", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await page.goto("/settings");
  await expect(page.getByText("Demo accounts have no password, so this cannot be saved here.")).toHaveCount(2);
  await expect(section(page, "Delete account")).toContainText("Your demo data is removed tonight.");
  await takeScreenshot(page, `screenshots/demo-settings-${project.name}.png`);

  const profile = section(page, "Profile");
  await profile.getByLabel("About you").fill("Just visiting");
  await profile.getByRole("button", { name: "Save the profile" }).click();
  await expect(profile.getByText("Your profile is saved.")).toBeVisible();
  await profile.getByRole("link", { name: "See your profile page" }).click();
  await expect(page.getByText("Just visiting")).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("complementary", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await expect(page).toHaveURL("/");
});

test("leaving the demo from a page that needs an account ends on the home page, also on a slow computer", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.goto("/settings");
  const leave = page.getByRole("complementary", { name: "Demo" }).getByRole("button", { name: "Leave the demo" });
  await expect(leave).toBeVisible();
  const browser = await page.context().newCDPSession(page);
  await browser.send("Emulation.setCPUThrottlingRate", { rate: 20 });
  await leave.click();
  await expect(page.getByRole("heading", { name: "Find the bug" })).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveURL("/");
});
