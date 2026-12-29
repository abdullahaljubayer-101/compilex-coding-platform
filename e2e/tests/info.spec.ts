import type { Page } from "@playwright/test";
import { enterDemo, signUp } from "../account.ts";
import { expect, test } from "../test.ts";

const day = 24 * 60 * 60;
const daysLeft = (expires: number) => Math.round((expires - Date.now() / 1000) / day);

async function stored(page: Page) {
  const cookies = (await page.context().cookies()).map(({ name, expires, httpOnly }) => ({ name, days: daysLeft(expires), httpOnly }));
  const keys = await page.evaluate(() => [...Object.keys(localStorage).map((key) => `local ${key}`), ...Object.keys(sessionStorage).map((key) => `session ${key}`)]);
  return { cookies: cookies.toSorted((a, b) => a.name.localeCompare(b.name)), keys };
}

test("the footer leads to all pages about the site", async ({ page }) => {
  await page.goto("/practice");
  for (const name of ["About", "Contact", "Privacy", "Terms"]) {
    await page.getByRole("contentinfo").getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { name, level: 1, exact: true })).toBeVisible();
    await expect(page).toHaveTitle(`${name} - CompileX`);
  }
  await expect(page.getByText("The assistant is only for people who are 18 or older.")).toBeVisible();
});

test("the browser keeps only what the privacy page says", async ({ page }, { project }) => {
  await page.goto("/compiler");
  await expect(page.getByRole("heading", { name: "Compiler" })).toBeVisible();
  expect(await stored(page)).toEqual({ cookies: [], keys: [] });

  // The demo: two cookies for a day, and what was closed is forgotten with the tab.
  await enterDemo(page, "Admin");
  await page.getByRole("button", { name: "Close the list" }).click();
  expect(await stored(page)).toEqual({
    cookies: [
      { name: "compilex", days: 1, httpOnly: true },
      { name: "compilex-visit", days: 1, httpOnly: true },
    ],
    keys: ["session compilex-closed-list:demo-admin"],
  });

  // A real account: the sign-in ends after 30 days.
  await page.context().clearCookies();
  await signUp(page, `privacy-${project.name}-${Date.now()}@example.com`);
  await expect(page).toHaveURL("/practice");
  await page.getByRole("button", { name: "Close the list" }).click();
  const { cookies, keys } = await stored(page);
  expect(cookies).toEqual([{ name: "compilex", days: 30, httpOnly: true }]);
  expect(keys).toEqual([expect.stringMatching(/^local compilex-closed-list:nadia/), "session compilex-closed-list:demo-admin"]);
});

test("a wrong address leads to a page that helps", async ({ page }) => {
  const answer = await page.goto(`/no/${"such-page-".repeat(30)}`);
  expect(answer?.ok()).toBe(true);
  await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Go to the home page" }).click();
  await expect(page).toHaveURL("/");
});
