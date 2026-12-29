import { enterDemo } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

test("the demo admin changes a problem, and nobody else sees it", async ({ page, browser }, { project }) => {
  await enterDemo(page, "Admin");
  await page.goto("/admin/content");
  await expect(page.getByRole("status")).toHaveText("30 problems");
  await takeScreenshot(page, `screenshots/content-${project.name}.png`);
  await page.getByRole("link", { name: "Balanced Brackets" }).click();
  await expect(page.getByRole("heading", { name: "Problem: Balanced Brackets" })).toBeVisible();

  const title = page.getByLabel("Title", { exact: true });
  await title.fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(title).toBeFocused();
  await expect(title).toHaveAccessibleDescription("Please fill this in");
  await title.fill("Brackets in Pairs");
  await expect(title).toHaveAccessibleDescription("");
  await page.getByLabel("What to do").fill("Written by a **visitor**.\n\n<img src=x onerror=alert(1)>");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status", { name: "Saving" })).toHaveText("Saved.");
  await expect(page.getByRole("heading", { name: "Problem: Brackets in Pairs" })).toContainText("Changed");
  await takeScreenshot(page, `screenshots/edit-content-${project.name}.png`);

  await page.getByRole("link", { name: "Open its page" }).click();
  await expect(page.getByRole("heading", { name: "Brackets in Pairs" })).toBeVisible();
  await expect(page.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  await expect(page.locator("img[src=x]")).toHaveCount(0);

  const other = await (await browser.newContext()).newPage();
  await other.goto("/practice/problem/balanced-brackets");
  await expect(other.getByRole("heading", { name: "Balanced Brackets" })).toBeVisible();
  await other.close();

  await page.goto("/admin/content?kind=changed");
  await expect(page.getByRole("status")).toHaveText("1 page");
  await page.getByRole("link", { name: "Brackets in Pairs" }).click();
  await page.getByText("The original: Title").click();
  await page.getByRole("button", { name: "Use this text: Title" }).click();
  await expect(title).toHaveValue("Balanced Brackets");
  await expect(title).toBeFocused();
  await page.getByRole("button", { name: "Back to the original" }).click();
  await page.getByRole("button", { name: "Yes, bring it back" }).click();
  await expect(page.getByRole("status", { name: "What has changed" })).toHaveText("The original is back.");
  await expect(page.getByLabel("What to do")).not.toHaveValue(/visitor/);
  await expect(page.getByRole("heading", { name: "Problem: Balanced Brackets" })).not.toContainText("Changed");
});

test("the demo admin hides a tutorial and shows it again with the keyboard", async ({ page }) => {
  await enterDemo(page, "Admin");
  await page.goto("/admin/content?kind=tutorials");
  await page.getByRole("link", { name: "Git Workflow for Teams" }).press("Enter");
  await page.getByRole("button", { name: "Hide it" }).press("Enter");
  await expect(page.getByRole("button", { name: "Yes, hide it" })).toBeFocused();
  await page.keyboard.press("Enter");
  const news = page.getByRole("status", { name: "What has changed" });
  await expect(news).toHaveText("It is hidden.");
  await expect(page.getByRole("button", { name: "Show it again" })).toBeFocused();

  await page.goto("/learn/tutorial/git-workflow-for-teams");
  await expect(page.getByRole("heading", { name: "This tutorial does not exist" })).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: "Show it again" }).press("Enter");
  await page.keyboard.press("Enter");
  await expect(news).toHaveText("It is shown again.");
});

test("the page for a lesson fits every screen", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "It looks at every size itself.");
  await enterDemo(page, "Admin");
  await page.goto("/admin/content?kind=courses");
  await expect(page.getByRole("status")).toHaveText("6 courses with 30 lessons");
  await page.getByRole("listitem").nth(1).getByRole("link").click();
  await expect(page.getByRole("heading", { name: /^Lesson: / })).toBeVisible();
  await expect(page.getByText("Question 1 of the quiz")).toBeVisible();
  await fitsEveryScreen(page);
});
