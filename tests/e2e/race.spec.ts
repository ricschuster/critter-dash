import { expect, test } from "@playwright/test";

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
  await expect(page.locator(".hud .place")).toBeVisible();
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

test("countdown shot", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?auto&seed=7");
  await page.waitForFunction(() => window.__critterDash?.phase === "countdown");
  // 1.5 s fly-over, then "3", "2", "1": 2.2 s lands on "2".
  await page.waitForTimeout(2200);
  await page.screenshot({ path: "review-out/race-countdown.png" });
});

test("sound button mute persists across a reload", async ({ page }) => {
  await page.goto("/?auto&seed=7&at=11");
  const button = page.getByRole("button", { name: "Sound" });
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("button", { name: "Sound" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Sound" }).click();
});
