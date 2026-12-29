import { enterDemo } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

test("the numbers of the demo are full, and never change because of a real person", async ({ page }, { project }) => {
  await enterDemo(page, "Admin");
  await page.getByRole("button", { name: "Account of Demo Admin" }).click();
  await page.getByRole("banner").getByRole("link", { name: "Numbers" }).click();
  await expect(page).toHaveURL("/admin");
  const people = page.getByRole("main").getByRole("listitem").filter({ hasText: "learners" });
  await expect(people).toContainText("51");
  await expect(people).toContainText("1 is suspended");
  await expect(page.getByRole("img", { name: /^Bars for 14 days/ })).toBeVisible();
  await takeScreenshot(page, `screenshots/numbers-${project.name}.png`);

  await page.getByText("Show as a table").press("Enter");
  await expect(page.getByRole("row")).toHaveCount(15);
  // Only real admins see what the site uses of its free limits.
  await expect(page.getByText("Free limits")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Real or made up" })).toHaveCount(0);

  await page.getByRole("link", { name: "See the people" }).click();
  await expect(page.getByRole("status")).toHaveText("51 people");
});

test("a real admin sees real and made-up numbers apart, and the free limits", async ({ page }, { project }) => {
  await enterDemo(page, "Admin");
  // The tests have no real admin, so the answers of the API are played here.
  const day = (index: number) => new Date(Date.UTC(2027, 0, 1 + index)).toISOString().slice(0, 10);
  const world = (size: number) => ({
    people: { learners: size, employers: 2, admins: 1, suspended: 0, joinedLately: 3 },
    answers: { total: size * 3, accepted: size, days: Array.from({ length: 14 }, (_, index) => ({ day: day(index), total: (index * size) % 7, accepted: index % 2 })) },
    lessonsPassed: size,
    jobs: { open: 4, waiting: 1, companiesWaiting: 1, applications: 9 },
  });
  const part = { runsToday: { used: 40, max: 200 }, runs: { used: 700, max: 1_800 }, computingSeconds: { used: 9_000, max: 9_000 }, questionsToday: { used: 12, max: 120 } };
  await page.route("**/api/me", async (route) => {
    const response = await route.fetch();
    const me = (await response.json()) as { user: object };
    await route.fulfill({ response, json: { ...me, user: { ...me.user, isDemo: false, needsTwoStep: false } } });
  });
  await page.route("**/api/admin/numbers", (route) =>
    route.fulfill({
      json: {
        real: world(12),
        sample: world(345),
        limits: {
          parts: [{ part: "live", ...part }, { part: "demo", ...part }],
          openVisits: { used: 17, max: 300 },
          aiCompanies: [{ name: "Vercel", questionsToday: { used: 50, max: 50 } }],
          models: [
            { name: "vercel/openai/gpt-oss-120b", rest: { until: new Date(Date.now() + 3 * 60 * 60_000).toISOString(), reason: "used_up", detail: "Our own limit of 50 questions a day is reached" } },
            { name: "groq/openai/gpt-oss-120b", rest: null },
          ],
        },
      },
    }),
  );
  await page.goto("/admin");
  const people = page.getByRole("main").getByRole("listitem").filter({ hasText: "learners" });
  await expect(people).toContainText("12 learners");
  await expect(page.getByRole("heading", { name: "Free limits" })).toBeVisible();
  await expect(page.getByText("vercel/openai/gpt-oss-120b: rests, back in 3 hours")).toBeVisible();
  await expect(page.getByText("50 of 50")).toBeVisible();
  await takeScreenshot(page, `screenshots/numbers-real-${project.name}.png`);
  await page.getByRole("button", { name: "Made up" }).press("Enter");
  await expect(people).toContainText("345 learners");
  await fitsEveryScreen(page);
});
