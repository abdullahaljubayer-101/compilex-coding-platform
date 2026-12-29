import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Starting a fresh database takes a few seconds on a busy computer.
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
