/** The collecting half: gadgets, shop, boxes, players and the back button. */
import { expect, type Page, test } from "@playwright/test";
import { goalCoins, pageGoals } from "../../src/core/album";
import { SPECIES } from "../../src/core/critters";
import { newCritter, type Profile } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import { quiet } from "./quietDay";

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

const mia = async (page: Page): Promise<Profile> =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("critter-dash-save") ?? "null")
        .profiles[0],
  );

/** Coins without what the stickers paid. */
const coinsOf = (p: Profile): number => p.coins - goalCoins(p.album.earned);

/** Every button is big enough and on the screen; only lists may scroll. */
async function checkFit(page: Page) {
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    for (const b of document.querySelectorAll(".cd-app button")) {
      const r = b.getBoundingClientRect();
      const name = b.getAttribute("aria-label") ?? b.textContent;
      if (r.width < 47.5 || r.height < 47.5)
        out.push(`${name} is ${r.width} x ${r.height}`);
      if (r.left < 0 || r.right > innerWidth) out.push(`${name} sticks out`);
      if (b.closest(".cd-scroll, .cd-players")) continue;
      if (r.top < 0 || r.bottom > innerHeight) out.push(`${name} is cut off`);
    }
    for (const c of document.querySelectorAll(
      ".cd-modal-card, .cd-prize-card",
    )) {
      const r = c.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight + 0.5)
        out.push(`card from ${r.top} to ${r.bottom}`);
      if (c.scrollHeight > c.clientHeight + 1) out.push("card is cut off");
    }
    return out;
  });
  expect(bad).toEqual([]);
}

/** The same screen on a phone, on its side and on a small phone. */
async function shots(page: Page, name: string) {
  for (const [size, viewport] of [
    ["", PHONE],
    ["-landscape", SIDEWAYS],
    ["-small", SMALL],
  ] as const) {
    await page.setViewportSize(viewport);
    await expect(page.locator(".cd-pic-wait")).toHaveCount(0);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `review-out/collect-${name}${size}.png` });
    await checkFit(page);
  }
  await page.setViewportSize(PHONE);
}

/** Second cup open, some coins and two boxes. */
function collector(): Profile {
  const p = createProfile("Mia", "fox", "mia");
  return {
    ...p,
    coins: 900,
    boxes: 2,
    cup: 1,
    racesRun: 8,
    steps: [5, 1, 0, 0, 0, 0],
    gadgets: {
      ...p.gadgets,
      "acorn-skates": 4,
      "leaf-kite": 2,
      "snail-turbo": 1,
    },
    cosmetics: ["party-hat"],
  };
}

/** A picture for the habitat review, on the three screens. */
async function habitatShots(page: Page, name: string) {
  for (const [size, viewport] of [
    ["portrait", PHONE],
    ["landscape", SIDEWAYS],
    ["small", SMALL],
  ] as const) {
    await page.setViewportSize(viewport);
    await expect(page.locator(".cd-pic-wait")).toHaveCount(0);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `review-out/habitat-${name}-${size}.png` });
    await checkFit(page);
  }
  await page.setViewportSize(PHONE);
}

async function start(page: Page, players: Profile[]) {
  await page.addInitScript((profiles) => {
    if (localStorage.getItem("critter-dash-save")) return;
    localStorage.setItem(
      "critter-dash-save",
      JSON.stringify({ version: 1, profiles }),
    );
  }, players);
  await page.setViewportSize(PHONE);
  await page.goto(quiet());
}

test("upgrades, buys, wears and opens boxes, and keeps it all", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await start(page, [collector()]);
  await onScreen(page, "home");
  await expect(button(page, /^Boxes/)).toHaveClass(/hint/);
  await shots(page, "home");

  // Gadgets: a level up, and back closes the card before the screen.
  await button(page, /^Gadgets/).click();
  await onScreen(page, "gadgets");
  await shots(page, "gadgets");
  await button(page, "Acorn Skates").click();
  await expect(page.getByText("Top level!")).toBeVisible();
  await button(page, "Close").click();
  await button(page, /^Cloud Whale/).click();
  await expect(
    page.getByRole("dialog").getByText("Red Rock Cup"),
  ).toBeVisible();
  await shots(page, "gadget-unknown");
  await button(page, "Close").click();
  await button(page, "Snail Turbo").click();
  await shots(page, "gadget");
  await button(page, /^Level up/).click();
  await expect(page.getByText("Level 2", { exact: true })).toBeVisible();
  await shots(page, "gadget-up");
  expect((await mia(page)).gadgets["snail-turbo"]).toBe(2);
  expect(coinsOf(await mia(page))).toBe(840);
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await onScreen(page, "gadgets");
  await page.goBack();
  await onScreen(page, "home");

  // Shop: a gadget, then a hat and a colour on the critter.
  await button(page, /^Shop/).click();
  await onScreen(page, "shop");
  await expect(page.getByRole("tab", { name: "Gadgets" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await shots(page, "shop");
  await page.locator(".cd-shop-items .cd-item").first().click();
  await button(page, /^Buy/).click();
  await expect(page.getByText("New!")).toBeVisible();
  expect(Object.keys((await mia(page)).gadgets)).toHaveLength(6);
  await button(page, "Close").click();
  await page.getByRole("tab", { name: "Wear" }).click();
  await button(page, "Beanie").click();
  await shots(page, "shop-wear");
  await button(page, /^Buy/).click();
  await expect(button(page, "Beanie, worn")).toBeVisible();
  await button(page, "Take off").click();
  expect((await mia(page)).critters[1]?.hat).toBeNull();
  await button(page, "Party Hat, yours").click();
  await button(page, "Wear").click();
  await page.getByRole("tab", { name: "Colours" }).click();
  await button(page, "Minty").click();
  await button(page, /^Buy/).click();
  await button(page, "Golden").click();
  await expect(button(page, /^Buy/)).toBeDisabled();
  await shots(page, "shop-colours");
  const dressed = (await mia(page)).critters.find((c) => c.speciesId === "fox");
  expect([dressed?.hat, dressed?.colour]).toEqual(["party-hat", "minty"]);
  await page.goBack();

  // Boxes: saved at the tap, before the show.
  await onScreen(page, "home");
  await button(page, /^Boxes/).click();
  await onScreen(page, "box");
  await page.waitForTimeout(1500);
  await shots(page, "box");
  await button(page, "Open the box").click();
  expect((await mia(page)).boxes).toBe(1);
  await expect(page.locator(".cd-prize-card")).toBeVisible();
  await shots(page, "prize");
  await button(page, /^Next box/).click();
  await button(page, "Open the box").click();
  await button(page, "Done").click({ timeout: 15_000 });
  await onScreen(page, "home");
  await expect(button(page, "Boxes")).not.toHaveClass(/hint/);
  await button(page, "Boxes").click();
  await expect(page.getByText("No boxes left")).toBeVisible();
  await shots(page, "no-boxes");

  const before = await mia(page);
  await page.reload();
  await onScreen(page, "home");
  await expect(
    page.getByRole("status", { name: `${before.coins} coins` }),
  ).toBeVisible();
  expect(await mia(page)).toEqual(before);
  expect(errors).toEqual([]);
});

for (const way of ["the X", "the phone's back"] as const)
  test(`a glow leads from the first level up back home, closing by ${way}`, async ({
    page,
  }) => {
    const p = createProfile("Mia", "fox", "mia");
    await page.setViewportSize(SMALL);
    await start(page, [{ ...p, coins: 40, racesRun: 1, seenHints: ["train"] }]);
    /** Exactly one thing glows; returns it. */
    const glow = async (name: RegExp, shot: string) => {
      const hint = page.locator(".cd-app .hint:visible");
      await expect(hint).toHaveCount(1);
      await expect(hint).toHaveAccessibleName(name);
      await expect(page.locator(".cd-pic-wait")).toHaveCount(0);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `review-out/glow-${shot}.png` });
      return hint;
    };
    const close = async () => {
      if (way === "the X") await (await glow(/^Close$/, "4-close")).click();
      else await page.goBack();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    };
    await onScreen(page, "home");
    await (await glow(/^Gadgets/, "1-home")).click();
    await onScreen(page, "gadgets");
    await (await glow(/./, "2-gadgets")).click();
    await (await glow(/^Level up/, "3-sheet")).click();
    await glow(/^Close$/, "4-close");
    await close();
    await glow(/^Back$/, "5-back");
    // A look at another gadget on the way out still shows the way.
    await button(page, /^Cloud Whale/).click();
    await glow(/^Close$/, "6-look");
    await close();
    await (await glow(/^Back$/, "5-back")).click();
    await onScreen(page, "home");
    await glow(/^(Train|Race)$/, "7-home-next");
    // It was a one-time guide.
    await button(page, /^Gadgets/).click();
    await onScreen(page, "gadgets");
    await expect(button(page, "Back")).not.toHaveClass(/hint/);
  });

test("each kind of prize has its own card", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, [{ ...collector(), boxes: 60 }]);
  await onScreen(page, "home");
  await button(page, /^Boxes/).click();
  // The first draw picks the kind: gadget, coins, cosmetic (see core/boxes.ts).
  const seen = new Set<string>();
  for (let i = 0; i < 25 && seen.size < 4; i++) {
    const had = await mia(page);
    await button(page, "Open the box").click();
    const card = page.locator(".cd-prize-card");
    await expect(card).toBeVisible();
    const has = await mia(page);
    const kind =
      has.cosmetics.length > had.cosmetics.length
        ? "cosmetic"
        : Object.keys(has.gadgets).length > Object.keys(had.gadgets).length
          ? "gadget"
          : (await card.getByText("You have it").count()) > 0
            ? "double"
            : "coins";
    if (!seen.has(kind)) {
      seen.add(kind);
      await page.waitForTimeout(1300);
      await shots(page, `prize-${kind}`);
      if (kind === "cosmetic") {
        await button(page, "Wear").click();
        await expect(button(page, "Wearing")).toBeDisabled();
      }
    }
    await button(page, /^Next box/).click();
  }
  expect(seen.size).toBeGreaterThanOrEqual(3);
});

test("wears a thing in every place, and each on its own", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const p = collector();
  await start(page, [
    { ...p, cosmetics: [...p.cosmetics, "rainbow-cape", "phoenix-crown"] },
  ]);
  await onScreen(page, "home");
  await button(page, /^Shop/).click();
  await page.getByRole("tab", { name: "Wear" }).click();
  const place = (name: string) =>
    page.getByRole("tab", { name: new RegExp(`^${name}, `) });
  const fox = async () =>
    (await mia(page)).critters.find((c) => c.speciesId === "fox");

  // Won things are there, those not won are not.
  await expect(place("Head")).toHaveAccessibleName("Head, 2 of 29");
  await expect(button(page, "Phoenix Crown, yours")).toBeVisible();
  await expect(button(page, /^Kitten Ears/)).toHaveCount(0);
  await button(page, "Party Hat, yours").click();
  await button(page, "Wear").click();

  await place("Neck").click();
  await button(page, "Red Scarf").click();
  await button(page, /^Buy/).click();
  await expect(button(page, "Red Scarf, worn")).toBeVisible();
  await expect(place("Neck")).toHaveAccessibleName("Neck, 1 of 12");
  expect(coinsOf(await mia(page))).toBe(820);

  await place("Back").click();
  await button(page, "Rainbow Cape, yours").click();
  await button(page, "Wear").click();
  await shots(page, "shop-back");
  expect(await fox()).toMatchObject({
    hat: "party-hat",
    wear: { neck: "red-scarf", back: "rainbow-cape" },
  });

  await place("Neck").click();
  await button(page, "Red Scarf, worn").click();
  await button(page, "Take off").click();
  await expect(button(page, "Red Scarf, yours")).toBeVisible();
  const after = await fox();
  expect(after?.hat).toBe("party-hat");
  expect(after?.wear).toEqual({ back: "rainbow-cape" });
  expect(errors).toEqual([]);
});

test("picks a box of each kind and opens it", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await start(page, [
    {
      ...collector(),
      boxes: 1,
      specialBoxes: { cute: 1, legendary: 2, festival: 1 },
    },
  ]);
  await page.goto("/?date=2027-10-20");
  await onScreen(page, "home");
  await button(page, /^Boxes/).click();
  await onScreen(page, "box");
  await page.waitForTimeout(1200);
  await shots(page, "box-kinds");

  const card = page.locator(".cd-prize-card");
  const open = async (name: string, last = false) => {
    if (!last) await button(page, new RegExp(`^${name}, `)).click();
    await button(page, "Open the box").click();
    await expect(card).toBeVisible();
    await page.waitForTimeout(900);
  };
  const next = () => button(page, /^Next box/).click();

  await open("Legendary Box");
  expect((await mia(page)).specialBoxes.legendary).toBe(1);
  await expect(card).toHaveClass(/legend/);
  await shots(page, "prize-legendary");
  await next();
  // The same kind comes next while there is one.
  await expect(button(page, "Legendary Box, 1")).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  const had = await mia(page);
  await open("Festival Box");
  const has = await mia(page);
  const won = [...has.cosmetics, ...has.habitatOwned].filter(
    (id) => ![...had.cosmetics, ...had.habitatOwned].includes(id),
  );
  expect(["witch-hat", "pumpkin-hat", "bat-cape", "jack-lantern"]).toContain(
    won[0],
  );
  await shots(page, "prize-festival");
  await button(page, /^(Wear|Place at home)$/).click();
  await expect(button(page, /^(Wearing|At home)$/)).toBeDisabled();
  await next();

  await open("Cute Box");
  await shots(page, "prize-cute");
  await next();
  await open("Surprise Box");
  await next();
  // One kind is left: nothing to pick from.
  await expect(page.locator(".cd-box-kinds")).toHaveCount(0);
  await open("Legendary Box", true);
  await button(page, "Done").click();
  await onScreen(page, "home");
  const { boxes, specialBoxes } = await mia(page);
  expect({ boxes, ...specialBoxes }).toEqual({
    boxes: 0,
    cute: 0,
    legendary: 0,
    festival: 0,
  });
  expect(errors).toEqual([]);
});

test("back asks in a race, and players can be renamed and deleted", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const ben = createProfile("Ben", "beaver", "ben");
  await start(page, [collector(), ben]);
  await onScreen(page, "players");
  await button(page, /^Mia/).click();
  await onScreen(page, "home");
  await button(page, "Race").click();
  await button(page, "Cups").click();
  await button(page, /^Race 1/).click();
  await button(page, "Go!").click();
  await page.waitForFunction(() => window.__critterDash?.phase === "countdown");
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeVisible();
  await button(page, "Leave").click();
  await onScreen(page, "cups");
  await page.goBack();
  await onScreen(page, "races");
  await page.goBack();
  await onScreen(page, "home");

  await button(page, "Change player").click();
  await button(page, "Change players").click();
  await button(page, /^Mia/).click();
  await shots(page, "player");
  await page.getByLabel("Name", { exact: true }).fill("Mila");
  await button(page, "Save name").click();
  await expect(button(page, /^Mila/)).toBeVisible();
  await button(page, /^Ben/).click();
  // A short press does nothing.
  await button(page, "Hold to delete").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await button(page, "Hold to delete").click({ delay: 2300 });
  await expect(button(page, /^Ben/)).toHaveCount(0);
  expect((await mia(page)).name).toBe("Mila");
  await page.goBack();
  await onScreen(page, "home");
});

test("buys, places, swaps and puts away things for the meadow", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await start(page, [collector()]);
  await onScreen(page, "home");
  await button(page, /^Shop/).click();
  await page.getByRole("tab", { name: "Home" }).click();
  await expect(page.locator(".cd-shop-items .cd-item")).toHaveCount(18);

  // Trying on costs and keeps nothing.
  await button(page, "Toadstool Cottage").click();
  await habitatShots(page, "shop");
  expect((await mia(page)).habitat.house).toBeNull();

  await button(page, /^Buy/).click();
  await expect(button(page, "Toadstool Cottage, placed")).toBeVisible();
  expect(coinsOf(await mia(page))).toBe(450);
  await button(page, "Treetop Den").click();
  await expect(button(page, /^Buy/)).toBeDisabled();
  await button(page, "Snuggle Log").click();
  await button(page, /^Buy/).click();
  expect((await mia(page)).habitat.house).toBe("log-house");
  await button(page, "Toadstool Cottage, yours").click();
  await button(page, "Place").click();
  await button(page, "Sunny Giant").click();
  await button(page, /^Buy/).click();
  await button(page, "Put away").click();
  await expect(button(page, "Sunny Giant, yours")).toBeVisible();

  const before = await mia(page);
  expect(coinsOf(before)).toBe(100);
  expect(before.habitat.house).toBe("mushroom-cottage");
  expect(before.habitat.tree).toBeNull();
  expect(before.habitatOwned).toHaveLength(3);
  await page.reload();
  await onScreen(page, "home");
  expect(await mia(page)).toEqual(before);
  await button(page, /^Shop/).click();
  await page.getByRole("tab", { name: "Home" }).click();
  await expect(button(page, "Toadstool Cottage, placed")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the album: new stickers, its pages, a page reward and a friend", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const p = collector();
  // The training page is full but for one sticker, and a friend waits.
  const earned = pageGoals("training").map((g) => g.id);
  const player: Profile = {
    ...p,
    critters: [...p.critters, newCritter("otter", 12)],
    album: {
      ...p.album,
      earned: earned.filter((id) => id !== "train-1"),
      welcome: ["otter"],
    },
  };
  await start(page, [player]);
  await onScreen(page, "home");
  await expect(page.getByText("A new friend!")).toBeVisible();
  await page.waitForTimeout(600);
  await button(page, "Hooray!").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await mia(page)).album.welcome).toEqual([]);

  // Eight races and four friends were there already: one batch, no toast.
  const { fresh } = (await mia(page)).album;
  expect(fresh).toContain("race-1");
  await expect(page.locator(".cd-toast")).toHaveCount(0);
  const album = button(page, /^Album/);
  await expect(album).toContainText(String(fresh.length));
  await album.click();
  await onScreen(page, "album");
  await expect(page.locator("[data-goal=race-1]")).toContainText("New");
  await expect(page.locator("[data-goal=race-1]")).toHaveClass(/have/);
  await shots(page, "album");
  await page.locator("[data-goal=race-1] button").click();
  await expect(page.getByRole("dialog").getByText("Got it!")).toBeVisible();
  await shots(page, "sticker");
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  for (const name of ["Training", "Collecting", "Friends", "Silly"]) {
    await page
      .getByRole("tab", { name: new RegExp(`^${name}, \\d of 8`) })
      .click();
    await expect(page.locator(".cd-slot")).toHaveCount(9);
  }
  await shots(page, "album-silly");
  await expect.poll(async () => (await mia(page)).album.fresh).toEqual([]);
  await page.goBack();
  await onScreen(page, "home");

  // The last sticker of the page comes with a training run, and a hat with it.
  await page.goto(quiet("/?train=run&seed=7&bot=decent&speed=30"));
  await expect(page.locator(".cd-toast")).toContainText("Full page!", {
    timeout: 90_000,
  });
  await page.screenshot({ path: "review-out/collect-toast.png" });
  await button(page, "Done").click();
  await page.goto(quiet());
  await onScreen(page, "home");
  await button(page, /^Album/).click();
  await button(page, /^Prize: Propeller/).click();
  await button(page, "Wear").click();
  await expect(button(page, "On")).toBeDisabled();
  expect(
    (await mia(page)).critters.find((c) => c.speciesId === "fox")?.hat,
  ).toBe("propeller-cap");
});

test("the friends page: who is here, who is missing, and one friend large", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const p = collector();
  await start(page, [
    {
      ...p,
      critters: [...p.critters, newCritter("otter", 12)],
      cosmetics: [...p.cosmetics, "crown"],
    },
  ]);
  await onScreen(page, "home");
  await button(page, /^Album/).click();
  await onScreen(page, "album");
  await page
    .getByRole("tab", { name: `Friends, 4 of ${SPECIES.length}` })
    .click();
  await expect(page.locator("[data-friend]")).toHaveCount(SPECIES.length);
  await shots(page, "friends");

  // A shadow says how to win the friend, and leads there.
  await page.locator("[data-friend=turtle]").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Who is it?")).toBeVisible();
  await shots(page, "friend-missing");
  await dialog.getByRole("button", { name: "Stickers" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /^Stickers/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  await page.getByRole("tab", { name: /^Friends, 4/ }).click();
  await page.locator("[data-friend=otter]").click();
  await expect(page.locator(".cd-friend .cd-stage.shown")).toBeVisible();
  await page
    .locator(".cd-friend canvas")
    .click({ position: { x: 200, y: 260 } });
  await button(page, "Head: nothing").click();
  await button(page, "Crown").click();
  await expect(button(page, "Head: Crown")).toBeVisible();
  await shots(page, "friend-dress");
  await button(page, "Done").click();
  await button(page, "Choose").click();
  await expect(button(page, "Your racer")).toBeDisabled();
  await shots(page, "friend");
  const after = await mia(page);
  expect(after.activeCritter).toBe("otter");
  expect(after.critters.find((c) => c.speciesId === "otter")?.hat).toBe(
    "crown",
  );
  await button(page, "Next friend").click();
  await expect(button(page, "Choose")).toBeEnabled();
  // Back goes to the page, then home.
  await page.goBack();
  await expect(page.locator("[data-friend]")).toHaveCount(SPECIES.length);
  await page.goBack();
  await onScreen(page, "home");
  expect(errors).toEqual([]);
});

test("pictures leave nothing on the graphics card", async ({ page }) => {
  await page.goto(quiet());
  const held = await page.evaluate(async () => {
    // The module the page itself uses, so the same portrait renderer.
    const path = "/src/view/portraits.ts";
    const art: typeof import("../../src/view/portraits") = await import(path);
    const pictures = [
      art.critterPortrait("fox", "#ff8800"),
      art.critterPortrait("puffin", "#3366aa", "crown"),
      art.wearPortrait("crown"),
      art.gadgetPortrait("duck-boat"),
      art.itemPortrait("duck-pond"),
    ];
    return { drawn: pictures.every(Boolean), ...art.portraitMemory() };
  });
  expect(held.drawn).toBe(true);
  expect(held.geometries).toBe(0);
  // What three.js keeps for itself.
  expect(held.textures).toBeLessThanOrEqual(2);
});
