import { expect, test } from "@playwright/test";

test("scaffold renders and the menu starts a race", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/?test&fps");
  await page.waitForFunction(() => window.__critterDash?.ready === true);
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByText("Critter Dash", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Race" })).toBeVisible();
  expect(await page.evaluate(() => window.__critterDash?.phase)).toBe("menu");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "review-out/scaffold.png" });
  await page.getByRole("button", { name: "Race" }).click();
  await page.waitForFunction(() => window.__critterDash?.phase === "countdown");
});
