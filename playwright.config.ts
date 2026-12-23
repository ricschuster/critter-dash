import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.DEV_PORT ?? 5173);

export default defineConfig({
  testDir: "tests/e2e",
  reporter: "list",
  // Software WebGL is slow on CI runners and busy machines.
  timeout: 120_000,
  expect: { timeout: 20_000 },
  // Lets CI split the tests evenly over its shards, not file by file.
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  // More games at once than this and the slow software WebGL runs out of time.
  workers: process.env.CI ? 2 : 3,
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx vite",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
});
