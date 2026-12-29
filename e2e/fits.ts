import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * Nothing is wider than the screen, from a small phone to a desktop, and there is no known accessibility problem.
 * Afterwards the screen has its old size again, so a test on a phone goes on as a phone.
 */
export async function fitsEveryScreen(page: Page) {
  const size = page.viewportSize();
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect([width, contentWidth]).toEqual([width, width]);
  }
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(" | ")}`)).toEqual([]);
  if (size) await page.setViewportSize(size);
}
