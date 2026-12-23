/** The festivals: tokens, presents, the page and its button at home. */
import { expect, type Page, test } from "@playwright/test";
import { newCritter, type Profile } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import { quiet } from "./quietDay";

const SIZES = [
  { width: 360, height: 640 },
  { width: 640, height: 360 },
  { width: 390, height: 844 },
];

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

// Playwright waits for a button to hold still, which a pulsing one never does.
test.use({
  contextOptions: { reducedMotion: "reduce" },
  viewport: { width: 390, height: 844 },
});

async function onScreen(page: Page, id: string) {
  await page.waitForFunction((s) => window.__critterDash?.screen === s, id);
}

const mia = async (page: Page): Promise<Profile> =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("critter-dash-save") ?? "null")
        .profiles[0],
  );

async function start(page: Page, url: string, over: Partial<Profile> = {}) {
  const p = createProfile("Mia", "fox", "mia");
  const player: Profile = {
    ...p,
    steps: [2, 0, 0, 0, 0, 0],
    racesRun: 4,
    seenHints: ["train", "upgrade"],
    critters: p.critters.map((c) => newCritter(c.speciesId, 16)),
    ...over,
  };
  await page.addInitScript((profile) => {
    if (localStorage.getItem("critter-dash-save")) return;
    localStorage.setItem(
      "critter-dash-save",
      JSON.stringify({ version: 1, profiles: [profile] }),
    );
  }, player);
  await page.goto(url);
  await onScreen(page, "home");
}

/** Nothing at the top of home lies over anything else there. */
async function homeIsClear(page: Page) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    // The bubble follows the visitor to its new place.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const boxes = [
            ...document.querySelectorAll(
              ".cd-home > .cd-top > *, .cd-home button, .cd-greeting span",
            ),
          ].map((el) => {
            const name = el.getAttribute("aria-label") ?? el.textContent;
            return { el, name, r: el.getBoundingClientRect() };
          });
          return boxes.flatMap(({ el, name, r }, i) =>
            boxes
              .slice(i + 1)
              .filter(
                (o) =>
                  !el.contains(o.el) &&
                  r.left < o.r.right &&
                  r.right > o.r.left &&
                  r.top < o.r.bottom &&
                  r.bottom > o.r.top,
              )
              .map((o) => `${name} and ${o.name}`),
          );
        }),
      )
      .toEqual([]);
  }
}

test("a race in a festival wins tokens and a present, and the page shows it", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // One token short, so that any place will do.
  const festival = { id: "winter", year: 2026, tokens: 2, given: 0 } as const;
  await start(page, "/?speed=25&date=2026-12-23", { festival });
  const festive = button(page, /^Winter Festival, /);
  await expect(festive).toHaveAccessibleName("Winter Festival, 2");
  await expect(festive.locator(".cd-badge")).toHaveCount(0);

  await button(page, "Race").click();
  await button(page, "Cups").click();
  await button(page, /^Race 1:/).click();
  // The rivals have their hats on before the race.
  await onScreen(page, "setup");
  await button(page, "Go!").click();
  await onScreen(page, "results");
  const line = page.locator(".cd-token-line");
  await expect(line).toHaveCount(1);
  const card = page.locator(".cd-present-card");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Santa Hat");
  const after = await mia(page);
  const won = (after.festival?.tokens ?? 0) - 2;
  expect([1, 2, 3]).toContain(won);
  await expect(line).toContainText(`+${won}`);
  expect(after.festival?.given).toBe(1);
  expect(after.cosmetics).toContain("santa-hat");

  await button(page, "Home").click();
  await onScreen(page, "home");
  await expect(festive).toHaveAccessibleName(
    `Winter Festival, ${2 + won}, 1 new`,
  );
  await expect(festive.locator(".cd-badge")).toHaveText("1");
  await festive.click();
  await onScreen(page, "festival");
  await expect(button(page, "Santa Hat, yours, new")).toBeVisible();
  await expect(page.locator(".cd-gift")).toHaveCount(9);
  await expect(page.locator(".cd-festival-next")).toContainText(
    `${6 - won} more`,
  );
  expect((await mia(page)).festival?.seen).toBe(1);
  await page.goBack();
  await onScreen(page, "home");
  await expect(festive).toHaveAccessibleName(`Winter Festival, ${2 + won}`);
  await expect(festive.locator(".cd-badge")).toHaveCount(0);

  // A present leads to where it is used.
  await festive.click();
  await button(page, "Santa Hat, yours").click();
  await onScreen(page, "shop");
  await expect(button(page, /^Santa Hat/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("between festivals the event page leads to the next one", async ({
  page,
}) => {
  await start(page, quiet());
  await expect(page.locator(".cd-festival-btn, .cd-greeting")).toHaveCount(0);
  await button(page, "Race").click();
  await button(page, "Special event").click();
  await onScreen(page, "event");
  await button(page, "Summer Festival in July").click();
  await onScreen(page, "festival");
  await expect(
    page.getByRole("heading", { name: "Summer Festival" }),
  ).toBeVisible();
  await expect(page.getByText("Starts on 1 July")).toBeVisible();
  await expect(page.locator(".cd-gift")).toHaveCount(4);
  await page.goBack();
  await onScreen(page, "event");
});

test("a new festival glows once, and the greeting covers nothing", async ({
  page,
}) => {
  // With the first cup won there is a visitor too.
  await start(page, "/?date=2026-12-25", {
    cup: 1,
    steps: [5, 2, 0, 0, 0, 0],
    trophies: ["meadow"],
    critters: ["fox", "otter"].map((id) => newCritter(id, 24)),
  });
  await expect(page.getByText("Merry Christmas!")).toBeVisible();
  const hint = page.locator(".cd-app .hint:visible");
  await expect(hint).toHaveCount(1);
  await expect(hint).toHaveAccessibleName(/^Winter Festival/);
  await expect(button(page, /is visiting/)).toBeVisible();
  await homeIsClear(page);
  await hint.click();
  await onScreen(page, "festival");
  await page.goBack();
  await onScreen(page, "home");
  await expect(hint).toHaveCount(1);
  await expect(hint).not.toHaveAccessibleName(/^Winter Festival/);
});

test("a training run pays a token, and the present is on its card", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const festival = { id: "winter", year: 2026, tokens: 14, given: 2 } as const;
  await start(page, "/?date=2026-12-23", { festival });
  await page.goto("/?date=2026-12-23&train=run&seed=7&bot=decent&speed=30");
  const end = page.locator(".tr-end");
  await expect(end.locator(".cd-token-line")).toContainText("+1", {
    timeout: 90_000,
  });
  await expect(end.locator(".cd-present-card")).toContainText("A new friend!");
  for (const size of SIZES) {
    await page.setViewportSize(size);
    // The whole card, with its buttons.
    await expect(end).toBeInViewport({ ratio: 1 });
  }
});
