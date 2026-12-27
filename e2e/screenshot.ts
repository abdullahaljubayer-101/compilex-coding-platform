import type { Page } from "@playwright/test";

/** Takes a full-page picture. Sections fade in when they come into view, so it walks down the page first. */
export async function takeScreenshot(page: Page, path: string): Promise<Buffer> {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  // The bar of the demo sticks to the screen. A screen as high as the page shows it at the end, not across the middle.
  const size = page.viewportSize();
  if (size && (await page.getByRole("complementary", { name: "Demo" }).isVisible())) {
    await page.setViewportSize({ width: size.width, height: await page.evaluate(() => document.body.scrollHeight) });
    await page.waitForTimeout(300);
    const picture = await page.screenshot({ path, animations: "disabled" });
    await page.setViewportSize(size);
    return picture;
  }
  await page.waitForTimeout(600);
  return page.screenshot({ path, fullPage: true, animations: "disabled" });
}
