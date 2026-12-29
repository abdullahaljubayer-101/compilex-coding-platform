import type { Page } from "@playwright/test";
import { enterDemo, signUp } from "../account.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const list = (page: Page, title = "Things to try") => page.getByRole("region", { name: title, exact: true });
const cards = (page: Page, title?: string) => list(page, title).getByRole("list").first().getByRole("link");

const firstPages = [
  { role: "Learner", path: "/practice", links: 8 },
  { role: "Employer", path: "/employer", links: 4 },
  { role: "Admin", path: "/admin", links: 4 },
] as const;

for (const { role, path, links } of firstPages) {
  test(`the demo opens on the first page of the ${role.toLowerCase()}, and each thing to try leads to a page that works`, async ({ page }, { project }) => {
    await enterDemo(page, role);
    await expect(page).toHaveURL(path);
    await expect(cards(page)).toHaveCount(links);
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await takeScreenshot(page, `screenshots/first-page-${role.toLowerCase()}-${project.name}.png`);

    const onThisPage = cards(page).and(page.locator("[href*='#']"));
    if (await onThisPage.count()) {
      await onThisPage.click();
      await expect(page.locator(new URL(page.url()).hash)).toBeInViewport();
    }
    const addresses = await cards(page).evaluateAll((all) => all.map((link) => link.getAttribute("href") ?? ""));
    for (const address of addresses) {
      await page.goto(address);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(/^Loading/)).toHaveCount(0);
      await expect(page.getByText(/does not exist|only for/)).toHaveCount(0);
    }
  });
}

test("the list can be closed and opened again, also with the keyboard, and stays that way", async ({ page }) => {
  await enterDemo(page, "Admin");
  await page.getByRole("button", { name: "Close the list" }).press("Enter");
  await expect(cards(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open the list" })).toBeFocused();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Numbers" })).toBeVisible();
  await page.getByRole("button", { name: "Open the list" }).click();
  await expect(cards(page)).toHaveCount(4);
});

test("each step of the story switches to the right role and page", async ({ page }) => {
  await enterDemo(page, "Learner");
  const steps = [
    { name: "Post a job", role: "Employer", path: "/employer/jobs/new" },
    { name: "Approve it", role: "Admin", path: "/admin/approvals?kind=jobs" },
    { name: "Find it and apply", role: "Learner", path: "/jobs" },
    { name: "Read the CV and answer", role: "Employer", path: "/employer" },
    { name: "See the answer", role: "Learner", path: "/applications" },
  ];
  for (const { name, role, path } of steps) {
    await page.goto("/practice");
    if (!(await list(page).isVisible())) await page.getByRole("complementary", { name: "Demo" }).getByRole("button", { name: "Learner" }).click();
    await list(page).getByRole("button", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("button", { name: `Account of Demo ${role}` })).toBeVisible();
  }
});

test("a new real account starts on a filled page with first steps", async ({ page }, { project }) => {
  await signUp(page, `start-learner-${project.name}-${Date.now()}@example.com`);
  await expect(page).toHaveURL("/practice");
  await expect(cards(page, "First steps")).toHaveCount(8);
  await expect(page.getByRole("button", { name: "Approve it" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Two Sum" })).toBeVisible();
  await takeScreenshot(page, `screenshots/first-steps-learner-${project.name}.png`);
});

test("a new real employer finds a company to practice with", async ({ page }, { project }) => {
  await signUp(page, `start-employer-${project.name}-${Date.now()}@example.com`, "/sign-up", "Employer");
  await expect(page).toHaveURL("/employer");
  await expect(cards(page, "First steps")).toHaveCount(4);
  await takeScreenshot(page, `screenshots/first-steps-employer-${project.name}.png`);
  await cards(page, "First steps").filter({ hasText: "Answer an application" }).click();
  await expect(page.getByRole("heading", { name: "Applications" })).toBeVisible();
});
