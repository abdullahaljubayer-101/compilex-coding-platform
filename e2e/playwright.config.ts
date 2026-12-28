import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const port = 4173;
export const emailFolder = join(import.meta.dirname, "emails");

export default defineConfig({
  testDir: "tests",
  outputDir: "results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  globalTimeout: 12 * 60_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "phone",
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: [
    {
      command: "npm start --workspace backend",
      cwd: "..",
      // The emails become files, and the tests read the codes in them.
      env: { EMAIL_FOLDER: emailFolder },
      url: "http://localhost:3001/api/health",
      reuseExistingServer: !process.env.CI,
    },
    {
      // Sends /api to the backend, like the live site.
      command: `npm run preview --workspace frontend -- --port ${port} --strictPort`,
      cwd: "..",
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
