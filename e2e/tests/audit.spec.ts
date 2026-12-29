import { enterDemo } from "../account.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

test("the audit log is full from the start, and has what the demo admin does", async ({ page }, { project }) => {
  await enterDemo(page, "Admin");
  await page.goto("/admin/audit");
  const entries = page.getByRole("main").getByRole("listitem");
  await expect(entries).toHaveCount(20);
  await expect(entries.first()).toContainText(/Sofia Lund|Arif Hasan/);
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText(/^Page 2 of/)).toBeVisible();

  await page.goto("/admin/users?search=larsen");
  await page.getByRole("button", { name: "Manage: Emma Larsen" }).click();
  await page.getByLabel("Role of Emma Larsen").selectOption("Admin");
  await page.getByRole("button", { name: "Save role" }).click();
  await expect(page.getByText("The role of Emma Larsen is now: Admin.")).toBeVisible();
  await page.goto("/admin/approvals");
  await page.getByRole("button", { name: /^Approve: / }).first().click();
  await expect(page.getByRole("status")).toHaveText("1 company");

  await page.goto("/admin/audit");
  await expect(entries.nth(0)).toContainText("You approved the company");
  await expect(entries.nth(1)).toContainText("You changed the role of Emma Larsen");
  await expect(entries.nth(1)).toContainText("learner to admin");
  await takeScreenshot(page, `screenshots/audit-log-${project.name}.png`);

  await page.getByRole("button", { name: "Content" }).press("Enter");
  await expect(page).toHaveURL(/topic=content/);
  await expect(entries.first()).toContainText("Arif Hasan");
  await entries.first().getByRole("link").click();
  await expect(page.getByRole("heading", { name: /^Tutorial: / })).toBeVisible();
});
