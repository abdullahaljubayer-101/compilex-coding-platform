import { expect, type Page, test } from "@playwright/test";

const pages = [
  { name: "home", path: "/", heading: "Your All-in-One Coding Platform" },
  { name: "practice", path: "/practice", heading: "Practice Coding Challenges" },
  { name: "problem", path: "/practice/problem/1", heading: "Two Sum" },
  { name: "learn", path: "/learn", heading: "Learn to Code" },
  { name: "leaderboard", path: "/leaderboard", heading: "Leaderboard" },
  { name: "jobs", path: "/jobs", heading: "Tech Jobs Board" },
  { name: "not-found", path: "/no-such-page", heading: "404" },
];

for (const { name, path, heading } of pages) {
  test(`${name} page opens and loads nothing from other sites`, async ({ page, baseURL }, testInfo) => {
    const errors: string[] = [];
    const outside: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      const { protocol, origin } = new URL(request.url());
      if (protocol.startsWith("http") && origin !== baseURL) outside.push(request.url());
    });

    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    await scrollToTheEnd(page);
    await page.screenshot({
      path: `screenshots/${name}-${testInfo.project.name}.png`,
      fullPage: true,
      animations: "disabled",
    });

    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}

/** Sections fade in when they come into view, so a full-page picture needs one trip down the page. */
async function scrollToTheEnd(page: Page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
}
