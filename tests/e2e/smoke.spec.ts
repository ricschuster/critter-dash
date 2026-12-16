import { expect, test } from "@playwright/test";

test("scaffold renders", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?fps");
  await page.waitForFunction(() => window.__critterDash?.ready === true);
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByText("Critter Dash", { exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "review-out/scaffold.png" });
});
