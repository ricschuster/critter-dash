import { expect, type Page, test } from "@playwright/test";
import { goalCoins } from "../../src/core/album";
import { CUPS } from "../../src/core/cups";
import type { Profile } from "../../src/core/profile";
import { newCritter } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import { quiet } from "./quietDay";
import { goAndWin } from "./winning";

const PHONE = { width: 390, height: 844 };
const SIDEWAYS = { width: 844, height: 390 };
const SMALL = { width: 360, height: 640 };

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

// Playwright waits for a button to hold still, which a pulsing one never does.
test.use({ contextOptions: { reducedMotion: "reduce" } });

async function onScreen(page: Page, id: string) {
  await page.waitForFunction((s) => window.__critterDash?.screen === s, id);
}

/** Waits for pictures and the 3D scene, then takes the shot. */
async function shot(page: Page, name: string) {
  await expect(page.locator(".cd-pic-wait")).toHaveCount(0);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `review-out/ui-${name}.png` });
}

/** Nothing sticks out of the screen, and all buttons are big enough. */
async function checkFit(page: Page) {
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    for (const b of document.querySelectorAll(".cd-app button")) {
      const r = b.getBoundingClientRect();
      const name = b.getAttribute("aria-label") ?? b.textContent;
      if (r.width < 47.5 || r.height < 47.5)
        out.push(`${name} is ${r.width} x ${r.height}`);
      if (r.left < 0 || r.right > innerWidth) out.push(`${name} sticks out`);
      // A list may scroll; anything else must fit in the height.
      const scrolls = b.closest(
        ".cd-gadget-list, .cd-results-body, .cd-players",
      );
      if (!scrolls && (r.top < 0 || r.bottom > innerHeight))
        out.push(`${name} is cut off`);
    }
    return out;
  });
  expect(bad).toEqual([]);
}

const saved = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("critter-dash-save") ?? "null"),
  );

test("a new player gets from the opening to the results", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize(PHONE);
  await page.goto(quiet("/?speed=12"));

  await onScreen(page, "players");
  await checkFit(page);
  await shot(page, "players-new");
  // A name is there already, another one a tap away, and no keyboard is up.
  const field = page.getByLabel("Name your critter");
  const given = await field.inputValue();
  expect(given).not.toBe("");
  await expect(field).not.toBeFocused();
  await expect(button(page, "Play")).toBeEnabled();
  await button(page, "Another name").click();
  await expect(field).not.toHaveValue(given);
  await expect(field).not.toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Pick your critter" }),
  ).toBeVisible();
  await field.fill("Mia");
  await button(page, "fox").click();
  await button(page, "Play").click();

  await onScreen(page, "home");
  await expect(page.getByRole("heading", { name: "Mia" })).toBeVisible();
  await checkFit(page);
  await shot(page, "home");
  // Nothing empty calls for a tap yet: only racing and training are there.
  for (const later of ["Gadgets", "Shop", "Boxes"])
    await expect(button(page, later)).toHaveCount(0);
  // Training is the first hint; its slot has a way back.
  await expect(button(page, "Train")).toHaveClass(/hint/);
  await button(page, "Train").click();
  await onScreen(page, "train");
  await button(page, "Back").click();
  // It goes on asking until a run is done; racing is never locked.
  await expect(button(page, "Train")).toHaveClass(/hint/);
  await button(page, "Next critter").click();
  await expect(page.getByRole("heading", { name: "Sky" })).toBeVisible();
  await button(page, "Rename Sky").click();
  await page.getByLabel("Name", { exact: true }).fill("Pip");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { name: "Pip" })).toBeVisible();

  await button(page, "Race").click();
  await onScreen(page, "cups");
  await checkFit(page);
  await shot(page, "cups");
  await button(page, "Next cup").click();
  await expect(button(page, /^Race 1/)).toBeDisabled();
  await button(page, "Cup before").click();
  await button(page, /^Race 1/).click();

  await onScreen(page, "setup");
  await expect(page.locator(".cd-good").first()).toBeVisible();
  await checkFit(page);
  await shot(page, "setup");
  await button(page, "Go!").click();

  await onScreen(page, "race");
  await page.waitForFunction(() => window.__critterDash?.phase === "racing");
  // Nothing is paid before the critter is home.
  expect((await saved(page)).profiles[0].racesRun).toBe(0);
  await page.screenshot({ path: "review-out/ui-race.png" });
  await page.waitForFunction(() => window.__critterDash?.phase === "finished");
  await onScreen(page, "results");
  await expect(page.locator(".cd-stage.shown canvas")).toHaveCount(1);
  await expect(page.locator(".cd-podium-view")).toHaveAccessibleName(
    /^1 .+, 2 .+, 3 .+$/,
  );
  await expect(page.locator(".cd-results.alone")).toHaveCount(0);
  await expect(page.getByText("Your first race!")).toBeVisible();
  await checkFit(page);
  await page.waitForTimeout(1500);
  await shot(page, "results");

  const after = (await saved(page)).profiles[0];
  expect(after.racesRun).toBe(1);
  expect(after.coins).toBeGreaterThan(0);
  await page.reload();
  await onScreen(page, "home");
  await expect(
    page.getByRole("status", { name: `${after.coins} coins` }),
  ).toBeVisible();
  expect((await saved(page)).profiles[0]).toEqual(after);
  expect(errors).toEqual([]);
});

test("two taps lead from the finish to the next setup", async ({ page }) => {
  test.setTimeout(90_000);
  await savedPlayers(page, [{ ...almostThere(), steps: [2, 0, 0, 0, 0, 0] }]);
  await page.setViewportSize(PHONE);
  await page.goto(quiet("/?speed=20"));
  await onScreen(page, "home");
  await button(page, "Race").click();
  await button(page, "Cups").click();
  await button(page, /^Race 3/).click();
  await button(page, "Go!").click();
  await page.waitForFunction(() => window.__critterDash?.phase === "racing");
  // From here at the usual speed, so that the podium takes its time.
  await page.evaluate(() => history.replaceState(history.state, "", "/"));
  await onScreen(page, "results");
  await expect(page.locator(".cd-results.alone")).toHaveCount(1);
  // The screen never fades in from nothing, not even once the podium is done.
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { __fades: seen });
    document.addEventListener("animationstart", (e) => {
      const at = e.target as HTMLElement;
      if (at.matches(".cd-results")) seen.push(e.animationName);
    });
  });
  await button(page, "Next race").click();
  await onScreen(page, "setup");

  // A tap anywhere else brings the card at once.
  await page.evaluate(() =>
    history.replaceState(history.state, "", "/?speed=20"),
  );
  await button(page, "Go!").click();
  await page.waitForFunction(() => window.__critterDash?.phase === "racing");
  await page.evaluate(() => history.replaceState(history.state, "", "/"));
  await onScreen(page, "results");
  await page.waitForTimeout(400);
  await page.mouse.click(195, 300);
  await expect(page.locator(".cd-results.alone")).toHaveCount(0);
  await page.waitForTimeout(100);
  expect(
    await page.evaluate(
      () => (window as unknown as { __fades: string[] }).__fades,
    ),
  ).toEqual([]);
  await onScreen(page, "results");
});

test("the first training run leads straight to the first race", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize(PHONE);
  await page.goto(quiet("/?speed=20&bot=decent"));
  await onScreen(page, "players");
  await button(page, "Play").click();
  /** What pulses; there must be just one. */
  const next = async (screen: string, name: RegExp) => {
    await onScreen(page, screen);
    const hint = page.locator(".cd-app .hint:visible, .cd-node.now button");
    await expect(hint).toHaveCount(1);
    await expect(hint).toHaveAccessibleName(name);
    await hint.click();
  };
  await next("home", /^Train$/);
  await next("train", /^(Run|Swim|Climb|Fly)$/);
  await expect(button(page, "Done")).toBeEnabled({ timeout: 60_000 });
  await next("train", /^Done$/);
  await next("home", /^Race$/);
  await next("cups", /^Race 1/);
  await next("setup", /^Go!$/);
  await onScreen(page, "race");
});

/** A strong player one race from winning the first cup, and a second player. */
function almostThere(): Profile {
  const mia = createProfile("Mia", "fox", "mia");
  return {
    ...mia,
    coins: 345,
    boxes: 2,
    racesRun: 9,
    steps: [4, 0, 0, 0, 0, 0],
    cosmetics: ["party-hat", "sunny"],
    critters: mia.critters.map((c) =>
      c.speciesId === "fox"
        ? {
            ...c,
            hat: "party-hat",
            stats: { run: 20, swim: 20, climb: 20, fly: 20 },
          }
        : c,
    ),
  };
}

async function savedPlayers(page: Page, players: Profile[]) {
  await page.addInitScript((profiles) => {
    if (localStorage.getItem("critter-dash-save")) return;
    localStorage.setItem(
      "critter-dash-save",
      JSON.stringify({ version: 1, profiles }),
    );
  }, players);
}

test("winning a cup brings a trophy and a new friend", async ({ page }) => {
  test.setTimeout(120_000);
  const players = [almostThere(), createProfile("Ben", "beaver", "ben")];
  await savedPlayers(page, players);
  await page.setViewportSize(PHONE);
  await page.goto(quiet("/?speed=20"));
  await onScreen(page, "players");
  await shot(page, "players");
  await button(page, /^Mia/).click();
  await onScreen(page, "home");
  await page.setViewportSize(SIDEWAYS);
  await checkFit(page);
  await shot(page, "home-landscape");
  await page.setViewportSize(SMALL);
  await checkFit(page);
  await shot(page, "home-small");

  await button(page, "Race").click();
  await button(page, "Cups").click();
  await onScreen(page, "cups");
  await checkFit(page);
  await shot(page, "cups-small");
  await page.setViewportSize(SIDEWAYS);
  await checkFit(page);
  await shot(page, "cups-landscape");
  await button(page, /^Race 5/).click();
  await onScreen(page, "setup");
  await checkFit(page);
  await shot(page, "setup-landscape");
  await page.setViewportSize(SMALL);
  await checkFit(page);
  await shot(page, "setup-small");
  await page.setViewportSize(PHONE);

  await goAndWin(page, almostThere(), { mode: "cup", cup: 0, race: 4 });
  await onScreen(page, "results");
  await shot(page, "cup-won");
  // A double tap still shows the new friend.
  await button(page, "Hooray!").dblclick();
  await expect(page.getByRole("heading", { name: "Ollie" })).toBeVisible();
  await shot(page, "new-friend");
  await checkFit(page);
  await button(page, "Rename").click();
  const friendName = page.getByLabel("Name", { exact: true });
  await expect(friendName).toHaveValue("Ollie");
  await friendName.fill("Bubbles");
  await button(page, "Hooray!").click();
  await checkFit(page);
  await page.setViewportSize(SIDEWAYS);
  await checkFit(page);
  await shot(page, "results-landscape");
  await page.setViewportSize(SMALL);
  await checkFit(page);
  await shot(page, "results-small");
  // The reasons go on below the edge, and a button says so and goes there.
  const gadgetRow = page.locator(".cd-why .gadget-row");
  await expect(gadgetRow).not.toBeInViewport({ ratio: 0.9 });
  await button(page, "More").click();
  await expect(gadgetRow).toBeInViewport({ ratio: 0.99 });
  await expect(button(page, "More")).toHaveCount(0);
  const mia = (await saved(page)).profiles[0];
  expect(mia.cup).toBe(1);
  expect(mia.critters).toHaveLength(4);
  expect(mia.critters.map((c: { name: string }) => c.name)).toContain(
    "Bubbles",
  );
  await button(page, "Next cup").click();
  await expect(
    page.getByRole("heading", { name: "Seashell Cup" }),
  ).toBeVisible();
});

test("the race waits while it asks, and leaving early costs nothing", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await savedPlayers(page, [almostThere()]);
  await page.setViewportSize(PHONE);
  await page.goto(quiet());
  await onScreen(page, "home");
  await button(page, "Race").click();
  await button(page, "Cups").click();
  await button(page, /^Race 5/).click();
  await button(page, "Go!").click();
  await page.waitForFunction(() => window.__critterDash?.phase === "countdown");
  await button(page, "Leave the race").click();
  // Longer than the countdown: the race waits for the answer.
  await page.waitForTimeout(6_000);
  expect(await page.evaluate(() => window.__critterDash?.phase)).toBe(
    "countdown",
  );
  await button(page, "Leave").click();
  await onScreen(page, "cups");
  const mia = (await saved(page)).profiles[0];
  expect([mia.racesRun, mia.coins - goalCoins(mia.album.earned)]).toEqual([
    9, 345,
  ]);
});

/** Everyone trained to the top, one race from winning the last cup. */
function lastRace(): Profile {
  const mia = createProfile("Mia", "fox", "mia");
  const friends = CUPS.flatMap((c) => c.prizeSpecies ?? []);
  return {
    ...mia,
    critters: [...mia.critters.map((c) => c.speciesId), ...friends].map((s) =>
      newCritter(s, 100),
    ),
    gadgets: { ...mia.gadgets, "cloud-whale": 6, "comet-carrot": 6 },
    cosmetics: ["crown"],
    cup: 5,
    steps: [5, 5, 5, 5, 5, 4],
    trophies: CUPS.slice(0, 5).map((c) => c.id),
    racesRun: 48,
    seenHints: ["train", "upgrade"],
  };
}

test("winning the last cup ends in a celebration", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await savedPlayers(page, [lastRace()]);
  await page.setViewportSize(PHONE);
  await page.goto(quiet("/?speed=20"));
  await onScreen(page, "home");
  await expect(page.locator(".cd-champion")).toHaveCount(0);
  await button(page, "Race").click();
  await button(page, "Cups").click();
  await button(page, /^Race 5/).click();
  await goAndWin(page, lastRace(), { mode: "cup", cup: 5, race: 4 });
  await onScreen(page, "results");
  await button(page, "Hooray!").click();

  await onScreen(page, "ending");
  await expect(
    page.getByRole("heading", { name: "You did it!" }),
  ).toBeVisible();
  await page.waitForTimeout(2500);
  await checkFit(page);
  await page.screenshot({ path: "review-out/final-ending-portrait.png" });
  await page.setViewportSize(SIDEWAYS);
  await page.waitForTimeout(1500);
  await checkFit(page);
  await page.screenshot({ path: "review-out/final-ending-landscape.png" });
  await page.setViewportSize(SMALL);
  await checkFit(page);
  await page.setViewportSize(PHONE);
  await button(page, "Hooray!").click();

  // Home keeps the golden acorn, and every race stays open.
  await onScreen(page, "home");
  await expect(page.locator(".cd-champion")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "review-out/final-home-champion.png" });
  await button(page, "Race").click();
  await button(page, "Cups").click();
  await onScreen(page, "cups");
  await expect(
    page.getByRole("heading", { name: "Starlight Cup" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "6 cups won" })).toBeVisible();
  for (let i = 1; i <= 5; i++)
    await expect(button(page, new RegExp(`^Race ${i}:`))).toBeEnabled();
  await page.screenshot({ path: "review-out/final-cups-champion.png" });
  await page.setViewportSize(SIDEWAYS);
  await checkFit(page);
  await page.screenshot({ path: "review-out/final-cups-landscape.png" });

  // The celebration comes once.
  await page.reload();
  await onScreen(page, "home");
  expect((await saved(page)).profiles[0].trophies).toContain("night");
  expect(errors).toEqual([]);
});

test("the celebration waits for a player who left before it", async ({
  page,
}) => {
  const mia = lastRace();
  await savedPlayers(page, [{ ...mia, steps: [5, 5, 5, 5, 5, 5] }]);
  await page.goto(quiet());
  await onScreen(page, "ending");
  await button(page, "Hooray!").click();
  await onScreen(page, "home");
});

test("after a lost race home asks for what the retry needs", async ({
  page,
}) => {
  const mia = createProfile("Mia", "fox", "mia");
  const lost: Profile = {
    ...mia,
    racesRun: 3,
    coins: 25,
    steps: [1, 0, 0, 0, 0, 0],
    practice: 2,
    seenHints: ["train", "upgrade"],
  };
  await savedPlayers(page, [lost]);
  await page.setViewportSize(PHONE);
  await page.goto(quiet());
  await onScreen(page, "home");
  await expect(button(page, "Train")).toHaveClass(/hint/);
  await expect(button(page, "Race")).not.toHaveClass(/hint/);
  await expect(page.locator(".cd-pic-wait")).toHaveCount(0);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "review-out/final-home-after-loss.png" });
  await button(page, "Train").click();
  // Duckpond Dash is running and swimming, and the fox swims badly.
  await expect(button(page, "Swim")).toHaveClass(/hint/);
  await expect(page.locator(".tr-flag")).toHaveCount(1);
  await expect(button(page, "Swim").locator(".tr-flag")).toBeVisible();
  const next = button(page, "Next race: Duckpond Dash");
  await expect(next).not.toHaveClass(/hint/);
  await expect(next.locator(".cd-terrain")).toHaveCount(2);
  await next.click();
  await onScreen(page, "setup");
});
