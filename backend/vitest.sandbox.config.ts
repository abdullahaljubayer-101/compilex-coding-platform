import { existsSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vitest/config";

// Made by `npx vercel env pull`. It holds a key for the sandboxes of the project that works for 12 hours.
const keys = join(import.meta.dirname, "../.env.local");
if (existsSync(keys)) process.loadEnvFile(keys);

/** Tests that use the real Vercel Sandbox. They never run with the others, because they use up a part of the free amount. */
export default defineConfig({
  test: {
    include: ["tests/live/**/*.live.ts"],
    // Prints at the end what the tests have used and measured.
    globalSetup: ["tests/live/report.ts"],
    // Vercel starts only 20 new machines a minute, so most of the time the tests wait for their turn.
    testTimeout: 15 * 60_000,
    maxConcurrency: 200,
    // Otherwise two files together would ask for more machines than Vercel starts.
    fileParallelism: false,
  },
});
