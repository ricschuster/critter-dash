import { describe, expect, it } from "vitest";
import { GameStore } from "../../src/app/store";
import {
  ALBUM_PAGES,
  awardAlbum,
  FRIEND_REWARDS,
  friendProgress,
  GOALS,
  GOALS_PER_PAGE,
  goalCoins,
  goalProgress,
  hasSticker,
  markPageSeen,
  markWelcomed,
  pageGoals,
  pageProgress,
} from "../../src/core/album";
import { openBox } from "../../src/core/boxes";
import {
  ALBUM_COSMETIC_IDS,
  COSMETIC_IDS,
  cosmeticPrice,
} from "../../src/core/cosmetics";
import { findSpecies } from "../../src/core/critters";
import { PLAYER_LANE } from "../../src/core/cups";
import { raceInput } from "../../src/core/modes";
import { findOwned, newProfile, type Profile } from "../../src/core/profile";
import { applyRace, applyTraining } from "../../src/core/rewards";
import {
  loadSave,
  SAVE_KEY,
  type SaveStorage,
  writeSave,
} from "../../src/core/save";
import { buyCosmetic, wear } from "../../src/core/shop";
import { racerFor, simulateRace } from "../../src/core/simulation";
import { countRace } from "../../src/core/tally";
import { HAT_IDS } from "../../src/view/critters/hats";

const fresh = () => newProfile("p", "Mia", "fox");

function storageOf(...profiles: unknown[]) {
  const data = new Map([[SAVE_KEY, JSON.stringify({ version: 1, profiles })]]);
  const storage: SaveStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
  return storage;
}
const load = (raw: unknown) => loadSave(storageOf(raw)).profiles[0] as Profile;

/** With these stickers in the album, and nothing else done. */
const withStickers = (ids: readonly string[]): Profile => {
  const p = fresh();
  return { ...p, album: { ...p.album, earned: [...ids] } };
};
const first = (n: number) => GOALS.slice(0, n).map((g) => g.id);

describe("the goals", () => {
  it("are forty, eight a page, each with a target and coins", () => {
    expect(GOALS).toHaveLength(40);
    expect(new Set(GOALS.map((g) => g.id)).size).toBe(40);
    for (const { id } of ALBUM_PAGES)
      expect(pageGoals(id)).toHaveLength(GOALS_PER_PAGE);
    for (const g of GOALS) {
      expect(g.target).toBeGreaterThan(0);
      expect(g.coins).toBeGreaterThan(0);
      expect(g.words.length).toBeLessThanOrEqual(28);
      if ("critter" in g.art) expect(findSpecies(g.art.critter)).toBeDefined();
    }
  });

  it("have nothing for a new player and never need a second one", () => {
    const p = fresh();
    expect(awardAlbum(p)).toBe(p);
    for (const g of GOALS) {
      expect(goalProgress(p, g)).toBeLessThan(g.target);
      expect(g.words.toLowerCase()).not.toMatch(/family|lose|today|daily/);
    }
  });

  it("give a few stickers in the first minutes", () => {
    let p = applyTraining(fresh(), "run", 3).profile;
    p = openBox(applyRace(p, 0, 0, 1).profile, 1).profile;
    expect(awardAlbum(p).album.earned).toEqual(
      expect.arrayContaining(["train-1", "perfect-1", "race-1", "box-1"]),
    );
  });
});

describe("an award", () => {
  it("pays once and marks the sticker as new until its page is seen", () => {
    const p = { ...fresh(), racesRun: 1 };
    const out = awardAlbum(p);
    expect(out.coins).toBe(p.coins + goalCoins(["race-1"]));
    expect(out.album.fresh).toEqual(["race-1"]);
    expect(awardAlbum(out)).toBe(out);
    expect(markPageSeen(out, "silly")).toBe(out);
    expect(pageProgress(out, "racing")).toEqual({ have: 1, of: 8, fresh: 1 });
    expect(markPageSeen(out, "racing").album.fresh).toEqual([]);
  });

  it("keeps a sticker when its count goes down again", () => {
    const rich = awardAlbum({ ...fresh(), coins: 1000 });
    expect(hasSticker(rich, "rich")).toBe(true);
    const poor = { ...rich, coins: 0 };
    expect(awardAlbum(poor)).toBe(poor);
    expect(
      goalProgress(poor, GOALS.find((g) => g.id === "rich") as never),
    ).toBe(1000);
  });

  it("goes on when one reward meets the next goal", () => {
    const out = awardAlbum({ ...fresh(), coins: 995, racesRun: 1 });
    expect(out.album.earned).toEqual(["race-1", "rich"]);
  });

  it.each(ALBUM_PAGES)("gives $reward for a full $id page", (page) => {
    const ids = pageGoals(page.id).map((g) => g.id);
    expect(awardAlbum(withStickers(ids.slice(1))).cosmetics).toEqual([]);
    const p = awardAlbum(withStickers(ids));
    expect(p.cosmetics).toEqual([page.reward]);
    const { hat, colour } = findOwned(
      wear(p, "fox", page.reward),
      "fox",
    ) as never as { hat: string; colour: string };
    expect([hat, colour]).toContain(page.reward);
  });

  it("gives what neither the shop nor a box has", () => {
    expect(ALBUM_PAGES.map((x) => x.reward).sort()).toEqual(
      [...ALBUM_COSMETIC_IDS].sort(),
    );
    const rich = { ...fresh(), coins: 9999 };
    for (const id of ALBUM_COSMETIC_IDS) {
      expect(COSMETIC_IDS).not.toContain(id);
      expect(cosmeticPrice(id)).toBeNull();
      expect(buyCosmetic(rich, id)).toBe(rich);
      if (id !== "pearl") expect(HAT_IDS).toContain(id);
    }
  });
});

describe("new friends", () => {
  it("are those of the design note", () => {
    expect(FRIEND_REWARDS.map((f) => [f.source, f.count, f.speciesId])).toEqual(
      [
        ["stickers", 12, "turtle"],
        ["stickers", 28, "frog"],
        ["stars", 3, "koala"],
        ["stars", 6, "bat"],
        ["boxes", 10, "pig"],
        ["wear", 8, "monkey"],
        ["events", 1, "penguin"],
        ["visitors", 5, "seal"],
        ["gadgets", 12, "octopus"],
        ["streak", 6, "cougar"],
        ["events", 3, "lion"],
        ["festival", 15, "reindeer"],
        ["festival", 15, "easter-bunny"],
        ["festival", 15, "spider"],
      ],
    );
  });

  // Hazel stands in for a species the game has, whatever is built by now.
  const known = [
    { source: "stickers", count: 3, speciesId: "hedgehog" },
  ] as const;
  const unknown = [
    { source: "stickers", count: 3, speciesId: "yeti" },
  ] as const;

  it("join at the count and wait to be welcomed", () => {
    const two = awardAlbum(withStickers(first(2)), known);
    expect(findOwned(two, "hedgehog")).toBeUndefined();
    const three = awardAlbum(withStickers(first(3)), known);
    expect(findOwned(three, "hedgehog")?.stats.run).toBe(11);
    expect(three.album.welcome).toEqual(["hedgehog"]);
    expect(awardAlbum(three, known)).toBe(three);
    expect(markWelcomed(three, "hedgehog").album.welcome).toEqual([]);
  });

  it("the game does not know are passed over, and come once it does", () => {
    const before = awardAlbum(withStickers(first(3)), unknown);
    expect(before.critters).toHaveLength(3);
    expect(before.album.welcome).toEqual([]);
    expect(friendProgress(before, unknown)[0]).toMatchObject({
      known: false,
      owned: false,
    });
    // The same save, in a game where the species is there.
    const after = awardAlbum(load(before), known);
    expect(after.album.welcome).toEqual(["hedgehog"]);
  });

  it("also come for stars", () => {
    const p = fresh();
    const stars = [5, 5, 4, 0, 0, 0];
    const reward = [
      { source: "stars", count: 2, speciesId: "barn-owl" },
    ] as const;
    const out = awardAlbum({ ...p, modes: { ...p.modes, stars } }, reward);
    expect(findOwned(out, "barn-owl")).toBeDefined();
  });
});

describe("the counts", () => {
  it("follow training, boxes and races", () => {
    let p = applyTraining(fresh(), "swim", 3).profile;
    p = applyTraining(p, "swim", 1).profile;
    p = openBox({ ...p, boxes: 1 }, 1).profile;
    const input = raceInput(p, { mode: "cup", cup: 1, race: 1 }, null, 3);
    const result = simulateRace(input);
    const { tally } = countRace(p, result, PLAYER_LANE).album;
    const won = racerFor(result, PLAYER_LANE).place === 1;
    expect(tally).toMatchObject({
      runs: 2,
      perfect: { run: 0, swim: 1, climb: 0, fly: 0 },
      boxes: 1,
      wins: won ? 1 : 0,
      trained: ["fox"],
      raced: ["fox"],
      rules: ["rain"],
      gadgets: [],
    });
  });

  it("see a win by a whisker", () => {
    const p = fresh();
    const input = raceInput(p, { mode: "cup", cup: 0, race: 0 }, null, 1);
    const result = simulateRace(input);
    const [winner, second] = [1, 2].map((n) =>
      result.racers.find((r) => r.place === n),
    );
    if (!winner || !second) throw new Error("racers");
    const by = (gap: number) => {
      second.finishTime = winner.finishTime + gap;
      return countRace(p, result, winner.lane).album.tally.whiskers;
    };
    expect([by(0.2), by(0.5)]).toEqual([1, 0]);
  });
});

describe("the album in the save", () => {
  /** A save from before the album. */
  const old = (() => {
    let p = fresh();
    for (let i = 0; i < 12; i++) p = applyTraining(p, "run", 2).profile;
    for (let race = 0; race < 5; race++) p = applyRace(p, 0, race, 1).profile;
    const { album: _, ...raw } = p;
    return raw;
  })();

  it("starts an old save with what its past shows", () => {
    const p = load(old);
    expect(p.album.earned).toEqual([]);
    expect(p.album.tally).toMatchObject({
      wins: 1,
      trained: ["fox"],
      boxes: 0,
    });
    expect(p.album.tally.runs).toBeGreaterThan(0);
    expect(p.album.tally.runs).toBeLessThanOrEqual(12);
  });

  it("gives an old save its stickers as one batch, once", () => {
    const storage = storageOf(old);
    const store = new GameStore(storage);
    const p = store.profile as Profile;
    expect(p.album.earned).toEqual(
      expect.arrayContaining(["race-1", "win-1", "train-1", "friend-4"]),
    );
    expect(p.album.fresh).toEqual(p.album.earned);
    expect(p.coins).toBe(old.coins + goalCoins(p.album.earned));
    // No row of toasts: the count on the album button says it.
    expect(store.hasNews).toBe(false);
    expect(new GameStore(storage).profile).toEqual(p);
  });

  it("round trips", () => {
    const p = awardAlbum(load(old));
    const storage = storageOf();
    writeSave(storage, { version: 1, profiles: [p] });
    expect(loadSave(storage).profiles).toEqual([p]);
  });

  it("repairs bad parts", () => {
    const { album } = load({
      ...fresh(),
      album: {
        earned: ["race-1", "race-1", "moon", 4],
        fresh: ["race-1", "win-1"],
        welcome: ["fox", "dragon"],
        tally: {
          runs: -3,
          perfect: { run: "x", swim: 2.7 },
          wins: Number.MAX_VALUE,
          trained: ["fox", "dragon"],
          gadgets: "all",
          rules: ["mud", "lava"],
        },
      },
    });
    expect(album).toEqual({
      earned: ["race-1"],
      fresh: ["race-1"],
      welcome: ["fox"],
      tally: {
        runs: 0,
        perfect: { run: 0, swim: 2, climb: 0, fly: 0 },
        wins: 1_000_000,
        whiskers: 0,
        silly: 0,
        boxes: 0,
        trained: ["fox"],
        raced: [],
        gadgets: [],
        rules: ["mud"],
      },
    });
  });

  it("tells the player of new stickers only", () => {
    const store = new GameStore(storageOf(fresh(), { ...fresh(), id: "q" }));
    store.selectPlayer("p");
    store.updateAll((all) => all.map((p) => ({ ...p, racesRun: 1 })));
    expect(store.hasNews).toBe(true);
    expect(store.takeNews()).toEqual(["race-1"]);
    expect(store.hasNews).toBe(false);
    expect(store.profiles.map((p) => p.album.earned)).toEqual([
      ["race-1"],
      ["race-1"],
    ]);
  });
});
