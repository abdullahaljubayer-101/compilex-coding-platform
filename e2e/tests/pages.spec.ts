import { pages } from "../pages";
import { takeScreenshot } from "../screenshot";
import { expect, test } from "../test.ts";

for (const { name, path, heading } of pages) {
  test(`${name} page opens, obeys the security headers and loads nothing from other sites`, async ({ page, baseURL }, testInfo) => {
    const errors: string[] = [];
    const outside: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) errors.push(message.text());
    });
    page.on("request", (request) => {
      const { protocol, origin } = new URL(request.url());
      if (protocol.startsWith("http") && origin !== baseURL) outside.push(request.url());
    });

    const response = await page.goto(path);
    expect(response?.headers()["content-security-policy"]).toContain("default-src 'none'");
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await takeScreenshot(page, `screenshots/${name}-${testInfo.project.name}.png`);

    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}
