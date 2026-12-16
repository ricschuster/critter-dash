import { expect, test } from "@playwright/test";

test("scaffold renders and the tap flow starts a race", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?fps");
  await page.waitForFunction(() => window.__critterDash?.ready === true);
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByText("Critter Dash", { exact: true })).toBeVisible();
  await expect(page.getByText("Tap to race", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.__critterDash?.phase)).toBe(
    "waiting",
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: "review-out/scaffold.png" });
  await page.getByText("Tap to race", { exact: true }).click();
  await page.waitForFunction(() => window.__critterDash?.phase === "racing");
});
