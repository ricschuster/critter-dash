/** The race modes in the real game: each opened, raced and paid. */
import { expect, type Page, test } from "@playwright/test";
import { settle, settleFamily } from "../../src/core/modes";
import { emptyModes, type ModesState } from "../../src/core/modes/state";
import { newCritter, type Profile } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import type { Terrain } from "../../src/core/types";

const PHONE = { width: 390, height: 844 };
const SMALL = { width: 360, height: 640 };
const SIDEWAYS = { width: 844, height: 390 };

test.use({ contextOptions: { reducedMotion: "reduce" }, viewport: PHONE });

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

const onScreen = (page: Page, id: string) =>
  page.waitForFunction((s) => window.__critterDash?.screen === s, id);

const saved = (page: Page): Promise<Profile[]> =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("critter-dash-save") ?? "null").profiles,
  );

/** Cup 1 is won and one more race cleared: every mode is open. */
function mia(modes: Partial<ModesState> = {}): Profile {
  const p = createProfile("Mia", "fox", "mia");
  const friends = [...p.critters.map((c) => c.speciesId), "otter"];
  return {
    ...p,
    cup: 1,
    steps: [5, 1, 0, 0, 0, 0],
    racesRun: 8,
    trophies: ["meadow"],
    seenHints: ["train", "upgrade"],
    critters: friends.map((s) => newCritter(s, 30)),
    modes: { ...emptyModes(), ...modes },
  };
}
const ben = () => createProfile("Ben", "beaver", "ben");

async function start(page: Page, players: Profile[]) {
  await page.addInitScript((profiles) => {
    if (localStorage.getItem("critter-dash-save")) return;
    localStorage.setItem(
      "critter-dash-save",
      JSON.stringify({ version: 1, profiles }),
    );
  }, players);
  await page.goto("/?speed=25");
  if (players.length > 1) {
    await onScreen(page, "players");
    await button(page, /^Mia/).click();
  }
  await onScreen(page, "home");
}

/** Buttons are big enough, and only lists may go past the edge. */
async function checkFit(page: Page) {
  for (const size of [SMALL, SIDEWAYS, PHONE]) {
    await page.setViewportSize(size);
    const bad = await page.evaluate(() => {
      const box = document.querySelector(".cd-modal, .cd-app");
      const all = box?.closest(".cd-app")?.querySelectorAll("button") ?? [];
      return [...all].flatMap((b) => {
        const r = b.getBoundingClientRect();
        const name = b.getAttribute("aria-label") ?? b.textContent;
        const inList = b.closest(
          ".cd-gadget-list, .cd-results-body, .cd-family, .cd-picker-list, .cd-medal-grid",
        );
        const small = r.width < 47.5 || r.height < 47.5;
        const out =
          r.left < 0 ||
          r.right > innerWidth ||
          (!inList && (r.top < 0 || r.bottom > innerHeight));
        return small || out ? [`${name}: ${r.width} x ${r.height}`] : [];
      });
    });
    expect(bad).toEqual([]);
  }
}

/** Races from the setup; gives the places by lane and the skill that lost. */
async function race(page: Page) {
  await button(page, "Go!").click();
  await onScreen(page, "results");
  const places = await page.locator(".cd-places li").evaluateAll((rows) =>
    rows.map((li) => ({
      name: li.querySelector(".cd-place-name")?.textContent ?? "",
      lane: Number((li as HTMLElement).dataset.lane),
      place: Number(li.querySelector("b")?.textContent),
    })),
  );
  const row = page.locator(".cd-why .why-row:has(.train)");
  const lost = (await row.count())
    ? ((await row.getAttribute("data-terrain")) as Terrain)
    : undefined;
  return { places, place: places.find((p) => p.lane === 3)?.place ?? 0, lost };
}

test("a new player goes straight to the cups", async ({ page }) => {
  await start(page, [ben()]);
  await button(page, "Race").click();
  await onScreen(page, "cups");
  await page.goBack();
  await onScreen(page, "home");
});

test("locked modes say what opens them", async ({ page }) => {
  await start(page, [{ ...ben(), steps: [1, 0, 0, 0, 0, 0], racesRun: 1 }]);
  await button(page, "Race").click();
  await onScreen(page, "races");
  await expect(button(page, "Cups")).toBeEnabled();
  await expect(button(page, "Wild Race")).toContainText("New");
  for (const name of [
    "Skill Trails: Clear two cup races",
    "Relay: Win the Meadow Cup",
    "Family Race: Add a second player",
  ])
    await expect(button(page, name)).toBeDisabled();
  await checkFit(page);
  await button(page, "Wild Race").click();
  await onScreen(page, "setup");
  await page.goBack();
  await expect(button(page, "Wild Race")).not.toContainText("New");
});

test("a wild race: new tracks, a streak, and on", async ({ page }) => {
  const before = mia({ streak: 2, bestStreak: 2 });
  await start(page, [before]);
  await button(page, "Race").click();
  await button(page, "Wild Race").click();
  await expect(page.getByRole("img", { name: /^Streak 2/ })).toBeVisible();
  await checkFit(page);
  const strip = page.locator(".cd-strip");
  const first = await strip.innerHTML();
  await button(page, "New track").click();
  await expect.poll(() => strip.innerHTML()).not.toBe(first);

  const { place, lost } = await race(page);
  const due = settle(before, { mode: "wild", seed: 1 }, place, lost);
  const [after] = await saved(page);
  expect(after?.modes).toEqual(due.profile.modes);
  expect([after?.coins, after?.boxes, after?.racesRun]).toEqual([
    due.coins,
    due.boxes,
    9,
  ]);
  await checkFit(page);
  await button(page, "Race on").click();
  await onScreen(page, "setup");
  // Left early, the streak stays.
  await button(page, "Go!").click();
  // At this speed the race is over soon, so the page itself taps.
  await page.waitForFunction(() => {
    const all = [...document.querySelectorAll<HTMLElement>(".cd-race button")];
    const leave = all.find((b) => b.textContent === "Leave");
    (leave ?? all.find((b) => b.ariaLabel === "Leave the race"))?.click();
    return leave !== undefined;
  });
  await onScreen(page, "setup");
  const [left] = await saved(page);
  expect({ ...left, lastGadget: null }).toEqual({ ...after, lastGadget: null });
  await page.goBack();
  await onScreen(page, "races");
  await page.goBack();
  await onScreen(page, "home");
});

test("the sixth trail gold brings Hazel", async ({ page }) => {
  const trails = {
    ...emptyModes().trails,
    swim: [3, 3, 0, 0, 0, 0] as (0 | 3)[],
    climb: [3, 3, 0, 0, 0, 0] as (0 | 3)[],
    fly: [3, 0, 0, 0, 0, 0] as (0 | 3)[],
  };
  const before = mia({ trails });
  await start(page, [before]);
  await button(page, "Race").click();
  await button(page, "Skill Trails").click();
  await onScreen(page, "trails");
  await expect(page.getByRole("img", { name: "5 of 6 golds" })).toBeVisible();
  await expect(button(page, /^Race 3:/)).toBeDisabled();
  await checkFit(page);
  await page.getByRole("tab", { name: "Climb" }).click();
  await page.getByRole("tab", { name: "Run" }).click();
  await button(page, /^Race 1:/).click();
  await checkFit(page);

  // All skills are far over this race's ceiling.
  const { place, lost } = await race(page);
  const ref = { mode: "trail", terrain: "run", step: 0 } as const;
  const due = settle(before, ref, place, lost);
  expect(due.newSpecies).toBe("hedgehog");
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Hazel");
  await button(page, "Hooray!").click();
  await expect(page.getByText("New best!")).toBeVisible();
  const [after] = await saved(page);
  expect(after?.modes.trails.run[0]).toBe(3);
  expect(after?.critters.map((c) => c.speciesId)).toContain("hedgehog");
  expect([after?.coins, after?.boxes]).toEqual([due.coins, due.boxes]);
  await checkFit(page);
  await page.goBack();
  await onScreen(page, "trails");
  await expect(page.getByText("Hazel is here!")).toBeVisible();
  await page.goBack();
  await onScreen(page, "races");
});

test("a relay with a team picked by hand", async ({ page }) => {
  const before = mia();
  await start(page, [before]);
  await button(page, "Race").click();
  await button(page, "Relay").click();
  await onScreen(page, "relays");
  await expect(button(page, /^Race 2:/)).toBeDisabled();
  await checkFit(page);
  await button(page, /^Race 1:/).click();
  await expect(button(page, "Best team")).toHaveCount(0);
  const swimmer = await button(page, /^Swim: /).getAttribute("aria-label");
  await button(page, /^Swim: /).click();
  await checkFit(page);
  // Back closes the question only.
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button(page, /^Swim: /).click();
  await page.locator(".cd-picker-list button:not(.on)").first().click();
  expect(await button(page, /^Swim: /).getAttribute("aria-label")).not.toBe(
    swimmer,
  );
  const team = (await saved(page))[0]?.modes.relayTeam;
  expect(new Set(Object.values(team ?? {})).size).toBe(4);
  await expect(button(page, "Best team")).toBeVisible();
  await checkFit(page);

  const { place } = await race(page);
  const due = settle(before, { mode: "relay", step: 0 }, place);
  const [after] = await saved(page);
  expect(after?.modes.relays).toEqual(due.profile.modes.relays);
  expect(after?.coins).toBe(due.coins);
  await checkFit(page);
  // The tip names a friend, and makes them the one who trains.
  const tip = button(page, /^Train /);
  const name = (await tip.getAttribute("aria-label"))?.match(/^Train (.+):/);
  await tip.click();
  await onScreen(page, "train");
  const [now] = await saved(page);
  const active = now?.critters.find((c) => c.speciesId === now.activeCritter);
  expect(active?.name).toBe(name?.[1]);
});

test("a family race pays everyone in it", async ({ page }) => {
  const players = [mia(), ben(), createProfile("Ada", "beaver", "ada")];
  await start(page, players);
  await button(page, "Race").click();
  await button(page, "Family Race").click();
  await onScreen(page, "setup");
  await checkFit(page);
  await button(page, "Ada").click();
  await button(page, "Ben").click();
  await expect(button(page, "Pick 2")).toBeDisabled();
  await button(page, "Ben").click();
  await page.getByRole("switch", { name: /Fair race/ }).click();
  await button(page, "Gadget of Ben").click();
  await page.getByRole("button", { name: /Leaf Kite/ }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const { places } = await race(page);
  const placeOf = (name: string) =>
    places.find((p) => p.name === name)?.place ?? 0;
  const due = settleFamily(
    players,
    {
      mode: "family",
      seed: 1,
      fair: false,
      players: ["mia", "ben"].map((profileId) => ({
        profileId,
        gadgetId: null,
      })),
    },
    { mia: placeOf("Mia"), ben: placeOf("Ben") },
  );
  const after = await saved(page);
  const paid = (all: Profile[]) =>
    all.map((p) => [p.coins, p.racesRun, p.modes.familyWins]);
  expect(paid(after)).toEqual(paid(due.profiles));
  await checkFit(page);
  await button(page, "Again!").click();
  await onScreen(page, "setup");
  await expect(button(page, "Ada")).toHaveAttribute("aria-pressed", "false");
  await page.goBack();
  await onScreen(page, "races");
});
