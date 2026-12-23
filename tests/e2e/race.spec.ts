import { expect, type Page, test } from "@playwright/test";
import { newCritter } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import { quiet } from "./quietDay";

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
    // Five full page loads, slow where WebGL runs in software.
    test.setTimeout(60_000);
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

test.describe("results", () => {
  for (const [name, w, h] of [
    ["landscape", 1280, 720],
    ["portrait", 390, 844],
  ] as const) {
    test(`results ${name}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/?auto&seed=7&results");
      await page.waitForFunction(
        () => window.__critterDash?.phase === "results",
      );
      await expect(page.locator(".podium .step")).toHaveCount(3);
      await expect(page.locator(".places li")).toHaveCount(6);
      const rows = page.locator(".why-row");
      // Meadow Mix has four terrains, plus the gadget row.
      await expect(rows).toHaveCount(5);
      await expect(page.locator(".seed-small")).toContainText("seed 7");
      await expect(page.locator(".secs")).toHaveCount(0);
      await rows.first().click();
      await expect(page.locator(".secs")).toHaveCount(1);
      await rows.first().click();
      await expect(page.locator(".secs")).toHaveCount(0);
      await rows.first().click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: `review-out/results-${name}.png` });
    });
  }
});

test("menu picks a track and critter, then races", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?test");
  await page.waitForFunction(() => window.__critterDash?.ready === true);
  await expect(page.locator(".critter-card")).toHaveCount(6);
  await page.getByRole("button", { name: /Splash Run/ }).click();
  await page.getByRole("button", { name: /Sky/ }).click();
  await page.getByRole("button", { name: /Gadget on/ }).click();
  await expect(page.locator("canvas")).toHaveCount(1);
  expect(page.url()).toContain("track=splash-run");
  expect(page.url()).toContain("critter=sky");
  expect(page.url()).toContain("gadget=0");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "review-out/menu-portrait.png" });
  await page.getByRole("button", { name: "Race", exact: true }).click();
  await page.waitForFunction(() => window.__critterDash?.phase === "countdown");
});

/** The real game, a race of the first cup under way. */
async function raceNow(page: Page, racesRun: number, speed = 1) {
  const p = createProfile("Mia", "fox", "mia");
  const mia = {
    ...p,
    racesRun,
    seenHints: ["train", "upgrade"],
    critters: p.critters.map((c) => newCritter(c.speciesId, 14)),
  };
  await page.addInitScript((profile) => {
    localStorage.setItem(
      "critter-dash-save",
      JSON.stringify({ version: 1, profiles: [profile] }),
    );
  }, mia);
  await page.goto(quiet(`/?speed=${speed}`));
  await page.waitForFunction(() => window.__critterDash?.screen === "home");
  // The next step always pulses, so it never stands still.
  const now = { force: true };
  await page.getByRole("button", { name: "Race", exact: true }).click(now);
  await page.getByRole("button", { name: /^Race 1:/ }).click(now);
  await page.getByRole("button", { name: "Go!", exact: true }).click(now);
  await page.waitForFunction(() => window.__critterDash?.phase === "racing");
}

/** Taps with several fingers at once, faster than a test can click. */
const mash = (page: Page, taps: number) =>
  page.evaluate(async (n) => {
    const layer = document.querySelector(".cheer") as HTMLElement;
    for (let i = 0; i < n; i++) {
      layer.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          pointerId: 1 + (i % 4),
          pointerType: "touch",
          clientX: 120 + 40 * (i % 4),
          clientY: 380 + 30 * (i % 3),
        }),
      );
      await new Promise((r) => setTimeout(r, 30));
    }
  }, taps);

test("cheering fills the meter, and a full one is a dash", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await raceNow(page, 0);
  const meter = page.locator(".cheer-meter");
  await expect(meter).toHaveAttribute("data-left", "3");
  await expect(page.locator(".cheer-hint b")).toBeVisible();
  await expect(page.locator(".gap-chip")).toBeVisible();

  // The buttons do their own work and do not cheer.
  await page.getByRole("button", { name: "Sound" }).click();
  await page.getByRole("button", { name: "Leave the race" }).click();
  await page.keyboard.press("Space");
  await expect(page.locator(".cheer-pop")).toHaveCount(0);
  await page.getByRole("button", { name: "Keep racing" }).click();
  await expect(page.locator(".cheer-hint b")).toBeVisible();

  await mash(page, 5);
  await expect(page.locator(".cheer-pop").first()).toBeVisible();
  await expect(page.locator(".cheer-hint")).toHaveCount(0);
  await expect(meter).toHaveAttribute("data-left", "3");
  await mash(page, 4);
  await expect(meter).toHaveAttribute("data-left", "2");
  await expect(page.locator(".cheer-burst")).toHaveCount(1);
  await page.screenshot({ path: "review-out/race-cheer.png" });

  // At once again: too soon, whatever the fingers do.
  await mash(page, 12);
  await expect(meter).toHaveAttribute("data-left", "2");
});

test("dashes count in the results", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await raceNow(page, 3, 2);
  await expect(page.locator(".cheer-meter")).toBeVisible();
  await expect(page.locator(".cheer-hint")).toHaveCount(0);
  // The space bar cheers too.
  await page.evaluate(() => {
    for (let i = 0; i < 9; i++)
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { key: " ", bubbles: true }),
      );
  });
  await expect(page.locator(".cheer-meter")).toHaveAttribute("data-left", "2");
  await page.waitForFunction(() => window.__critterDash?.screen === "results");
  await expect(page.locator('[data-terrain="cheer"]')).toBeAttached();
});
