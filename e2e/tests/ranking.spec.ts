import { badgeInfo, badges, publicProfileSchema } from "@compilex/shared";
import { enterDemo } from "../account.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const sample = "/people/lucas-meyer-sample";

test("the own profile shows points, the streak, and every badge with the way to get it", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await page.goto("/people/demo-learner");
  const points = page.getByRole("region", { name: "Points" });
  await expect(points).toContainText("170");
  await expect(points).toContainText("Level 2");
  await expect(points).toContainText("Your streak of 3 days is alive");

  await expect(page.getByRole("region", { name: "Courses" })).toContainText("2 of 5 lessons passed");

  const list = page.getByRole("region", { name: "Badges" });
  await expect(list.getByRole("listitem")).toHaveCount(badges.length);
  await expect(list.getByRole("listitem").filter({ hasText: "not earned yet" })).toHaveCount(badges.length - 1);
  await expect(list.getByRole("listitem").filter({ hasText: badgeInfo.course_finisher.name })).toContainText(badgeInfo.course_finisher.rule);
  await takeScreenshot(page, `screenshots/own-profile-${project.name}.png`);
});

test("a learner follows somebody and stops again, with the keyboard only", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.goto(sample);
  const followers = page.getByText(/\d+ followers?, follows/);
  const before = Number.parseInt((await followers.textContent())!);
  const button = page.getByRole("button", { name: /ollow Lucas Meyer/ });
  await expect(button).toHaveAccessibleName("Follow Lucas Meyer");

  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAccessibleName("Unfollow Lucas Meyer");
  await expect(button).toBeFocused();
  await expect(followers).toContainText(`${before + 1} follower`);
  await page.keyboard.press("Enter");
  await expect(button).toHaveAccessibleName("Follow Lucas Meyer");
  await expect(followers).toContainText(`${before} follower`);
});

test("a signed-out visitor who wants to follow somebody comes back to the same person in the demo", async ({ page }) => {
  await page.goto(sample);
  await page.getByRole("link", { name: "Follow in the demo" }).click();
  await page.getByRole("button", { name: /^Learner/ }).click();
  await expect(page).toHaveURL(sample);
  await expect(page.getByRole("button", { name: "Follow Lucas Meyer" })).toBeVisible();
});

for (const timezoneId of ["Europe/Dublin", "America/New_York"]) {
  test.describe(`somebody in ${timezoneId}`, () => {
    test.use({ timezoneId });

    test("sees a streak badge on the day when it was earned in Dhaka", async ({ page }) => {
      await page.route(`**/api${sample}`, async (route) => {
        const response = await route.fetch();
        const person = publicProfileSchema.parse(await response.json());
        const badges = [{ badge: "streak_7", earnedOn: "2026-12-28" }];
        await route.fulfill({ response, json: { ...person, learner: { ...person.learner, badges } } });
      });
      await page.goto(sample);
      await expect(page.getByRole("region", { name: "Badges" }).getByRole("listitem")).toContainText("28 Dec 2026");
    });
  });
}
