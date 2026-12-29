import { enterDemo, signUp } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { newAddress } from "../mailbox.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

test("the demo admin searches people and never meets a real one, not even in a count", async ({ page, browser }, { project }) => {
  await enterDemo(page, "Admin");
  await page.getByRole("button", { name: "Account of Demo Admin" }).click();
  await page.getByRole("link", { name: "People", exact: true }).click();
  await expect(page).toHaveURL("/admin/users");
  const count = page.getByRole("status");
  // 40 sample people, the three demo accounts of this visit and 8 people to manage.
  await expect(count).toHaveText("51 people");
  await takeScreenshot(page, `screenshots/people-${project.name}.png`);

  const email = newAddress("nadia");
  const real = await browser.newPage();
  await signUp(real, email);
  await expect(real.getByRole("button", { name: "Account of Nadia Khan" })).toBeVisible();
  await real.close();

  await page.reload();
  await expect(count).toHaveText("51 people");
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

test("the demo admin changes a role and suspends somebody with the keyboard, and only in the own visit", async ({ page, browser }, { project }) => {
  await enterDemo(page, "Admin");
  await page.goto("/admin/users?search=larsen");
  const row = page.getByRole("row", { name: /Emma Larsen/ });
  const manage = page.getByRole("button", { name: "Manage: Emma Larsen" });
  await manage.press("Enter");
  await expect(manage).toHaveAttribute("aria-expanded", "true");
  const role = page.getByLabel("Role of Emma Larsen");
  await role.selectOption("Employer");
  await expect(role).toHaveAccessibleDescription(/An employer can present a company.*The points and answers stay/);
  await takeScreenshot(page, `screenshots/manage-person-${project.name}.png`);
  await page.getByRole("button", { name: "Save role" }).press("Enter");
  const news = page.getByRole("status", { name: "What has changed" });
  await expect(news).toHaveText("The role of Emma Larsen is now: Employer.");
  await expect(row.first()).toContainText("Employer");

  await page.getByRole("button", { name: "Suspend: Emma Larsen" }).press("Enter");
  await expect(page.getByRole("button", { name: "Yes, suspend" })).toBeFocused();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Suspend: Emma Larsen" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(news).toHaveText("Emma Larsen is suspended.");
  await expect(page.getByRole("button", { name: "Take back the suspension: Emma Larsen" })).toBeFocused();
  await expect(row.first()).toContainText("Suspended");
  await takeScreenshot(page, `screenshots/suspended-person-${project.name}.png`);
  await fitsEveryScreen(page);

  const other = await (await browser.newContext()).newPage();
  await enterDemo(other, "Admin");
  await other.goto("/admin/users?search=larsen");
  await expect(other.getByRole("row", { name: /Emma Larsen/ })).toContainText("Learner");
  await expect(other.getByText("Suspended", { exact: true }).locator("visible=true")).toHaveCount(0);
  await other.close();

  await page.goto("/admin/users?search=demo");
  await expect(page.getByText("This is you")).toBeVisible();
  await expect(page.getByText("Your demo account")).toHaveCount(2);
  await expect(page.getByRole("button", { name: /^Manage/ })).toHaveCount(0);
});

test("the list of people is only for admins", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.goto("/admin/users");
  await expect(page.getByText("This page is only for admins.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});
