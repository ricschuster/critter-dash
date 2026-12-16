import { test } from "@playwright/test";
import { TRACKS } from "../../src/core/tracks";

test.describe("track review shots", () => {
  for (const t of TRACKS) {
    test(`${t.id} side`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/?track=${t.id}&cam=side`);
      await page.waitForFunction(() => window.__critterDash?.ready === true);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `review-out/track-${t.id}-side.png` });
    });
  }

  test("meadow-mix start", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/?track=meadow-mix&cam=start");
    await page.waitForFunction(() => window.__critterDash?.ready === true);
    await page.waitForTimeout(300);
    await page.screenshot({ path: "review-out/track-meadow-mix-start.png" });
  });
});
