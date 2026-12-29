import { expect, type Page } from "@playwright/test";
import { waitForCode } from "./mailbox.ts";

export const password = "correct horse battery 9";

export async function signUp(page: Page, email: string, start = "/sign-up", role: "Learner" | "Employer" = "Learner") {
  await page.goto(start);
  await page.getByLabel("Name").fill("Nadia Khan");
  await page.getByLabel("Email").fill(email);
  if (role === "Employer") await page.getByRole("group", { name: "I am here as" }).getByText("Employer").click();
  await page.getByRole("button", { name: "Send me the code" }).click();
  await page.getByLabel("6-digit code").fill(await waitForCode(email));
  await page.getByRole("button", { name: "Go on" }).click();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create my account" }).click();
}

export const account = (page: Page) => page.getByRole("button", { name: "Account of Nadia Khan" });

export async function signOut(page: Page) {
  // The header knows the person a moment before the page changes, and a new page closes an open menu.
  await expect(page).not.toHaveURL(/\/(sign-in|sign-up|welcome)/);
  await account(page).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Try the demo" })).toBeVisible();
}

/** Clicks into the demo like a visitor. */
export async function enterDemo(page: Page, role: "Learner" | "Employer" | "Admin") {
  await page.goto("/demo");
  await page.getByRole("button", { name: new RegExp(`^${role}`) }).click();
  await expect(page).not.toHaveURL(/\/demo/);
  await expect(page.getByRole("button", { name: `Account of Demo ${role}` })).toBeVisible();
}
