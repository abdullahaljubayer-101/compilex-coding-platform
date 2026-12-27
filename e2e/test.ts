import { expect, test as base } from "@playwright/test";

const randomIp = () => ["10", ...Array.from({ length: 3 }, () => String(Math.floor(Math.random() * 250) + 1))].join(".");

/**
 * Every test comes from its own network, like different visitors, so they do not use up each other's limits.
 * And every test fails when a page has an error or does something that the security headers of the live site forbid.
 */
export const test = base.extend<{ nothingIsBlocked: void }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright reads the names of the fixtures from here.
  extraHTTPHeaders: async ({}, use) => use({ "X-Real-Ip": randomIp() }),
  nothingIsBlocked: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      await page.exposeFunction("reportBlocked", (what: string) => problems.push(what));
      await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (event) => {
          const { violatedDirective, blockedURI, sourceFile, lineNumber, columnNumber, sample, target } = event;
          const text = [violatedDirective, blockedURI, sourceFile, lineNumber, columnNumber, sample, (target as Element)?.outerHTML?.slice(0, 200)].join(" ");
          (window as unknown as { reportBlocked: (what: string) => void }).reportBlocked(text);
        });
      });
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
