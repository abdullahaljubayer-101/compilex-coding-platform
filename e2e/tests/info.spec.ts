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

test("the footer has links that fit the person", async ({ page }, { project }) => {
  const links = page.getByRole("contentinfo").getByRole("navigation").nth(1).getByRole("link");
  await page.goto("/privacy");
  await expect(links).toHaveText(["Try the demo", "Create an account", "Sign in"]);
  await enterDemo(page, "Employer");
  await expect(links).toHaveText(["Your jobs", "Settings", "Create an account"]);

  await page.context().clearCookies();
  await signUp(page, `footer-${project.name}-${Date.now()}@example.com`);
  await expect(links).toHaveText(["Go on with practice", "Settings", "Your profile"]);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: /sign in|create an account/i })).toHaveCount(0);
  await links.nth(1).click();
  await expect(page).toHaveURL("/settings");
  await links.nth(0).click();
  await expect(page).toHaveURL("/practice");
});

test("the privacy page says who passes a question on, and how a login can be deleted", async ({ page }) => {
  await page.goto("/privacy");
  const main = page.getByRole("main");
  await expect(main).toContainText("Vercel and OpenRouter pass it on to the company that runs the AI model, and one of those at OpenRouter may keep it and train its AI with it.");
  await expect(main).toContainText("If you want your login deleted too, write to me at imjubayer08@gmail.com. That ends the login for my other demo apps that use the same list too.");
  await expect(main).not.toContainText("Nobody else gets your data");
});

test("the pages name the owner and the team, with the given links and nothing else", async ({ page }) => {
  await page.goto("/about");
  const main = page.getByRole("main");
  const outside = async () =>
    (await main.getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""))).filter((address) => !address.startsWith("/")).toSorted();
  const links = ["https://abdullahaljubayer.com", "https://github.com/abdullahaljubayer-101", "https://www.linkedin.com/in/abdullahaljubayer101/"];
  const repository = "https://github.com/abdullahaljubayer-101/compilex-coding-platform";
  const mail = "mailto:imjubayer08@gmail.com";
  await expect(main.getByRole("term")).toHaveText(["Abdullah Al Jubayer", "Tansim Zannat Ridita", "Suriya Najnine Nisamoni", "Sadia Afrin Anika"]);
  expect(await outside()).toEqual([...links, repository].toSorted());

  await page.goto("/contact");
  await expect(main).toContainText("I am Abdullah Al Jubayer, Full-Stack Software Engineer, and I run CompileX");
  await expect(main.getByRole("textbox")).toHaveCount(0);
  expect(await outside()).toEqual([...links, `${repository}/issues`, mail].toSorted());

  for (const address of ["/privacy", "/terms"]) {
    await page.goto(address);
    await expect(main).toContainText("free portfolio project. I, Abdullah Al Jubayer, run it as a person, and there is no company behind it");
    await expect(main).toContainText(/label "Sample" are made up/);
    expect(await outside()).toContain(mail);
  }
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
