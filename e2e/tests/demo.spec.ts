import { expect, test } from "@playwright/test";
import { takeScreenshot } from "../screenshot.ts";

test("one click opens the demo, and the bar switches the role and leaves", async ({ page }, { project }) => {
  await page.goto("/leaderboard");
  await page.getByRole("banner").getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: /^Learner/ }).click();
  await expect(page).toHaveURL("/leaderboard");

  const bar = page.getByRole("complementary", { name: "Demo" });
  await expect(bar.getByRole("button", { name: "Learner" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Account of Demo Learner" })).toBeVisible();

  await bar.getByRole("button", { name: "Admin" }).click();
  await expect(page.getByRole("button", { name: "Account of Demo Admin" })).toBeVisible();
  await page.goto("/");
  await expect(bar).toBeVisible();
  await page.screenshot({ path: `screenshots/demo-bar-${project.name}.png` });

  await bar.getByRole("button", { name: "Leave the demo" }).click();
  await expect(bar).toBeHidden();
  await expect(page.getByRole("banner").getByRole("link", { name: "Try the demo" })).toBeVisible();
});

test("the demo shows the sign-up form and its email, and can be left for a real account", async ({ page }, { project }) => {
  await page.goto("/sign-up");
  await page.getByRole("button", { name: /^Employer/ }).click();
  await expect(page.getByRole("complementary", { name: "Demo" })).toBeVisible();

  await page.goto("/sign-up");
  await expect(page.getByText("The demo has no passwords and sends no emails")).toBeVisible();
  await expect(page.getByText("Welcome, Demo Employer")).toBeVisible();
  await expect(page.locator("[inert]").getByRole("button", { name: "Send me the code" })).toBeAttached();
  await takeScreenshot(page, `screenshots/demo-sign-up-${project.name}.png`);

  await page.getByRole("button", { name: "Create a real account" }).click();
  await expect(page.locator("[inert]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Send me the code" })).toBeEnabled();
  await expect(page.getByRole("complementary", { name: "Demo" })).toBeHidden();
});
