/** The race modes in the real game: each opened, raced and paid. */
import { expect, type Page, test } from "@playwright/test";
import { goalCoins } from "../../src/core/album";
import { settle, settleFamily } from "../../src/core/modes";
import { emptyModes, type ModesState } from "../../src/core/modes/state";
import { newCritter, type Profile } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import { dayFrom, weekOf } from "../../src/core/season";
import { quiet } from "./quietDay";
import { goAndWin } from "./winning";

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

async function start(page: Page, players: Profile[], speed = 25) {
  await page.addInitScript((profiles) => {
    if (localStorage.getItem("critter-dash-save")) return;
    localStorage.setItem(
      "critter-dash-save",
      JSON.stringify({ version: 1, profiles }),
    );
  }, players);
  await page.goto(quiet(`/?speed=${speed}`));
  if (players.length > 1) {
    await onScreen(page, "players");
    await button(page, /^Mia/).click();
  }
  await onScreen(page, "home");
}

/** Coins without what the stickers paid. */
const coinsOf = (p: Profile): number => p.coins - goalCoins(p.album.earned);

/** Buttons are big enough, and only lists may go past the edge. */
async function checkFit(page: Page) {
  for (const size of [SMALL, SIDEWAYS, PHONE]) {
    await page.setViewportSize(size);
    // A window that has only just opened is still growing.
    const bad = () =>
      page.evaluate(() => {
        const box = document.querySelector(".cd-modal, .cd-app");
        const all = box?.closest(".cd-app")?.querySelectorAll("button") ?? [];
        return [...all].flatMap((b) => {
          const r = b.getBoundingClientRect();
          const name = b.getAttribute("aria-label") ?? b.textContent;
          const inList = b.closest(
            ".cd-gadget-list, .cd-results-body, .cd-family, .cd-picker-list, .cd-medal-grid, .cd-modes, .cd-event-body",
          );
          const small = r.width < 47.5 || r.height < 47.5;
          const out =
            r.left < 0 ||
            r.right > innerWidth ||
            (!inList && (r.top < 0 || r.bottom > innerHeight));
          return small || out ? [`${name}: ${r.width} x ${r.height}`] : [];
        });
      });
    await expect.poll(bad).toEqual([]);
  }
}

/** Races from the setup; gives the places by lane. */
async function race(page: Page) {
  await button(page, "Go!").click();
  return raceResults(page);
}

async function raceResults(page: Page) {
  await onScreen(page, "results");
  const places = await page.locator(".cd-places li").evaluateAll((rows) =>
    rows.map((li) => ({
      name: li.querySelector(".cd-place-name")?.textContent ?? "",
      lane: Number((li as HTMLElement).dataset.lane),
      place: Number(li.querySelector("b")?.textContent),
    })),
  );
  return { places, place: places.find((p) => p.lane === 3)?.place ?? 0 };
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
    "Star Cups: Win all six cups",
  ])
    await expect(button(page, name)).toBeDisabled();
  await checkFit(page);
  await button(page, "Wild Race").click();
  await onScreen(page, "setup");
  await page.goBack();
  await expect(button(page, "Wild Race")).not.toContainText("New");
});

test("the race menu is readable on a sideways phone", async ({ page }) => {
  const trails = {
    ...emptyModes().trails,
    run: [3, 2, 1, 0, 0, 0] as (0 | 3)[],
  };
  await page.setViewportSize({ width: 640, height: 360 });
  const p = mia({ trails, bestStreak: 128, familyWins: 999 });
  // Such a streak has long brought the cougar.
  p.critters.push(newCritter("cougar", 30));
  await start(page, [p, ben()]);
  await button(page, "Race").click();
  await onScreen(page, "races");
  await expect(page.locator(".cd-modes .cd-new-mark").nth(3)).toBeVisible();
  const bad = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".cd-mode")].flatMap((card) => {
        const c = card.getBoundingClientRect();
        const n = card.querySelector(".cd-new-mark")?.getBoundingClientRect();
        const texts = card.querySelectorAll<HTMLElement>(
          ".cd-mode-words > *, .cd-medal-count > span",
        );
        return [...texts].flatMap((e) => {
          const r = e.getBoundingClientRect();
          const covered =
            n &&
            r.left < n.right &&
            r.right > n.left &&
            r.top < n.bottom &&
            r.bottom > n.top;
          // An inline box has no client size to compare with.
          const clipped =
            e.clientWidth > 0 &&
            (e.scrollWidth > e.clientWidth + 1 ||
              e.scrollHeight > e.clientHeight + 1);
          const out =
            r.left < c.left ||
            r.right > c.right ||
            r.top < c.top ||
            r.bottom > c.bottom;
          return covered || clipped || out ? [e.textContent] : [];
        });
      }),
    );
  for (const size of [
    { width: 640, height: 360 },
    { width: 667, height: 375 },
  ]) {
    await page.setViewportSize(size);
    await expect.poll(bad).toEqual([]);
  }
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

  const { place } = await race(page);
  const due = settle(before, { mode: "wild", seed: 1 }, place);
  const [after] = await saved(page);
  expect(after?.modes).toEqual(due.profile.modes);
  expect([coinsOf(after as Profile), after?.boxes, after?.racesRun]).toEqual([
    due.coins,
    due.boxes,
    9,
  ]);
  await checkFit(page);
  await button(page, "Race on").click();
  await onScreen(page, "setup");
  await page.goBack();
  await onScreen(page, "races");
  await page.goBack();
  await onScreen(page, "home");
});

test("leaving a wild race ends the streak only after Go", async ({ page }) => {
  await start(page, [mia({ streak: 2, bestStreak: 2 })], 1);
  await button(page, "Race").click();
  await button(page, "Wild Race").click();
  const phase = (name: string) =>
    page.waitForFunction((p) => window.__critterDash?.phase === p, name);
  const streak = async () => (await saved(page))[0]?.modes.streak;
  const warning = page.getByText("Your streak will end.");

  await button(page, "Go!").click();
  await phase("countdown");
  // The question may still be open at "Go!", so the page itself taps.
  const early = await page.evaluate(async () => {
    const tap = (name: string) =>
      [...document.querySelectorAll<HTMLElement>(".cd-race button")]
        .find((b) => (b.ariaLabel ?? b.textContent) === name)
        ?.click();
    tap("Leave the race");
    await new Promise((done) => requestAnimationFrame(done));
    const text = document.querySelector(".cd-modal")?.textContent;
    tap("Leave");
    return text;
  });
  expect(early).toContain("Leave the race?");
  expect(early).not.toContain("streak");
  await onScreen(page, "setup");
  expect(await streak()).toBe(2);

  await button(page, "Go!").click();
  await phase("racing");
  await button(page, "Leave the race").click();
  await expect(warning).toBeVisible();
  // Closed from outside, as by a phone call: the streak stays.
  await page.reload();
  await onScreen(page, "home");
  expect(await streak()).toBe(2);

  await button(page, "Race").click();
  await button(page, "Wild Race").click();
  await button(page, "Go!").click();
  await phase("racing");
  await button(page, "Leave the race").click();
  await button(page, "Leave").click();
  await onScreen(page, "setup");
  await expect(page.getByRole("img", { name: /^Streak 0/ })).toBeVisible();
  expect(await streak()).toBe(0);
});

test("a relay has every face at Go", async ({ page }) => {
  await start(page, [mia()], 1);
  await button(page, "Race").click();
  await button(page, "Relay").click();
  await button(page, /^Race 1:/).click();
  await button(page, "Go!").click();
  const faces = await page.waitForFunction(() => {
    const hud = document.querySelector(".hud");
    return (
      hud && {
        drawn: hud.querySelectorAll("img").length,
        missing: hud.querySelectorAll(".cd-pic-wait").length,
      }
    );
  });
  const { drawn, missing } = (await faces.jsonValue()) as {
    drawn: number;
    missing: number;
  };
  expect(missing).toBe(0);
  expect(drawn).toBeGreaterThan(10);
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
  // The rival to beat has a flame.
  await expect(page.getByRole("img", { name: "The fastest" })).toHaveCount(1);

  const ref = { mode: "trail", terrain: "run", step: 0 } as const;
  await goAndWin(page, before, ref);
  const { place } = await raceResults(page);
  expect(place).toBe(1);
  const due = settle(before, ref, place);
  expect(due.newSpecies).toBe("hedgehog");
  await button(page, "Rename").click();
  const friendName = page.getByLabel("Name", { exact: true });
  await expect(friendName).toHaveValue("Hazel");
  await friendName.fill("Pine");
  // Back is as good as "Hooray!", but not in the first half second.
  await page.waitForTimeout(600);
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await onScreen(page, "results");
  await expect(page.getByText("New best!")).toBeVisible();
  const [after] = await saved(page);
  expect(after?.modes.trails.run[0]).toBe(3);
  const hedgehog = after?.critters.find((c) => c.speciesId === "hedgehog");
  expect(hedgehog?.name).toBe("Pine");
  expect([coinsOf(after as Profile), after?.boxes]).toEqual([
    due.coins,
    due.boxes,
  ]);
  await checkFit(page);
  await page.goBack();
  await onScreen(page, "trails");
  await expect(page.getByText("Pine is here!")).toBeVisible();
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
  expect(coinsOf(after as Profile)).toBe(due.coins);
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

test("a star for the final of a Star Cup", async ({ page }) => {
  const p = mia({ stars: [4, 0, 0, 0, 0, 0] });
  // The best there is: it wins about two finals in three.
  const champion: Profile = {
    ...p,
    cup: 5,
    steps: [5, 5, 5, 5, 5, 5],
    seenHints: [...p.seenHints, "ending"],
    critters: p.critters.map((c) => newCritter(c.speciesId, 100)),
    gadgets: { ...p.gadgets, "cloud-whale": 10, "comet-carrot": 10 },
  };
  await start(page, [champion]);
  await button(page, "Race").click();
  await onScreen(page, "races");
  await checkFit(page);
  await button(page, "Star Cups").click();
  await onScreen(page, "cups");
  await expect(page.getByRole("heading", { name: "Meadow Cup" })).toBeVisible();
  await button(page, "Next cup").click();
  await expect(button(page, /^Race 1:/)).toBeEnabled();
  await expect(button(page, /^Race 2:/)).toBeDisabled();
  await button(page, "Cup before").click();
  await checkFit(page);
  await button(page, /^Race 5:/).click();
  await onScreen(page, "setup");
  await expect(page.getByText("Slower swimming")).toBeVisible();
  const { place } = await race(page);
  const [after] = await saved(page);
  expect(after?.modes.stars[0]).toBe(place === 1 ? 5 : 4);
  if (place === 1) {
    await expect(page.getByText("You won the star!")).toBeVisible();
    await page.screenshot({ path: "review-out/modes-star-won.png" });
    await button(page, "Hooray!").click();
    await button(page, "Star Cups").click();
  } else await button(page, "Retry").click();
  await onScreen(page, place === 1 ? "cups" : "setup");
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

  await button(page, "Go!").click();
  // Nobody is "you": each has a button instead of a rank and a gap.
  // Looked at in one go, as the race is over in a moment.
  await page.waitForFunction(() => {
    const all = (css: string) => [...document.querySelectorAll(css)];
    const names = all(".fam-btn .fam-name").map((e) => e.textContent);
    return (
      names.sort().join() === "Ben,Mia" &&
      all(".fam-btn .fam-place").length === 2 &&
      all(".hud .place, .gap-chip, .cheer-meter").length === 0
    );
  });
  const { places } = await raceResults(page);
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
    all.map((p) => [coinsOf(p), p.racesRun, p.modes.familyWins]);
  expect(paid(after)).toEqual(paid(due.profiles));
  await checkFit(page);
  await button(page, "Again!").click();
  await onScreen(page, "setup");
  await expect(button(page, "Ada")).toHaveAttribute("aria-pressed", "false");
  await page.goBack();
  await onScreen(page, "races");
});

test.describe("with fingers", () => {
  test.use({ hasTouch: true });

  test("two players cheer at the same time, and both get a dash", async ({
    page,
  }) => {
    await page.setViewportSize(SMALL);
    // Slowly, as a test machine takes long for a tap and the meter drains.
    const players = [mia(), ben(), createProfile("Ada", "beaver", "ada")];
    await start(page, players, 0.5);
    await button(page, "Race").click();
    await button(page, "Family Race").click();
    await button(page, "Go!").click();
    await page.waitForFunction(() => window.__critterDash?.phase === "racing");
    const of = (name: string) => button(page, `Cheer for ${name}`);
    const middle = async (name: string, id: number) => {
      const box = await of(name).boundingBox();
      if (!box) throw new Error(`No button for ${name}`);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
    };
    const [one, two] = [await middle("Mia", 1), await middle("Ben", 2)];
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchEnd",
      touchPoints: { x: number; y: number; id: number }[],
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const tapBoth = async (n: number) => {
      for (let i = 0; i < n; i++) {
        await touch("touchStart", [one, two]);
        await touch("touchEnd", []);
      }
    };

    // A parent gets out while a child taps; the question stops all buttons.
    const box = await button(page, "Leave the race").boundingBox();
    if (!box) throw new Error("No way out");
    const finger = { x: 180, y: 250, id: 1 };
    const parent = { x: box.x + 26, y: box.y + 26, id: 2 };
    await touch("touchStart", [finger]);
    await touch("touchStart", [finger, parent]);
    await touch("touchEnd", []);
    await expect(page.getByRole("dialog")).toBeVisible();
    await of("Mia").dispatchEvent("pointerdown");
    await expect(page.locator(".fam-pop")).toHaveCount(0);
    await button(page, "Keep racing").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    for (const name of ["Mia", "Ben", "Ada"])
      await expect(of(name)).toHaveAttribute("data-left", "3");
    await tapBoth(9);
    await expect(of("Mia")).toHaveAttribute("data-left", "2");
    await expect(of("Ben")).toHaveAttribute("data-left", "2");
    await page.screenshot({ path: "review-out/family-cheer.png" });

    // A tap elsewhere is for show, and nobody else has got anything.
    const hearts = await page.evaluate(async () => {
      const layer = document.querySelector(".cheer") as HTMLElement;
      for (let i = 0; i < 12; i++)
        layer.dispatchEvent(
          new PointerEvent("pointerdown", { clientX: 180, clientY: 250 }),
        );
      await new Promise((done) => requestAnimationFrame(done));
      return document.querySelectorAll(".cheer-pop").length;
    });
    expect(hearts).toBeGreaterThan(5);
    await expect(of("Ada")).toHaveAttribute("data-left", "3");
  });
});

test("the visitor of the day has a present for the first race", async ({
  page,
}) => {
  await start(page, [mia()]);
  const visitor = button(page, /is visiting/);
  await expect(visitor).toHaveClass(/waits/);
  await visitor.click({ force: true });
  await onScreen(page, "setup");
  await expect(page.locator(".cd-guest-gift")).toBeVisible();
  await checkFit(page);
  const { place } = await race(page);
  await expect(page.locator(".cd-gains-visit")).toContainText("A present!");
  const [after] = await saved(page);
  const day = after?.visitor.day ?? 0;
  const paid = settle(mia(), { mode: "visit", day }, place);
  expect(coinsOf(after as Profile)).toBe(paid.coins);
  expect(after?.visitor.met).toHaveLength(1);

  // Once more for fun: no second present.
  await button(page, "Again!").click();
  await onScreen(page, "setup");
  await expect(page.locator(".cd-guest-gift")).toHaveCount(0);
  await page.goBack();
  await onScreen(page, "home");
  await expect(visitor).not.toHaveClass(/waits/);
  await button(page, /^Album/).click();
  await page.getByRole("tab", { name: /^Guests/ }).click();
  await expect(page.locator(".cd-guests .met")).toHaveCount(1);
});

test("a lost race leads to training, with a small Retry", async ({ page }) => {
  const p = mia();
  const weak = p.critters.map((c) => newCritter(c.speciesId, 1));
  await start(page, [{ ...p, critters: weak }]);
  await button(page, "Race").click();
  await button(page, "Cups").click();
  await button(page, /^Race 2:/).click();
  const { place } = await race(page);
  expect(place).toBeGreaterThan(3);
  const train = button(page, /^Train: /);
  await expect(train).toHaveClass(/big/);
  await expect(train).toHaveClass(/hint/);
  await expect(button(page, "Retry")).not.toHaveClass(/big/);
  await checkFit(page);
  await train.click({ force: true });
  await onScreen(page, "train");
});

test("the event of the week: from the hub to the next round", async ({
  page,
}) => {
  // A Wednesday in the week of the Costume Ball.
  await start(page, [mia()]);
  await page.goto("/?speed=25&date=2027-04-14");
  await onScreen(page, "home");
  await button(page, "Race").click();
  const card = button(page, "Special event");
  await expect(card).toContainText("5 days left");
  await expect(card.locator(".cd-new-mark")).toBeVisible();
  await card.click();
  await onScreen(page, "event");
  await expect(page.locator(".cd-round")).toHaveCount(3);
  await expect(button(page, /^Round 2:/)).toBeDisabled();
  await expect(page.locator(".cd-event-next")).toContainText("Next week:");
  await button(page, /^Round 1:/).click({ force: true });
  await onScreen(page, "setup");
  const { place } = await race(page);
  const [after] = await saved(page);
  const week = weekOf(dayFrom(2027, 4, 14));
  const paid = settle(mia(), { mode: "event", week, round: 0 }, place);
  expect(coinsOf(after as Profile)).toBe(paid.coins);
  expect(after?.event).toEqual(paid.profile.event);
  await expect(button(page, place <= 3 ? "Next round" : "Retry")).toBeVisible();
  await page.goBack();
  await onScreen(page, "event");
  await expect(page.locator(".cd-round-prize.done")).toHaveCount(
    place <= 3 ? 1 : 0,
  );
  await page.goBack();
  await onScreen(page, "races");
  await expect(card.locator(".cd-new-mark")).toHaveCount(0);
});
