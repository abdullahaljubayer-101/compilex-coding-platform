import { expect, test, type Page } from "@playwright/test";
import { newAddress, readMailbox, waitForCode } from "../mailbox.ts";
import { takeScreenshot } from "../screenshot.ts";

const password = "correct horse battery";

async function signUp(page: Page, email: string, start = "/sign-up") {
  await page.goto(start);
  await page.getByLabel("Name").fill("Nadia Khan");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me the code" }).click();
  await page.getByLabel("6-digit code").fill(await waitForCode(email));
  await page.getByRole("button", { name: "Go on" }).click();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create my account" }).click();
}

const account = (page: Page) => page.getByRole("button", { name: "Account of Nadia Khan" });

async function signOut(page: Page) {
  await account(page).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Try the demo" })).toBeVisible();
}

test("a person signs up, comes back to the same page, signs out and in again", async ({ page }, { project }) => {
  const email = newAddress("nadia");
  await page.goto("/sign-up?next=/leaderboard");
  await page.getByRole("button", { name: "Send me the code" }).click();
  await expect(page.getByLabel("Name")).toBeFocused();
  await expect(page.getByText("Enter an email address like")).toBeVisible();
  await takeScreenshot(page, `screenshots/sign-up-errors-${project.name}.png`);

  await page.getByLabel("Name").fill("Nadia Khan");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("group", { name: "I am here as" }).getByText("Employer").click();
  await page.getByRole("button", { name: "Send me the code" }).click();

  const code = await waitForCode(email);
  await page.getByLabel("6-digit code").fill(code === "000000" ? "000001" : "000000");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByText("This code is wrong")).toBeVisible();
  await expect(page.getByLabel("6-digit code")).toBeFocused();
  await takeScreenshot(page, `screenshots/sign-up-code-${project.name}.png`);

  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Go on" }).click();
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByText("Use at least 10 characters")).toBeVisible();
  await takeScreenshot(page, `screenshots/sign-up-password-${project.name}.png`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL("/leaderboard");

  // The token is out of reach of scripts.
  expect(await page.evaluate(() => document.cookie)).toBe("");

  await signOut(page);
  await page.goto("/sign-in?next=/jobs");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not my password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("The email or the password is wrong.");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/jobs");
});

test("a person signs in with a code and sets a new password", async ({ page }, { project }) => {
  const email = newAddress("nadia");
  await signUp(page, email);
  await expect(account(page)).toBeVisible();
  await signOut(page);

  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Email me a code instead" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the code" }).click();
  const code = await waitForCode(email, 2);
  await takeScreenshot(page, `screenshots/sign-in-code-${project.name}.png`);
  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(account(page)).toBeVisible();
  await signOut(page);

  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the code" }).click();
  await page.getByLabel("6-digit code").fill(await waitForCode(email, 3));
  await page.getByLabel("New password", { exact: true }).fill("another long password");
  await takeScreenshot(page, `screenshots/forgot-new-password-${project.name}.png`);
  await page.getByRole("button", { name: "Save and sign in" }).click();
  await expect(account(page)).toBeVisible();
  await expect.poll(() => readMailbox(email).at(-1)?.subject).toBe("Your CompileX password was changed");
});

test("a link cannot send a person to another site after the sign-in", async ({ page, baseURL }) => {
  await signUp(page, newAddress("nadia"), "/sign-up?next=//evil.example/steal");
  await expect(account(page)).toBeVisible();
  expect(page.url()).toBe(`${baseURL}/`);
});
