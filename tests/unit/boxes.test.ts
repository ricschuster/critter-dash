/** The four kinds of box (docs/design/11_playtest_wishes.md, A). */
import { describe, expect, it } from "vitest";
import {
  FESTIVAL_COINS,
  LEGENDARY_COINS,
  openBox,
  type Prize,
} from "../../src/core/boxes";
import {
  BOX_KINDS,
  type BoxKind,
  boxCount,
  boxesOf,
  nextBox,
} from "../../src/core/boxKinds";
import {
  COSMETIC_IDS,
  findWearable,
  wearablesFrom,
} from "../../src/core/cosmetics";
import { CUPS } from "../../src/core/cups";
import { findGadget, GADGETS } from "../../src/core/gadgets";
import { findHabitatItem, HABITAT_ITEMS } from "../../src/core/habitat";
import { type RaceRef, settle } from "../../src/core/modes";
import { newProfile, type Profile } from "../../src/core/profile";
import { applyRace, cupScale } from "../../src/core/rewards";
import { dayFrom, FESTIVALS, findFestival } from "../../src/core/season";

const fresh = (cup = 0): Profile => ({
  ...newProfile("p", "Mia", "fox"),
  cup,
  steps: CUPS.map((_, i) => (i < cup ? 5 : 0)),
});
const holding = (p: Profile, kind: BoxKind, n: number): Profile =>
  kind === "surprise"
    ? { ...p, boxes: n }
    : { ...p, specialBoxes: { ...p.specialBoxes, [kind]: n } };

/** Opens boxes of a kind one after the other. */
function openMany(start: Profile, kind: BoxKind, n: number, day?: number) {
  let p = holding(start, kind, n);
  const prizes: Prize[] = [];
  for (let seed = 0; seed < n; seed++) {
    const before = p;
    const { prize, profile } = openBox(p, seed, kind, day);
    if (!prize) throw new Error("no prize");
    expect(boxesOf(profile, kind)).toBe(boxesOf(before, kind) - 1);
    expect(profile.coins).toBe(before.coins + prize.coins);
    prizes.push(prize);
    p = profile;
  }
  expect(p.album.tally.boxes).toBe(n);
  return { p, prizes };
}
const newThings = (prizes: readonly Prize[]) =>
  prizes.flatMap((x) => (x.kind === "coins" || x.duplicate ? [] : [x.id]));

describe("a thousand boxes", () => {
  it.each(BOX_KINDS)("%s: never empty, nothing new twice", (kind) => {
    const { p, prizes } = openMany(fresh(5), kind, 1000);
    const ids = newThings(prizes);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(p.cosmetics).size).toBe(p.cosmetics.length);
    expect(new Set(p.habitatOwned).size).toBe(p.habitatOwned.length);
    for (const x of prizes)
      if (x.kind === "coins" || x.duplicate) expect(x.coins).toBeGreaterThan(0);
  });

  it("surprise: brings all that is for sale to wear, and no more", () => {
    const { p, prizes } = openMany(fresh(5), "surprise", 1000);
    expect([...p.cosmetics].sort()).toEqual([...COSMETIC_IDS].sort());
    expect(p.habitatOwned).toEqual([]);
    const gadgets = prizes.filter((x) => x.kind === "gadget").length;
    expect(gadgets / 1000).toBeCloseTo(0.6, 1);
  });

  it("cute: new things until all are there, then coins", () => {
    const { p, prizes } = openMany(fresh(1), "cute", 1000);
    const all =
      COSMETIC_IDS.length + wearablesFrom("cute").length + HABITAT_ITEMS.length;
    expect(newThings(prizes)).toHaveLength(all);
    expect(newThings(prizes.slice(0, all))).toHaveLength(all);
    expect(prizes.slice(all).every((x) => x.kind === "coins")).toBe(true);
    for (const id of p.cosmetics)
      expect(["shop", "cute", undefined]).toContain(findWearable(id)?.from);
    // All sorts turn up early on.
    const early = new Set(
      Array.from({ length: 200 }, (_, seed) => {
        const { prize } = openBox(holding(fresh(), "cute", 1), seed, "cute");
        if (prize?.kind === "item") return "item";
        const id = prize?.kind === "cosmetic" ? prize.id : "";
        return findWearable(id)?.from ?? "colour";
      }),
    );
    expect([...early].sort()).toEqual(["colour", "cute", "item", "shop"]);
  });

  it("legendary: never a double while something is missing", () => {
    for (const cup of [0, 1, 2, 5]) {
      const { p, prizes } = openMany(fresh(cup), "legendary", 1000);
      const things = GADGETS.filter(
        (g) => g.tier === "sparkle" || (g.tier === "sunburst" && cup >= 2),
      ).map((g) => g.id);
      const all = [...things, ...wearablesFrom("legendary").map((w) => w.id)];
      expect(newThings(prizes.slice(0, all.length)).sort()).toEqual(all.sort());
      for (const x of prizes.slice(all.length))
        expect(x).toEqual({ kind: "coins", coins: LEGENDARY_COINS });
      expect(p.pity).toEqual({ splash: 0, sparkle: 0 });
    }
  });

  it("legendary: half gadgets, half things to wear", () => {
    const p = holding(fresh(5), "legendary", 1);
    const kinds = Array.from(
      { length: 1000 },
      (_, seed) => openBox(p, seed, "legendary").prize,
    );
    const gadgets = kinds.filter((x) => x?.kind === "gadget");
    expect(gadgets.length / 1000).toBeCloseTo(0.5, 1);
    const top = gadgets.filter(
      (x) => x?.kind === "gadget" && x.tier === "sunburst",
    );
    expect(top.length).toBeGreaterThan(50);
    expect(top.length).toBeLessThan(gadgets.length / 2);
  });

  it("festival: the four things of the one that runs, then coins", () => {
    for (const f of FESTIVALS) {
      const month = { spring: 3, summer: 7, lantern: 10, winter: 12 }[f.id];
      const day = dayFrom(2027, month, 20);
      const { prizes } = openMany(fresh(2), "festival", 1000, day);
      expect(newThings(prizes.slice(0, 4)).sort()).toEqual(
        [...f.wearables, f.item].sort(),
      );
      const coins = Math.round(FESTIVAL_COINS * cupScale(2));
      for (const x of prizes.slice(4))
        expect(x).toEqual({ kind: "coins", coins });
    }
  });

  it("festival: outside one the things of the last", () => {
    const p = holding(fresh(), "festival", 1);
    const { prize } = openBox(p, 3, "festival", dayFrom(2027, 2, 1));
    const { wearables, item } = findFestival("winter");
    expect([...wearables, item]).toContain(prize && "id" in prize && prize.id);
  });
});

describe("the boxes of a player", () => {
  it("are counted together and opened kind by kind", () => {
    let p = fresh();
    expect([boxCount(p), nextBox(p)]).toEqual([0, null]);
    for (const kind of BOX_KINDS)
      expect(openBox(p, 1, kind)).toEqual({ profile: p, prize: null });
    p = {
      ...p,
      boxes: 2,
      specialBoxes: { cute: 1, legendary: 0, festival: 3 },
    };
    expect(boxCount(p)).toBe(6);
    const order: BoxKind[] = [];
    for (let kind = nextBox(p); kind; kind = nextBox(p)) {
      order.push(kind);
      p = openBox(p, order.length, kind).profile;
    }
    expect(order).toEqual([
      ...["surprise", "surprise", "cute"],
      ...["festival", "festival", "festival"],
    ]);
  });
});

describe("where the special ones come from", () => {
  it("cup race 3 has a Cute Box, the final a Legendary one", () => {
    let p = fresh();
    const won = [0, 1, 2, 3, 4].map((race) => {
      const out = applyRace(p, 0, race, 1);
      p = out.profile;
      return [out.boxes, out.special];
    });
    expect(won).toEqual([
      [1, {}],
      [1, {}],
      [1, { cute: 1 }],
      [1, {}],
      [2, { legendary: 1 }],
    ]);
    expect(p.boxes).toBe(4);
    expect(p.specialBoxes).toEqual({ cute: 1, legendary: 1, festival: 0 });
    expect(applyRace(p, 0, 2, 1)).toMatchObject({ boxes: 0, special: {} });
  });

  it("so has a Star Cup win", () => {
    const base = { ...fresh(5), steps: [5, 5, 5, 5, 5, 5] };
    const p = { ...base, modes: { ...base.modes, stars: [4, 2, 0, 0, 0, 0] } };
    const out = settle(p, { mode: "star", cup: 0, race: 4 }, 1);
    expect(out).toMatchObject({ boxes: 2, special: { legendary: 1 } });
    expect(boxCount(out.profile)).toBe(2);
    const third = settle(p, { mode: "star", cup: 1, race: 2 }, 1);
    expect(third).toMatchObject({ boxes: 1, special: {} });
  });

  it("every second present with a box", () => {
    const p = fresh(1);
    let [plain, cute] = [0, 0];
    for (let day = 20_000; day < 21_000; day++) {
      const ref: RaceRef = { mode: "visit", day };
      const out = settle(p, ref, 6);
      expect(boxCount(out.profile)).toBe(out.boxes);
      if (out.special.cute) cute++;
      else plain += out.boxes;
      expect(out.present?.special).toEqual(out.special);
    }
    expect(plain).toBeGreaterThan(70);
    expect(cute).toBeGreaterThan(70);
    expect(Math.abs(plain - cute)).toBeLessThan(50);
  });

  it("holds only things the game knows", () => {
    for (const x of openMany(fresh(5), "cute", 80).prizes) {
      if (x.kind === "item") expect(findHabitatItem(x.id)).toBeDefined();
      if (x.kind === "gadget") expect(findGadget(x.id)).toBeDefined();
    }
  });
});
