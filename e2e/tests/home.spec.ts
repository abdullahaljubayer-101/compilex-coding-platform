import type { Page } from "@playwright/test";
import { algorithmIds, badges, languages } from "@compilex/shared";
import { courses } from "../../backend/content/courses/index.ts";
import { problems } from "../../backend/content/problems/index.ts";
import { tutorials } from "../../backend/content/tutorials/index.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const status = (page: Page) => page.getByRole("main").getByRole("status");

test("a visitor finds the bug on the home page, also with the keyboard, and goes on to a real problem", async ({ page }, { project }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Find the bug", level: 1 })).toBeVisible();
  await expect(status(page)).toHaveText("3 of 4 tests passed.");
  await expect(page.getByText("4, should be 0")).toBeVisible();

  // The easy guess breaks another test.
  await page.getByRole("radio", { name: "total > 50" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "total > 49" })).toBeChecked();
  await expect(status(page)).toHaveText("3 of 4 tests passed.");
  await expect(page.getByText("0, should be 4")).toBeVisible();

  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("heading", { name: "You got it", level: 1 })).toBeVisible();
  await expect(status(page)).toContainText("All 4 tests passed.");
  await takeScreenshot(page, `screenshots/home-fixed-${project.name}.png`);
  await page.getByRole("link", { name: "Now a real one" }).click();
  await expect(page.getByRole("heading", { name: "Two Sum", level: 1 })).toBeVisible();
});

test("every number on the home page is true, and every line leads to its page", async ({ page }) => {
  await page.goto("/");
  const inside = page.getByRole("region", { name: "What it does, line by line" });
  for (const text of [
    `${problems.length} problems from real work`,
    `${courses.length} courses with ${courses.flatMap(({ lessons }) => lessons).length} short lessons`,
    `${tutorials.length} tutorials`,
    `Watch ${algorithmIds.length} algorithms`,
    `${badges.length} badges`,
  ]) {
    await expect(inside).toContainText(text);
  }
  expect(languages).toHaveLength(5);

  const addresses = await inside.getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  expect(addresses).toHaveLength(7);
  for (const address of addresses) {
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("does not exist")).toHaveCount(0);
  }
});

test("the demo starts from the home page with one click", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("region", { name: "One story, and you play every side" }).getByRole("button", { name: /^Employer/ }).click();
  await expect(page).toHaveURL("/employer");
  await page.getByRole("banner").getByRole("link", { name: "CompileX" }).click();
  await page.getByRole("link", { name: "Go on where you were" }).click();
  await expect(page).toHaveURL("/employer");
});
