/** Best friends and records: earned in races and runs, and shown. */
import { expect, type Page, test } from "@playwright/test";
import { CUPS } from "../../src/core/cups";
import { LEVEL_FROM } from "../../src/core/friendship";
import type { Profile } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import { quiet } from "./quietDay";

const SIZES = [
  ["", { width: 390, height: 844 }],
  ["-small", { width: 360, height: 640 }],
  ["-landscape", { width: 844, height: 390 }],
] as const;

test.use({ contextOptions: { reducedMotion: "reduce" } });

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

const onScreen = (page: Page, id: string) =>
  page.waitForFunction((s) => window.__critterDash?.screen === s, id);

const saved = (page: Page): Promise<Profile> =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("critter-dash-save") ?? "null")
        .profiles[0],
  );

/** Mia, whose fox has so many points of friendship. */
async function start(page: Page, points: number, over: Partial<Profile> = {}) {
  const p = createProfile("Mia", "fox", "mia");
  const mia: Profile = {
    ...p,
    steps: [1, 0, 0, 0, 0, 0],
    racesRun: 1,
    critters: p.critters.map((c) => ({ ...c, friendship: points })),
    ...over,
  };
  await page.addInitScript((profile) => {
    if (localStorage.getItem("critter-dash-save")) return;
    localStorage.setItem(
      "critter-dash-save",
      JSON.stringify({ version: 1, profiles: [profile] }),
    );
  }, mia);
  await page.goto(quiet("/?speed=20&bot=decent"));
  await onScreen(page, "home");
}

/** The note is on the screen, in full, both ways up. */
async function shots(page: Page, name: string, text: string) {
  for (const [size, viewport] of SIZES) {
    await page.setViewportSize(viewport);
    const note = page.getByText(text);
    await expect(note).toBeInViewport({ ratio: 1 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `review-out/friendship-${name}${size}.png` });
  }
}

test("a race brings a new look and a new record", async ({ page }) => {
  test.setTimeout(90_000);
  const track = CUPS[0]?.races[0]?.track.id ?? "";
  await start(page, (LEVEL_FROM[2] ?? 0) - 1, { records: { [track]: 99 } });
  await button(page, "Race").click();
  await button(page, "Cups").click();
  await button(page, /^Race 1:/).click();
  await expect(page.getByText("Best 99.0")).toBeVisible();
  await button(page, "Go!").click();
  await onScreen(page, "results");
  await shots(page, "results", "Sparkle trail!");
  await expect(page.getByText("New record!")).toBeVisible();
  const { records } = await saved(page);
  expect(records[track]).toBeLessThan(99);
});

test("a training run brings the golden name", async ({ page }) => {
  test.setTimeout(90_000);
  await start(page, (LEVEL_FROM[9] ?? 0) - 1);
  await expect(page.locator(".cd-gold-name")).toHaveCount(0);
  await button(page, "Train").click();
  await button(page, "Run").click();
  await expect(button(page, "Done")).toBeEnabled({ timeout: 60_000 });
  await shots(page, "training", "Golden name!");
  await button(page, "Done").click();
  await button(page, "Back").click();
  await onScreen(page, "home");
  await expect(page.locator(".cd-gold-name")).toContainText("Mia");
});

test("a look comes off and goes on again", async ({ page }) => {
  await start(page, LEVEL_FROM[5] ?? 0);
  await button(page, /^Album/).click();
  await page
    .getByRole("tab", { name: /^Friends/ })
    .first()
    .click();
  await page.locator("[data-friend=fox]").click();
  await expect(
    page.getByRole("group", { name: "Friends level 6" }),
  ).toBeVisible();
  const pattern = button(page, "Fancy pattern");
  await expect(pattern).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Golden name: level 10")).toBeDisabled();
  await pattern.click();
  await expect(pattern).toHaveAttribute("aria-pressed", "false");
  expect(
    (await saved(page)).critters.find((c) => c.speciesId === "fox")?.hidden,
  ).toEqual(["pattern"]);
  await pattern.click();
  await expect(pattern).toHaveAttribute("aria-pressed", "true");
});
