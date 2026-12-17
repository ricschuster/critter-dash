import { test } from "@playwright/test";

// Meadow Mix, seed 7, Bodo: 1 run, 7 pool, 11 wall, 13 gap, 26 near the finish.
const LANDSCAPE = [1, 7, 11, 13, 26];
const PORTRAIT = [1, 11];

async function shot(
  page: import("@playwright/test").Page,
  t: number,
  file: string,
) {
  await page.goto(`/?auto&seed=7&at=${t}`);
  await page.waitForFunction(() => window.__critterDash?.phase === "racing");
  await page.waitForTimeout(600);
  await page.screenshot({ path: file });
}

test.describe("race review shots", () => {
  test("landscape", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const t of LANDSCAPE) await shot(page, t, `review-out/race-${t}.png`);
  });
  test("portrait", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const t of PORTRAIT)
      await shot(page, t, `review-out/race-portrait-${t}.png`);
  });
});

// From planCuts for seed 7 (Meadow Mix, Bodo): gadget close-up 4.41 to 6.41 s,
// finish shot 23.35 to 27.85 s. Hard-coded; update if the sim or plan changes.
test("cut shots", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await shot(page, 5.4, "review-out/race-gadget.png");
  await shot(page, 25.5, "review-out/race-finish.png");
});

test("countdown shot", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?auto&seed=7");
  await page.waitForFunction(() => window.__critterDash?.phase === "countdown");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "review-out/race-countdown.png" });
});
