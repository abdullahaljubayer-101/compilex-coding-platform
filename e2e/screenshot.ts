import type { Page } from "@playwright/test";

/** Takes a full-page picture. Sections fade in when they come into view, so it walks down the page first. */
export async function takeScreenshot(page: Page, path: string): Promise<Buffer> {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
  return page.screenshot({ path, fullPage: true, animations: "disabled" });
}
