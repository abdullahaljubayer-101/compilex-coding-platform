import type { Page } from "@playwright/test";
import { enterDemo, signUp } from "../account.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const boards = [
  { label: "All time", address: "/leaderboard", says: "All points since the beginning." },
  { label: "Monthly", address: "/leaderboard?board=month", says: /^Points in \w+ \d{4}\. It ends on / },
  { label: "Friends", address: "/leaderboard?board=friends", says: /^You and the people whom you follow/ },
  { label: "Weekly improvers", address: "/leaderboard?board=improvers", says: /^Points of this week.* This week ends on / },
];

const tab = (page: Page, name: string) => page.getByRole("group", { name: "Which board" }).getByRole("button", { name });
/** Without the row of the headings. */
const rows = (page: Page) => page.getByRole("table").locator("tbody").getByRole("row");
const place = (page: Page) => page.getByRole("region", { name: "Your place" });

/** Presses Tab until the wanted thing has the focus, like somebody without a mouse. */
async function tabTo(page: Page, target: ReturnType<Page["getByRole"]>) {
  await target.waitFor();
  for (let presses = 0; presses < 80; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("The keyboard does not get there");
}

test("all four boards open, stay after a reload, and the back button works", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await page.goto("/leaderboard");
  for (const { label, address, says } of boards) {
    await tab(page, label).click();
    await expect(page).toHaveURL(address);
    await expect(page.getByText(says)).toBeVisible();
    await expect(tab(page, label)).toHaveAttribute("aria-pressed", "true");
    await expect(place(page)).toBeVisible();
    // The sample people have points this month and this week, unless it has only just started.
    await expect(rows(page).first().or(page.getByText("Nobody has points yet"))).toBeVisible();
    await takeScreenshot(page, `screenshots/leaderboard-${label.toLowerCase().replace(" ", "-")}-${project.name}.png`);
  }
  await page.reload();
  await expect(tab(page, "Weekly improvers")).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await expect(tab(page, "Friends")).toHaveAttribute("aria-pressed", "true");
});

test("every person on the board except the visitor is marked as a sample", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.goto("/leaderboard");
  await expect(rows(page)).toHaveCount(20);
  await expect(rows(page).filter({ hasText: "Demo Learner" })).toContainText("You");
  await expect(rows(page).filter({ hasText: "Sample" })).toHaveCount(19);

  await page.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL("/leaderboard?page=2");
  await expect(rows(page).first()).toContainText("Sample");
  expect(await rows(page).count()).toBeGreaterThan(5);
  await page.goto("/leaderboard?page=90");
  await page.getByRole("link", { name: "Go to the first page" }).click();
  await expect(rows(page)).toHaveCount(20);
});

test("somebody without a mouse changes the board, follows a person and finds them under Friends", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.goto("/leaderboard");
  await tabTo(page, page.getByRole("button", { name: "Follow Lucas Meyer" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Unfollow Lucas Meyer" })).toBeFocused();

  // Back up to the tabs, from the start of the page.
  await page.reload();
  await tabTo(page, tab(page, "Friends"));
  await page.keyboard.press("Space");
  await expect(tab(page, "Friends")).toBeFocused();
  await expect(rows(page).filter({ hasText: "Lucas Meyer" })).toBeVisible();

  await tabTo(page, page.getByRole("button", { name: "Unfollow Lucas Meyer" }));
  await page.keyboard.press("Enter");
  await expect(rows(page).filter({ hasText: "Lucas Meyer" })).toHaveCount(0);

  await tabTo(page, page.getByRole("link", { name: "Solve the next problem" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/practice?tab=recommended");
});

test("a new account starts without points and gets a first step on every board", async ({ page }, { project }) => {
  await signUp(page, `board-${project.name}-${Date.now()}@example.com`);
  await expect(page.getByRole("button", { name: "Account of Nadia Khan" })).toBeVisible();
  await page.goto("/leaderboard");
  await expect(rows(page)).toHaveCount(20);
  await expect(page.getByRole("main")).not.toContainText("Demo Learner");
  for (const { label } of boards) {
    await tab(page, label).click();
    await expect(tab(page, label)).toHaveAttribute("aria-pressed", "true");
    await expect(place(page)).toContainText("You have no XP");
    await expect(place(page).getByRole("link", { name: "Find a problem" })).toHaveAttribute("href", "/practice?tab=recommended");
  }

  await tab(page, "Friends").click();
  await expect(page.getByRole("heading", { name: "You follow nobody yet" })).toBeVisible();
  await takeScreenshot(page, `screenshots/leaderboard-no-friends-${project.name}.png`);
  await page.getByRole("link", { name: "Find somebody to follow" }).click();
  await page.getByRole("button", { name: "Follow Lucas Meyer" }).click();
  await expect(page.getByRole("button", { name: "Unfollow Lucas Meyer" })).toBeVisible();
  await tab(page, "Friends").click();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).last()).toContainText("None yet");
});

test("signed-out visitors and employers can look, and Friends says what they can do", async ({ page }) => {
  await page.goto("/leaderboard");
  await expect(rows(page)).toHaveCount(20);
  await expect(rows(page).filter({ hasText: "Sample" })).toHaveCount(20);
  await expect(page.getByRole("button", { name: /^Follow/ })).toHaveCount(0);
  await tab(page, "Friends").click();
  await page.getByRole("main").getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: /^Employer/ }).click();

  await expect(page.getByRole("heading", { name: "Friends are for learners" })).toBeVisible();
  await tab(page, "All time").click();
  await expect(rows(page)).toHaveCount(20);
  await expect(place(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Follow/ })).toHaveCount(0);

  await tab(page, "Friends").click();
  await page.getByRole("button", { name: "Go on as a learner" }).click();
  await expect(rows(page).filter({ hasText: "Demo Learner" })).toContainText("You");
});

test("a month that has just started says so and has a first step", async ({ page }) => {
  await page.route("**/api/leaderboard?board=month*", (route) =>
    route.fulfill({
      json: { rows: [], you: null, total: 0, pageSize: 20, startsAt: "2027-01-31T18:00:00.000Z", endsAt: "2027-02-28T18:00:00.000Z" },
    }),
  );
  await page.goto("/leaderboard?board=month");
  await expect(page.getByText("Points in February 2027.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nobody has points yet" })).toBeVisible();
  await page.getByRole("link", { name: "Find a problem" }).click();
  await expect(page).toHaveURL("/practice?tab=recommended");
});

test.describe("somebody in Dublin", () => {
  test.use({ timezoneId: "Europe/Dublin" });

  test("reads whose time an end time is, on the leaderboard, the practice page and the problem page", async ({ page }, { project }) => {
    // In summer Dublin is five hours behind Dhaka, and in winter six.
    const end = /Sunday \d+ \w+, 23:59 in Dhaka \(1[78]:59 where you are\)/;
    await page.goto("/leaderboard?board=improvers");
    await expect(page.getByText(/^Points of this week/)).toContainText(end);
    await page.goto("/leaderboard?board=month");
    await expect(page.getByText(/^Points in /)).toContainText(/, 23:59 in Dhaka \(1[78]:59 where you are\)/);

    await page.goto("/practice");
    const weekly = page.getByRole("region", { name: "Challenge of the week" });
    await expect(weekly).toContainText(end);
    await takeScreenshot(page, `screenshots/practice-in-dublin-${project.name}.png`);
    await weekly.getByRole("link").click();
    await expect(page.getByText(/^This is the challenge of the week/)).toContainText(end);
  });
});
