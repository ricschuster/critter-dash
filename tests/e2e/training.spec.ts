import { expect, type Page, test } from "@playwright/test";
import { quiet } from "./quietDay";

const SKILLS = ["run", "swim", "climb", "fly"] as const;

// Playwright waits for a button to hold still, which a pulsing one never does.
test.use({
  viewport: { width: 390, height: 844 },
  contextOptions: { reducedMotion: "reduce" },
});

const profile = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("critter-dash-save") ?? "null")
        ?.profiles[0],
  );

for (const skill of SKILLS)
  test(`training ${skill} makes the critter better`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // The bot plays in fixed steps, so a faster clock only draws fewer frames.
    await page.goto(quiet(`/?train=${skill}&seed=7&bot=decent&speed=30`));
    await page.locator(".tr-stage canvas").waitFor();
    const before = await profile(page);
    const again = page.getByRole("button", { name: "Again" });
    await expect(again).toBeEnabled({ timeout: 90_000 });

    const after = await profile(page);
    const stat = (p: typeof after) =>
      p.critters.find(
        (c: { speciesId: string }) => c.speciesId === p.activeCritter,
      ).stats[skill];
    // Two or three stars, each run paid once.
    expect(stat(after) - stat(before)).toBeGreaterThanOrEqual(3);
    expect(stat(after) - stat(before)).toBeLessThanOrEqual(5);
    await expect(page.locator(".tr-plus")).toHaveText(
      `+${stat(after) - stat(before)}`,
    );

    // The tiles show it, also after a reload.
    await page.getByRole("button", { name: "Done" }).click();
    const bar = page.getByRole("img", { name: new RegExp(`${skill} `, "i") });
    await expect(bar).toHaveAccessibleName(
      new RegExp(` ${stat(after)} of 20$`),
    );
    await page.goto(quiet());
    await page.waitForFunction(() => window.__critterDash?.screen === "home");
    expect(await profile(page)).toEqual(after);
    expect(errors).toEqual([]);
  });

test("the finger that moved last steers, and leaving costs nothing", async ({
  page,
}) => {
  await page.goto(quiet());
  await page.getByLabel("Name your critter").fill("Mia");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Train", exact: true }).click();
  await page.screenshot({ path: "review-out/train-menu.png" });
  const before = await profile(page);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.locator(".tr-hand")).toBeVisible();

  const x = () =>
    page.evaluate(
      () =>
        (window as unknown as { __training: { run: { targetX: number } } })
          .__training.run.targetX,
    );
  const touch = (type: string, id: number, clientX: number) =>
    page.locator(".tr-stage canvas").dispatchEvent(type, {
      pointerId: id,
      pointerType: "touch",
      clientX,
      clientY: 600,
      bubbles: true,
    });
  await touch("pointerdown", 1, 200);
  await touch("pointermove", 1, 239);
  // 39 of 390 pixels is a quarter of the way across 8 m.
  await expect.poll(x).toBeCloseTo(2, 1);
  // The first finger rests now, and trembles; a second one steers back.
  await touch("pointerdown", 2, 100);
  await touch("pointermove", 1, 242);
  await touch("pointermove", 2, 61);
  await expect.poll(x).toBeCloseTo(0, 1);
  await expect(page.locator(".tr-hand")).toHaveCount(0);

  // The phone's back button leaves a run for the tiles.
  await page.goBack();
  await expect(page.locator(".tr-tiles")).toBeVisible();
  const after = await profile(page);
  expect(after.critters).toEqual(before.critters);
  expect(after.seenHints).toContain("train-run");
});

test("a hidden page pauses the run and counts down again", async ({ page }) => {
  test.setTimeout(60_000);
  // Small, so that slow test machines draw it fast enough.
  await page.setViewportSize({ width: 270, height: 480 });
  await page.goto(quiet("/?train=run&seed=7&speed=3"));
  const distance = () =>
    page.evaluate(
      () =>
        (window as unknown as { __training?: { run: { distance: number } } })
          .__training?.run.distance ?? 0,
    );
  const hide = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => h,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await expect.poll(distance, { timeout: 20_000 }).toBeGreaterThan(8);
  await hide(true);
  const left = await distance();
  await page.waitForTimeout(500);
  expect(await distance()).toBe(left);
  await hide(false);
  await expect(page.locator(".tr-count")).toHaveText(/[321]/);
  expect(await distance()).toBe(left);
  await expect.poll(distance, { timeout: 20_000 }).toBeGreaterThan(left + 2);
});
