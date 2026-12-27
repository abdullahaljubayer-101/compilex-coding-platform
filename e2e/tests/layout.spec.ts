import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { pages } from "../pages.ts";

/** Pages that are finished. The old ones join when they are rebuilt. */
const finished = pages.filter(({ name }) => ["sign-in", "sign-up", "forgot", "demo", "not-found"].includes(name));

for (const { name, path, heading } of finished) {
  test(`${name} fits every screen and has no accessibility problem`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "It sets the sizes itself");
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();

    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect([width, contentWidth]).toEqual([width, width]);
    }
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(" | ")}`)).toEqual([]);
  });
}

test("the menu on a phone opens, closes with Escape and leads to the pages", async ({ page }, { project }) => {
  test.skip(project.name === "desktop", "Only small screens have it");
  const link = page.getByRole("banner").getByRole("link", { name: "Leaderboard" });
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Open the menu" }).click();
  await expect(link).toBeVisible();
  await page.screenshot({ path: `screenshots/menu-${project.name}.png` });

  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(page.getByRole("button", { name: "Open the menu" })).toBeFocused();

  await page.getByRole("button", { name: "Open the menu" }).click();
  await link.click();
  await expect(page).toHaveURL("/leaderboard");
  await expect(page.getByRole("button", { name: "Open the menu" })).toBeVisible();
});
