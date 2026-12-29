import { fitsEveryScreen } from "../fits.ts";
import { expect, test } from "../test.ts";

test("the website and the API share one address", async ({ request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok" });

  const missing = await request.get("/api/no-such-route");
  expect(missing.status()).toBe(404);
  expect(await missing.json()).toMatchObject({ error: { code: "not_found" } });
});

test("the reference of the API is a page that fits every screen, without any script", async ({ page }) => {
  await page.goto("/api/docs");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("CompileX API");
  await page.getByRole("navigation", { name: "Chapters" }).getByRole("link", { name: "Jobs" }).click();
  await expect(page).toHaveURL("/api/docs#jobs");
  const route = page.getByRole("article").filter({ hasText: "Open jobs, 10 on a page" });
  await route.getByText("What comes back").click();
  await expect(route.getByText('"application/json"')).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 20, 31)");
  await fitsEveryScreen(page);
});
