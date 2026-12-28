import AxeBuilder from "@axe-core/playwright";
import { enterDemo } from "../account.ts";
import { pages } from "../pages.ts";
import { expect, test } from "../test.ts";

/** Pages that are finished. The old ones join when they are rebuilt. */
const finished = pages.filter(({ name }) => ["practice", "problem", "compiler", "leaderboard", "sign-in", "sign-up", "forgot", "demo", "not-found"].includes(name));

/** Pages for signed-in people, seen as the demo admin, who can open all of them. */
const signedIn = [
  { name: "settings", path: "/settings", heading: "Settings" },
  { name: "profile", path: "/people/demo-admin", heading: "Demo Admin" },
  { name: "people", path: "/admin/users", heading: "People" },
];

for (const { name, path, heading, isSignedIn } of [
  ...finished.map((page) => ({ ...page, isSignedIn: false })),
  ...signedIn.map((page) => ({ ...page, isSignedIn: true })),
]) {
  test(`${name} fits every screen and has no accessibility problem`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "It sets the sizes itself");
    if (isSignedIn) await enterDemo(page, "Admin");
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);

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
