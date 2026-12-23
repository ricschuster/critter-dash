import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    // Some tests simulate thousands of races: slow on a busy machine or in CI.
    testTimeout: 30_000,
  },
});
