import { expect, test } from "@playwright/test";
import { pages } from "../pages";
import { takeScreenshot } from "../screenshot";

for (const { name, path, heading } of pages) {
  test(`${name} page opens and loads nothing from other sites`, async ({ page, baseURL }, testInfo) => {
    const errors: string[] = [];
    const outside: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      const { protocol, origin } = new URL(request.url());
      if (protocol.startsWith("http") && origin !== baseURL) outside.push(request.url());
    });

    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    await takeScreenshot(page, `screenshots/${name}-${testInfo.project.name}.png`);

    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}
