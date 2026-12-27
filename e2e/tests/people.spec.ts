import { expect, test } from "@playwright/test";
import { enterDemo, signUp } from "../account.ts";
import { newAddress } from "../mailbox.ts";
import { takeScreenshot } from "../screenshot.ts";

test("the demo admin searches people and never meets a real one, not even in a count", async ({ page, browser }, { project }) => {
  await enterDemo(page, "Admin");
  await page.getByRole("button", { name: "Account of Demo Admin" }).click();
  await page.getByRole("link", { name: "People" }).click();
  await expect(page).toHaveURL("/admin/users");
  const count = page.getByRole("status");
  // 40 sample people and the three demo accounts of this visit.
  await expect(count).toHaveText("43 people");
  await takeScreenshot(page, `screenshots/people-${project.name}.png`);

  const email = newAddress("nadia");
  const real = await browser.newPage();
  await signUp(real, email);
  await expect(real.getByRole("button", { name: "Account of Nadia Khan" })).toBeVisible();
  await real.close();

  await page.reload();
  await expect(count).toHaveText("43 people");
  const search = page.getByLabel("Name, username or email");
  for (const text of [email, "nadia khan"]) {
    await search.fill(text);
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText("Nobody fits this search.")).toBeVisible();
    await expect(count).toHaveText("0 people");
  }

  await search.fill("");
  await page.getByRole("combobox", { name: "Role" }).selectOption("Employer");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL("/admin/users?role=employer");
  await expect(page.getByRole("row", { name: /Demo Employer/ })).toBeVisible();
  await expect(page.getByRole("row", { name: /Demo Learner/ })).toBeHidden();

  await page.goBack();
  await expect(search).toHaveValue("nadia khan");
  await expect(page.getByRole("combobox", { name: "Role" })).toHaveValue("");
});

test("the list has pages, and a sample person has a profile with a label", async ({ page }, { project }) => {
  await enterDemo(page, "Admin");
  await page.goto("/admin/users");
  await expect(page.getByText("Page 1 of 3")).toBeVisible();
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL("/admin/users?page=2");
  await expect(page.getByText("Page 2 of 3")).toBeVisible();

  await page.getByRole("row", { name: /Sample/ }).first().getByRole("link").click();
  await expect(page.getByText("This person is made up")).toBeVisible();
  await expect(page.getByText("@example.com")).toHaveCount(0);
  await takeScreenshot(page, `screenshots/sample-profile-${project.name}.png`);
});

test("the list of people is only for admins", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.goto("/admin/users");
  await expect(page.getByText("This page is only for admins.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});
