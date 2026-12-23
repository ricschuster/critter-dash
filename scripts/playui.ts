/**
 * Plays the real game through its own screens on an emulated Pixel 7, checks
 * the save after every step against the core rules, and takes screenshots.
 *
 * usage: npm run playui -- [part ...]   (all parts when left out)
 *   play     from an empty save through cup 1 and into cup 2 with the new friend
 *   themes   one race in every cup, upright and sideways, from a made-up save
 *   memory   20 rounds of title, home, train, race, results and album, then ten new
 *            friends; counts WebGL objects
 *   modes    several races of every mode from different saves
 *   storage  opens with a broken and with a blocked localStorage
 * Settings: PLAY_BOT=loose|decent|best, PLAY_SEED=<n>, PLAY_SPEED=<n>,
 * PLAY_ROUNDS=<n>.
 * Writes review-out/playui-*.png. Starts Vite if it is not running.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import {
  type Browser,
  type BrowserContext,
  chromium,
  devices,
  type Page,
} from "playwright";
import { dayOf } from "../src/app/today";
import { awardAlbum } from "../src/core/album";
import { boxCount } from "../src/core/boxKinds";
import { cosmeticPrice } from "../src/core/cosmetics";
import { CUPS } from "../src/core/cups";
import {
  befriend,
  RACE_FRIENDSHIP,
  TEAM_FRIENDSHIP,
} from "../src/core/friendship";
import { GADGETS, TIER_INFO, tierOpenFrom } from "../src/core/gadgets";
import { type RaceRef, settle, settleFamily } from "../src/core/modes";
import { relayTeam } from "../src/core/modes/team";
import { activeOwned, newCritter, type Profile } from "../src/core/profile";
import { applyTraining } from "../src/core/rewards";
import { createRng } from "../src/core/rng";
import { createProfile } from "../src/core/save";
import { weekOf } from "../src/core/season";
import type { Stars } from "../src/core/training";
import type { Terrain } from "../src/core/types";

const BASE = `http://localhost:${process.env.DEV_PORT ?? 5173}`;
const KEY = "critter-dash-save";
const BOT = process.env.PLAY_BOT ?? "loose";
const SEED = Number(process.env.PLAY_SEED ?? 1);
const ROUNDS = Number(process.env.PLAY_ROUNDS ?? 20);
const OUT = "review-out/playui-";
/** A player gives up on a cup after this many races. */
const RACE_LIMIT = 40;

const problems: string[] = [];
const started = Date.now();
const log = (text: string) =>
  console.log(
    `${((Date.now() - started) / 1000).toFixed(0).padStart(4)}s ${text}`,
  );
const problem = (text: string) => {
  problems.push(text);
  log(`PROBLEM ${text}`);
};
function check(ok: boolean, text: string): void {
  if (!ok) problem(text);
}
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * What the core rules owe, with the stickers that come on top. Only the album's
 * counts (dashes, passes and so on) are taken from the save, as the page alone
 * knows how the race went; every coin, friend and sticker is worked out here.
 */
const withStickers = (due: Profile, saved: Profile | undefined): Profile =>
  saved
    ? awardAlbum({ ...due, album: { ...due.album, tally: saved.album.tally } })
    : due;

/** What a race adds on top of its prizes: friendship and a best time. */
const withRace = (
  due: Profile,
  saved: Profile | undefined,
  relay = false,
): Profile => {
  if (!saved) return due;
  const racers = relay ? Object.values(relayTeam(due)) : [due.activeCritter];
  const points = relay ? TEAM_FRIENDSHIP : RACE_FRIENDSHIP;
  const friends = befriend(due, racers, points);
  // At most one time is new, and none got worse.
  const fresh = Object.entries(saved.records).filter(
    ([id, time]) => due.records[id] !== time,
  );
  const fair =
    fresh.length <= 1 &&
    fresh.every(([id, time]) => time < (due.records[id] ?? 1e9));
  const records = fair ? saved.records : due.records;
  return withStickers({ ...friends, records }, saved);
};

/** Counts live WebGL contexts and what each still holds. */
function countWebGl(): void {
  type Gl = WebGL2RenderingContext;
  const held = new Map<Gl, { buffers: number; textures: number }>();
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    ...args: Parameters<typeof get>
  ) {
    const gl = get.apply(this, args) as unknown as Gl | null;
    if (gl && String(args[0]).startsWith("webgl") && !held.has(gl))
      held.set(gl, { buffers: 0, textures: 0 });
    return gl;
  } as typeof get;
  const proto = WebGL2RenderingContext.prototype as unknown as Record<
    string,
    (...a: unknown[]) => unknown
  >;
  const watch = (name: string, kind: "buffers" | "textures", by: number) => {
    const orig = proto[name] as (...a: unknown[]) => unknown;
    proto[name] = function (this: Gl, ...a: unknown[]) {
      const h = held.get(this);
      if (h && (by > 0 || a[0])) h[kind] += by;
      return orig.apply(this, a);
    };
  };
  watch("createBuffer", "buffers", 1);
  watch("deleteBuffer", "buffers", -1);
  watch("createTexture", "textures", 1);
  watch("deleteTexture", "textures", -1);
  Object.assign(window, {
    __webgl: () => {
      // A lost context has given everything back.
      for (const gl of [...held.keys()])
        if (gl.isContextLost()) held.delete(gl);
      const all = [...held.values()];
      return {
        contexts: all.length,
        buffers: all.reduce((n, h) => n + h.buffers, 0),
        textures: all.reduce((n, h) => n + h.textures, 0),
      };
    },
  });
}

/** Random numbers that repeat from run to run, but differ after a reload. */
function seedRandom(seed: number): void {
  const nth = Number(sessionStorage.getItem("playui-load") ?? 0) + 1;
  sessionStorage.setItem("playui-load", String(nth));
  let a = (seed * 7919 + nth * 104729) >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

interface Start {
  profiles?: Profile[];
  sideways?: boolean;
  query?: string;
  init?: () => void;
}

/** One phone with the game open, and hands to play it. */
class Player {
  private constructor(
    readonly context: BrowserContext,
    readonly page: Page,
    private readonly name: string,
  ) {}

  private shots = 0;

  static async open(
    browser: Browser,
    name: string,
    start: Start = {},
  ): Promise<Player> {
    const phone = devices["Pixel 7"];
    if (!phone) throw new Error("no Pixel 7 device profile");
    const { width, height } = phone.viewport;
    const context = await browser.newContext({
      ...phone,
      ...(start.sideways && { viewport: { width: height, height: width } }),
      // Playwright waits for a button to hold still, which a pulsing one never does.
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    // Without Vite's own socket, a file saved meanwhile cannot reload the game.
    await page.routeWebSocket(/localhost:\d+/, () => {});
    page.on("pageerror", (e) => problem(`${name}: page error ${e}`));
    page.on("console", (m) => {
      if (m.type() !== "error" && m.type() !== "warning") return;
      // Said by the browser about the screenshots, not about the game.
      if (/GPU stall due to ReadPixels/.test(m.text())) return;
      problem(`${name}: console ${m.type()} ${m.text().slice(0, 300)}`);
    });
    // tsx names functions with a helper that the page does not have.
    await page.addInitScript("globalThis.__name = (f) => f");
    await page.addInitScript(countWebGl);
    await page.addInitScript(seedRandom, SEED);
    if (start.init) await page.addInitScript(start.init);
    if (start.profiles)
      await page.addInitScript(
        ([key, text]) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, text);
        },
        [KEY, JSON.stringify({ version: 1, profiles: start.profiles })] as [
          string,
          string,
        ],
      );
    await page.goto(`${BASE}/?bot=${BOT}&${start.query ?? "speed=8"}`);
    const player = new Player(context, page, name);
    await page.waitForFunction(() => window.__critterDash?.ready);
    return player;
  }

  async screen(id: string): Promise<void> {
    await this.page.waitForFunction(
      (s) => window.__critterDash?.screen === s,
      id,
      { timeout: 120_000 },
    );
    await this.wayOn(id);
  }

  private async wayOn(id: string): Promise<void> {
    const ways = await this.page
      .locator("button:enabled:visible")
      .count()
      .catch(() => 0);
    check(ways > 0, `${this.name}: no way on from ${id}`);
  }

  async tap(name: string | RegExp): Promise<void> {
    await this.page
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .tap({ timeout: 60_000 });
  }

  async shot(name: string, wait = 700): Promise<void> {
    await this.page
      .waitForFunction(() => !document.querySelector(".cd-pic-wait"), null, {
        timeout: 5000,
      })
      .catch(() => problem(`${this.name}: pictures missing at ${name}`));
    await this.page.waitForTimeout(wait);
    const n = String(++this.shots).padStart(2, "0");
    await this.page.screenshot({
      path: `${OUT}${this.name}-${n}-${name}.png`,
      scale: "css",
    });
  }

  async saves(): Promise<Profile[]> {
    const text = await this.page.evaluate((k) => localStorage.getItem(k), KEY);
    return JSON.parse(text ?? "null")?.profiles ?? [];
  }

  async save(): Promise<Profile> {
    const [profile] = await this.saves();
    if (!profile) throw new Error("nothing saved");
    check(profile.coins >= 0, `${this.name}: ${profile.coins} coins`);
    return profile;
  }

  /** Reloads, which must neither pay again nor lose anything. */
  async reload(where: string): Promise<void> {
    const before = await this.save();
    await this.page.reload();
    await this.screen("home");
    check(
      same(before, await this.save()),
      `reload at ${where} changed the save`,
    );
    const pill = this.page.getByRole("status", {
      name: `${before.coins} coins`,
    });
    check((await pill.count()) === 1, `coins on home wrong after ${where}`);
    log(`reload at ${where}: save unchanged`);
  }

  /** From the tiles: one run, checked against the core rules. */
  async train(skill: Terrain, picture = ""): Promise<Stars> {
    const { page } = this;
    const before = await this.save();
    await this.tap(new RegExp(`^${skill}$`, "i"));
    if (picture) {
      await page.locator(".tr-stage canvas").waitFor();
      await this.shot(`${picture}-run`, 1500);
    }
    await page.locator(".tr-end-buttons.on").waitFor({ timeout: 120_000 });
    const label = await page
      .locator(".tr-end-stars")
      .getAttribute("aria-label");
    const stars = Number.parseInt(label ?? "", 10) as Stars;
    if (picture) await this.shot(`${picture}-end`);
    const due = applyTraining(
      before,
      skill,
      stars,
      undefined,
      dayOf(new Date()),
    );
    const after = await this.save();
    check(
      same(withStickers(due.profile, after), {
        ...after,
        seenHints: before.seenHints,
      }),
      `training ${skill} with ${stars} stars was not paid exactly once`,
    );
    const shown = await page.locator(".tr-plus").innerText();
    check(
      shown.trim() === `+${due.gained || due.coins}`,
      `training shows ${shown}, paid ${due.gained || due.coins}`,
    );
    const c = activeOwned(after);
    log(
      `train ${c.name} ${skill}: ${stars} stars, +${due.gained} (${c.stats[skill]}) +${due.coins} coins`,
    );
    return stars;
  }

  /** From home to the cup map, past the hub once it is there. */
  async toCups(): Promise<void> {
    const cleared = (await this.save()).steps.some((n) => n > 0);
    await this.tap("Race");
    if (cleared) {
      await this.screen("races");
      await this.tap("Cups");
    }
    await this.screen("cups");
  }

  async race(cup: number, race: number, picture = "") {
    return this.raceOf({ mode: "cup", cup, race }, picture);
  }

  /** From the setup screen to the results, checked against the core rules. */
  async raceOf(ref: RaceRef, picture = "") {
    const { page } = this;
    const title =
      ref.mode === "cup"
        ? `${ref.cup + 1}.${ref.race + 1}`
        : ref.mode === "trail"
          ? `${ref.terrain} trail ${ref.step + 1}`
          : ref.mode === "relay"
            ? `relay ${ref.step + 1}`
            : ref.mode;
    const before = await this.save();
    await this.tap("Go!");
    if (picture) {
      await page.waitForFunction(
        () => window.__critterDash?.phase === "racing",
        null,
        { timeout: 60_000 },
      );
      await this.shot(`${picture}-race`, 500);
    }
    await this.screen("results");
    const text = await page.locator(".cd-places li.mine > b").innerText();
    const place = Number(text);
    const due = settle(before, ref, place, dayOf(new Date()));
    const after = await this.save();
    check(
      same(withRace(due.profile, after, ref.mode === "relay"), {
        ...after,
        lastGadget: before.lastGadget,
      }),
      `race ${title}, place ${place}, was not paid exactly once`,
    );
    const gain = await page.locator(".cd-gains .cd-gain").first().innerText();
    check(gain.trim() === `+${due.coins}`, `results show ${gain}`);
    log(
      `race ${title} with ${after.lastGadget}: place ${place}, ` +
        `+${due.coins} coins, ${due.boxes} boxes, now ${after.coins} coins` +
        `${due.advanced ? ", through" : ""}${due.cupWon ? ", CUP WON" : ""}`,
    );
    return { ...due, place };
  }

  /** Greets every new friend who has come, if there is one. */
  async greet(picture = ""): Promise<void> {
    const window = this.page.locator(".cd-win");
    // It opens a moment after its screen.
    await this.page.waitForTimeout(500);
    while (await window.count()) {
      await this.page.locator(".cd-win.named canvas").waitFor();
      if (picture) await this.shot(picture);
      // The taps of a double tap do not count.
      else await this.page.waitForTimeout(700);
      await this.tap("Hooray!");
      await this.page.waitForTimeout(150);
    }
  }

  /** From home: opens every box there is. */
  async openBoxes(picture = ""): Promise<void> {
    await this.tap(/^Boxes/);
    await this.screen("box");
    if (picture) await this.shot(`${picture}-box`);
    for (;;) {
      const before = await this.save();
      await this.tap("Open the box");
      await this.page.locator(".cd-prize-card").waitFor({ timeout: 20_000 });
      const after = await this.save();
      check(
        boxCount(after) === boxCount(before) - 1,
        "a box was not taken once",
      );
      const prize = await this.page.locator(".cd-prize-card h2").innerText();
      log(`box: ${prize}, ${before.coins} to ${after.coins} coins`);
      if (picture) await this.shot(`${picture}-prize`, 1200);
      if (boxCount(after) === 0) break;
      await this.tap(/Next box/);
    }
    await this.tap("Done");
    await this.screen("home");
  }

  async hint(): Promise<string> {
    const el = this.page.locator(".cd-home-panel .hint");
    return (await el.count())
      ? ((await el.first().innerText()).split("\n")[0]?.trim() ?? "")
      : "none";
  }
}

const count = { runs: 0, races: 0 };
const pace: string[] = [];
const mark = (step: string) =>
  pace.push(
    `${step.padEnd(28)} ${String(count.runs).padStart(4)} runs ${String(count.races).padStart(4)} races`,
  );

async function play(browser: Browser): Promise<void> {
  const rng = createRng(SEED);
  const me = await Player.open(browser, "play", {
    query: `speed=${process.env.PLAY_SPEED ?? 8}`,
  });
  const { page } = me;
  await me.screen("players");
  await me.shot("players");
  await page.getByLabel("Name your critter").fill("Mia");
  await me.tap("fox");
  await me.tap("Play");
  await me.screen("home");
  await me.shot("home-new");
  log(`first hint: ${await me.hint()}`);

  /** A run or two from home; the skill is the one that pulses. */
  const training = async (runs: number, picture = "") => {
    await me.tap("Train");
    await me.screen("train");
    if (picture) await me.shot(`${picture}-tiles`);
    for (let i = 0; i < runs; i++) {
      // A child taps the one that pulses.
      const skill = await page
        .locator(".tr-tile.hint")
        .first()
        .getAttribute("aria-label", { timeout: 2000 })
        .catch(() => "Run");
      await me.train(
        (skill ?? "Run").toLowerCase() as Terrain,
        i === 0 ? picture : "",
      );
      count.runs++;
      // Before the first race one run leads home.
      const first = (await me.save()).racesRun === 0;
      await me.tap("Done");
      if (!first) continue;
      await me.screen("home");
      if (i + 1 === runs) return;
      await me.tap("Train");
      await me.screen("train");
    }
    await me.tap("Back");
    await me.screen("home");
  };

  /** Spends coins as a child would: a level up when offered, then the shop. */
  const spend = async (picture = "") => {
    let p = await me.save();
    /** A tile with a mark; a new player does not have all tiles yet. */
    const marked = (name: RegExp) =>
      page.getByRole("button", { name }).filter({ hasText: "!" });
    const gadgets = marked(/^Gadgets/);
    if (await gadgets.count()) {
      await gadgets.tap();
      await me.screen("gadgets");
      if (picture) await me.shot(`${picture}-gadgets`);
      const card = page.locator(".cd-item:has(.cd-item-up)").first();
      await card.tap();
      if (picture) await me.shot(`${picture}-sheet`);
      await me.tap(/^Level up/);
      const after = await me.save();
      check(after.coins < p.coins, "a level up cost nothing");
      log(`level up: ${p.coins} to ${after.coins} coins`);
      if (picture) await me.shot(`${picture}-levelled`);
      p = after;
      await me.tap("Close");
      await me.tap("Back");
      await me.screen("home");
    }
    const shop = marked(/^Shop/);
    if (await shop.count()) {
      await shop.tap();
      await me.screen("shop");
      await me.shot("shop");
      // It opens where there is something to buy; the gadgets are asked here.
      await page.getByRole("tab", { name: "Gadgets" }).tap();
      const items = page.locator(".cd-shop-items .cd-item");
      for (let i = 0; i < (await items.count()); i++) {
        await items.nth(i).tap();
        const buy = page.locator(".cd-sheet-act:enabled");
        if (await buy.count()) {
          await buy.tap();
          const after = await me.save();
          check(after.coins < p.coins, "a gadget cost nothing");
          log(`bought a gadget: ${p.coins} to ${after.coins} coins`);
          await me.shot("bought");
          await me.tap("Close");
          break;
        }
        await me.tap("Close");
      }
      await me.tap("Back");
      await me.screen("home");
    }
  };

  /** Buys the first hat and sees that it is worn and paid once. */
  const dressUp = async () => {
    const before = await me.save();
    await me.tap(/^Shop/);
    await me.screen("shop");
    await page.getByRole("tab", { name: "Hats" }).tap();
    // A box may have given one already, so take one that has a price.
    await page.locator(".cd-shop-items .cd-item:has(.cd-price)").first().tap();
    await me.shot("shop-hats");
    const buy = page.locator(".cd-shop-act .cd-btn.green:enabled");
    if (await buy.count()) {
      await buy.tap();
      const after = await me.save();
      const hat = activeOwned(after).hat;
      const paid = before.coins - after.coins;
      check(hat !== null && paid === cosmeticPrice(hat), "hat not paid once");
      log(`bought ${hat}: ${before.coins} to ${after.coins} coins`);
      await me.shot("shop-hat-worn");
    } else log(`no coins for a hat: ${before.coins}`);
    await me.tap("Back");
    await me.screen("home");
  };

  let pictures = 0;
  const seen = new Set<string>();
  const once = (name: string) => {
    if (seen.has(name)) return "";
    seen.add(name);
    return name;
  };
  mark("home");
  await training(2, "train");
  log(`hint after training: ${await me.hint()}`);
  let topThree = false;
  let wonAt = -1;
  while (count.races < RACE_LIMIT) {
    const p = await me.save();
    const cup = p.cup;
    const race = p.steps[cup] as number;
    if (cup > 0 && race >= 2) break;
    await me.toCups();
    if (once(`cups${cup}`)) await me.shot(`cups-${cup + 1}`);
    await me.tap(new RegExp(`^Race ${race + 1}:`));
    await me.screen("setup");
    if (once(`setup${cup}${race}`))
      await me.shot(`setup-${cup + 1}-${race + 1}`);
    const out = await me.race(cup, race, once(`race-${cup + 1}-${race + 1}`));
    count.races++;
    if (out.place <= 3 && !topThree) {
      topThree = true;
      mark("first top 3");
    }
    if (out.advanced) mark(`cup ${cup + 1} race ${race + 1} cleared`);
    if (out.cupWon) {
      wonAt = count.races;
      await me.shot("cup-won");
      if (rng.next() < 0.5) await me.reload("the cup party");
      else {
        await me.tap("Hooray!");
        await me.shot("new-friend");
        await me.tap("Hooray!");
        await me.shot("cup-results");
        await me.tap("Home");
      }
    } else {
      if (pictures++ < 3) await me.shot(`results-place${out.place}`, 1500);
      if (!out.advanced && once("retry")) {
        // Straight back in, as the big button says.
        await me.tap("Retry");
        await me.screen("setup");
        await me.shot("retry-setup");
        await me.tap("Back");
        await me.tap("Back");
        // A replay may be lost before the first race is cleared.
        if ((await me.save()).steps.some((n) => n > 0)) await me.tap("Back");
      } else if (rng.next() < 0.35) await me.reload("the results");
      else await me.tap("Home");
    }
    await me.screen("home");
    log(`hint: ${await me.hint()}`);
    if ((await me.save()).boxes > 0) await me.openBoxes(once("first"));
    // The cup's coins go to a hat first, all others to level ups.
    if (wonAt === count.races) await dressUp();
    await spend(once("spend"));
    if (wonAt === count.races) {
      // On with the new friend.
      for (let i = 0; i < 8; i++) {
        const now = await me.save();
        if (now.activeCritter === CUPS[0]?.prizeSpecies) break;
        await me.tap("Next critter");
      }
      const now = activeOwned(await me.save());
      log(`playing on with ${now.name} ${JSON.stringify(now.stats)}`);
      check(now.speciesId === CUPS[0]?.prizeSpecies, "new friend not found");
      await me.shot("home-friend");
    }
    if (rng.next() < 0.2) await me.reload("home");
    await training(2, wonAt === count.races ? once("friend-train") : "");
  }
  check(wonAt > 0, "cup 1 was not won");
  mark("end");
  await me.context.close();
  console.log(`\nPace, ${BOT} bot, seed ${SEED}\n${pace.join("\n")}\n`);
}

/** Someone who has just opened this cup and trained for it, with good gadgets. */
function playerAt(cup: number, race: number): Profile {
  const p = createProfile("Mia", "fox", "mia");
  const skill = Math.round((CUPS[cup]?.ceiling ?? 20) * 0.75);
  const species = CUPS.slice(0, cup).flatMap((c) => c.prizeSpecies ?? []);
  const critters = [...p.critters.map((c) => c.speciesId), ...species].map(
    (s) => newCritter(s, skill),
  );
  return {
    ...p,
    cup,
    critters,
    activeCritter: critters.at(-1)?.speciesId ?? "fox",
    steps: CUPS.map((_, i) => (i < cup ? 5 : i === cup ? race : 0)),
    gadgets: Object.fromEntries(
      GADGETS.filter((g) => tierOpenFrom[g.tier] <= cup).map((g) => [
        g.id,
        Math.min(3, TIER_INFO[g.tier].topLevel),
      ]),
    ),
    trophies: CUPS.slice(0, cup).map((c) => c.id),
    coins: 300 * cup,
    racesRun: 6 * cup + race,
    seenHints: ["train", "box", "upgrade"],
  };
}

async function themes(browser: Browser): Promise<void> {
  for (const [i, cup] of CUPS.entries()) {
    const rules = cup.races.flatMap((r, n) => (r.rule ? [n] : []));
    for (const sideways of [false, true]) {
      const race = (sideways ? rules.at(-1) : rules[0]) ?? 0;
      const name = `${cup.theme}${sideways ? "-wide" : ""}`;
      const me = await Player.open(browser, name, {
        profiles: [playerAt(i, race)],
        sideways,
        query: "speed=1.5",
      });
      await me.screen("home");
      await me.shot("home");
      await me.toCups();
      await me.shot("cups");
      await me.tap(new RegExp(`^Race ${race + 1}:`));
      await me.screen("setup");
      await me.shot("setup");
      const rule = cup.races[race]?.rule;
      const box = me.page.locator(".cd-rule");
      check(
        (await box.count()) === (rule ? 1 : 0),
        `${name}: rule ${rule} not shown in the setup`,
      );
      if (rule) check(await box.isVisible(), `${name}: rule ${rule} hidden`);
      // Frames all along the race, then its results.
      await me.tap("Go!");
      const phase = (want: string) =>
        me.page.waitForFunction(
          (w) => window.__critterDash?.phase === w,
          want,
          { timeout: 120_000 },
        );
      await phase("countdown");
      await me.shot("countdown", 900);
      await phase("racing");
      for (let n = 1; n <= 9; n++) {
        const now = await me.page.evaluate(() => window.__critterDash?.phase);
        if (now !== "racing") break;
        await me.shot(`race${n}`, 1900);
      }
      await phase("finished");
      await me.shot("finish", 300);
      await me.screen("results");
      await me.shot("results", 1200);
      log(`${name}: race ${race + 1}, rule ${rule ?? "none"}`);
      await me.context.close();
    }
  }
}

async function memory(browser: Browser): Promise<void> {
  // Five more players, to each of whom two friends are still to come.
  const hosts = ["Ada", "Ben", "Cleo", "Dan", "Eve"].map((name): Profile => {
    const p = playerAt(3, 1);
    const welcome = ["otter", "goat"];
    return { ...p, id: name, name, album: { ...p.album, welcome } };
  });
  const me = await Player.open(browser, "memory", {
    profiles: [playerAt(5, 4), ...hosts],
    query: "speed=30",
  });
  const cdp = await me.context.newCDPSession(me.page);
  await me.screen("players");
  await me.tap(/^Mia/);
  type Held = { contexts: number; buffers: number; textures: number };
  const count = async (what: string): Promise<Held> => {
    await me.page.waitForTimeout(600);
    const gl = await me.page.evaluate(() =>
      (window as unknown as { __webgl(): Held }).__webgl(),
    );
    await cdp.send("HeapProfiler.collectGarbage");
    const { usedSize } = await cdp.send("Runtime.getHeapUsage");
    log(
      `${what}: ${gl.contexts} contexts, ${gl.buffers} buffers, ` +
        `${gl.textures} textures, ${(usedSize / 1e6).toFixed(1)} MB`,
    );
    return gl;
  };
  /** Something drawn for the first time may add a few buffers once; a leak adds
   * some every round. */
  const ONCE = 4;
  const steady = (what: string, early?: Held, late?: Held) => {
    if (early && late)
      for (const k of ["contexts", "buffers", "textures"] as const)
        check(
          late[k] <= early[k] + (k === "buffers" ? ONCE : 0),
          `${what}: ${k} grew from ${early[k]} to ${late[k]}`,
        );
  };
  /** The friends page, one friend large and others after it, stickers. */
  const album = async () => {
    await me.tap(/^Album/);
    await me.screen("album");
    await me.page.getByRole("tab", { name: /^Friends, \d+ of 14/ }).tap();
    await me.page.locator("[data-friend=otter]").tap();
    const stage = me.page.locator(".cd-friend .cd-stage.shown canvas");
    await stage.tap({ position: { x: 200, y: 260 } });
    // On to one that is not the racer already.
    const choose = me.page.getByRole("button", { name: "Choose" });
    do {
      await me.tap("Next friend");
      await me.page.waitForTimeout(100);
    } while (!(await choose.count()));
    await me.tap("Choose");
    await me.tap("Back");
    await me.page.getByRole("tab", { name: /^Stickers/ }).tap();
    await me.tap("Back");
    await me.screen("home");
  };
  const rows: Held[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    await me.screen("home");
    await me.greet();
    await me.tap("Train");
    await me.train(
      (["run", "swim", "climb", "fly"] as const)[i % 4] as Terrain,
    );
    await me.tap("Done");
    await me.tap("Back");
    await me.screen("home");
    await me.greet();
    await me.toCups();
    // Every race of the last cup in turn, as each builds another world.
    await me.tap(new RegExp(`^Race ${(i % 4) + 1}:`));
    await me.race(5, i % 4);
    await me.tap("Home");
    await me.screen("home");
    await me.greet();
    await album();
    await me.tap(/^Change player/);
    await me.screen("players");
    await me.page.locator(".cd-players .cd-stage.shown").waitFor();
    await me.tap(/^Mia/);
    await me.screen("home");
    rows.push(await count(`round ${i + 1}`));
  }
  // The first rounds fill the caches; after them nothing may grow.
  steady("rounds", rows[Math.min(4, rows.length - 1)], rows.at(-1));

  // New friends: each comes out of its bush in a scene of its own.
  const wins: Held[] = [];
  for (const { name } of hosts) {
    await me.tap(/^Change player/);
    await me.screen("players");
    await me.tap(new RegExp(`^${name}`));
    await me.page.locator(".cd-win.named canvas").waitFor();
    await me.greet();
    await me.screen("home");
    await album();
    wins.push(await count(`new friends of ${name}`));
  }
  steady("new friends", wins[1], wins.at(-1));
  await me.context.close();
}

async function storage(browser: Browser): Promise<void> {
  const broken = await Player.open(browser, "broken", {
    init: () => {
      if (!localStorage.getItem("critter-dash-save-backup"))
        localStorage.setItem("critter-dash-save", '{"version":1,"profiles":[{');
    },
  });
  await broken.screen("players");
  await broken.page.getByLabel("Name your critter").fill("Mia");
  await broken.tap("Play");
  await broken.screen("home");
  const kept = await broken.page.evaluate(() =>
    localStorage.getItem("critter-dash-save-backup"),
  );
  check(kept !== null, "a broken save was not kept as a backup");
  await broken.reload("home after a broken save");
  await broken.context.close();

  const blocked = await Player.open(browser, "blocked", {
    init: () => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("blocked", "SecurityError");
        },
      });
    },
  });
  await blocked.screen("players");
  await blocked.page.getByLabel("Name your critter").fill("Mia");
  await blocked.tap("Play");
  await blocked.screen("home");
  await blocked.tap("Race");
  await blocked.tap(/^Race 1:/);
  await blocked.tap("Go!");
  await blocked.screen("results");
  log("storage: broken and blocked both play");
  await blocked.context.close();
}

/** Every mode from a modest, a middling and a full save, three races each. */
async function modes(browser: Browser): Promise<void> {
  for (const [cup, race] of [
    [1, 0],
    [3, 2],
    [5, 4],
  ] as const) {
    const others = [playerAt(0, 1), playerAt(cup, 0)].map((p, i) => ({
      ...p,
      id: `other${i}`,
      name: ["Ben", "Ada"][i] as string,
    }));
    const name = `modes${cup + 1}`;
    const me = await Player.open(browser, name, {
      profiles: [playerAt(cup, race), ...others],
      sideways: cup === 3,
      query: "speed=25",
    });
    const enter = async (mode: string) => {
      // Stickers may have brought a friend, who comes first on home.
      await me.greet();
      await me.tap("Race");
      await me.screen("races");
      await me.tap(mode);
    };
    /** Closes the window of a new friend, if there is one. */
    const welcome = () => me.greet("new-friend");
    await me.tap(/^Mia/);
    await me.screen("home");

    await enter("Wild Race");
    for (let i = 0; i < 4; i++) {
      await me.screen("setup");
      if (i === 1) await me.tap("New track");
      await me.raceOf({ mode: "wild", seed: 0 });
      await me.tap("Race on");
    }
    await me.tap("Back");
    await me.tap("Back");

    await enter("Special event");
    await me.screen("event");
    await me.tap(/^Round 1:/);
    await me.screen("setup");
    const week = weekOf(dayOf(new Date()));
    await me.raceOf({ mode: "event", week, round: 0 });
    await me.tap("Home");
    await me.screen("home");

    await enter("Skill Trails");
    for (const [i, terrain] of (
      ["run", "swim", "climb", "fly"] as const
    ).entries()) {
      await me.screen("trails");
      await me.page.locator(`.cd-trail-tabs button.t-${terrain}`).tap();
      const step = i % (cup + 1);
      await me.tap(new RegExp(`^Race ${step + 1}:`));
      await me.raceOf({ mode: "trail", terrain, step });
      await welcome();
      await me.tap("Back");
    }
    await me.tap("Back");
    await me.tap("Back");

    await enter("Relay");
    for (let i = 0; i < 3; i++) {
      await me.screen("relays");
      const step = i % cup;
      await me.tap(new RegExp(`^Race ${step + 1}:`));
      await me.raceOf({ mode: "relay", step });
      await welcome();
      await me.tap("Back");
    }
    await me.tap("Back");
    await me.tap("Back");
    await enter("Family Race");
    for (let i = 0; i < 3; i++) {
      await me.screen("setup");
      const ids = ["mia", "other0", "other1"].slice(0, i === 2 ? 2 : 3);
      if (i === 1) await me.page.getByRole("switch").tap();
      if (i === 2) await me.tap("Ada");
      const before = await me.saves();
      await me.tap("Go!");
      await me.screen("results");
      const placed = await me.page
        .locator(".cd-places li.member")
        .evaluateAll((rows) =>
          rows.map((li) => [
            li.querySelector(".cd-place-name")?.textContent ?? "",
            Number(li.querySelector("b")?.textContent),
          ]),
        );
      const places = Object.fromEntries(
        placed.map(([n, place]) => [
          before.find((p) => p.name === n)?.id ?? "",
          Number(place),
        ]),
      );
      const due = settleFamily(
        before,
        {
          mode: "family",
          seed: 0,
          fair: i === 0,
          players: ids.map((profileId) => ({ profileId, gadgetId: null })),
        },
        places,
        dayOf(new Date()),
      );
      const saved = await me.saves();
      check(due.winner !== "", `${name}: family places are incomplete`);
      check(
        same(
          due.profiles.map((p, n) =>
            (ids.includes(p.id) ? withRace : withStickers)(p, saved[n]),
          ),
          saved,
        ),
        `${name}: family race ${i + 1} was not paid exactly once`,
      );
      log(`family race: ${JSON.stringify(places)}, winner ${due.winner}`);
      if (i < 2) await me.tap("Again!");
    }
    await me.shot("family-results");
    await me.context.close();
  }
}

const PARTS = { play, themes, memory, modes, storage };
type Part = keyof typeof PARTS;
const wanted = process.argv.slice(2);
const parts = (Object.keys(PARTS) as Part[]).filter(
  (p) => wanted.length === 0 || wanted.includes(p),
);
if (parts.length === 0)
  throw new Error(`Parts: ${Object.keys(PARTS).join(", ")}`);

const serverUp = () =>
  fetch(BASE).then(
    (r) => r.ok,
    () => false,
  );
let vite: ChildProcess | null = null;
if (!(await serverUp())) {
  vite = spawn("npx", ["vite"], { stdio: "ignore" });
  for (let i = 0; i < 50 && !(await serverUp()); i++)
    await new Promise((r) => setTimeout(r, 200));
}
mkdirSync("review-out", { recursive: true });
// The real graphics card where there is one; without it, games run very slowly.
const browser = await chromium.launch({
  args: ["--use-angle=gl", "--ignore-gpu-blocklist"],
});
try {
  for (const part of parts) {
    log(`== ${part}`);
    await PARTS[part](browser).catch((e) => problem(`${part} stopped: ${e}`));
  }
} finally {
  await browser.close();
  vite?.kill();
}
console.log(
  problems.length
    ? `${problems.length} problems:\n  ${problems.join("\n  ")}`
    : "No problems.",
);
if (problems.length) process.exitCode = 1;
