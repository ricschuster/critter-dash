/** Four places to wear something (docs/design/11_playtest_wishes.md, B). */
import { describe, expect, it } from "vitest";
import {
  COSMETIC_IDS,
  cosmeticPrice,
  findHat,
  HATS,
  SLOTS,
  WEARABLES,
  wearablesFor,
  wearablesFrom,
} from "../../src/core/cosmetics";
import {
  buyHabitatItem,
  emptyHabitat,
  FESTIVAL_ITEMS,
  findHabitatItem,
  HABITAT_ITEMS,
  placeHabitatItem,
} from "../../src/core/habitat";
import {
  activeOwned,
  newProfile,
  type Profile,
  toRaceCritter,
} from "../../src/core/profile";
import {
  buyCosmetic,
  dressed,
  isWorn,
  price,
  takeOff,
  wear,
  wornIn,
} from "../../src/core/shop";
import { createCritterModel } from "../../src/view/critterModels";
import { hatGeometry } from "../../src/view/critters/hats";
import type { Effects } from "../../src/view/effects";
import { createHabitatView } from "../../src/view/habitat";

const fresh = (extra: Partial<Profile> = {}): Profile => ({
  ...newProfile("p", "Mia", "fox"),
  ...extra,
});
const everything = WEARABLES.map((w) => w.id);

describe("the list", () => {
  it("has the counts of the note, with ids and names of their own", () => {
    expect(new Set(everything).size).toBe(WEARABLES.length);
    expect(new Set(WEARABLES.map((w) => w.name)).size).toBe(WEARABLES.length);
    expect(SLOTS.map((s) => wearablesFor(s, "shop").length)).toEqual([
      16, 7, 5, 4,
    ]);
    const others = ["album", "cute", "legendary"] as const;
    expect(others.map((f) => wearablesFrom(f).length)).toEqual([4, 4, 4]);
    expect(HATS.every((h) => findHat(h.id) === h)).toBe(true);
    expect(findHat("red-scarf")).toBeUndefined();
    expect(price("unicorn-horn")).toBe(300);
    expect(price("red-cape")).toBe(200);
  });

  it("sells only what is from the shop", () => {
    const p = fresh({ coins: 1e6 });
    for (const w of WEARABLES) {
      const sold = w.from === "shop";
      expect(w.price > 0).toBe(sold);
      expect(COSMETIC_IDS.includes(w.id)).toBe(sold);
      expect(cosmeticPrice(w.id)).toBe(sold ? w.price : null);
      expect(buyCosmetic(p, w.id) !== p).toBe(sold);
    }
    for (const i of FESTIVAL_ITEMS) {
      expect(HABITAT_ITEMS).not.toContain(i);
      expect(buyHabitatItem(p, i.id)).toBe(p);
    }
  });
});

describe("wearing", () => {
  const p = fresh({ cosmetics: everything });
  const on = (q: Profile) => activeOwned(q);

  it("puts one thing in each place, and takes each off", () => {
    let q = p;
    for (const id of ["crown", "red-scarf", "sunglasses", "red-cape"])
      q = wear(q, "fox", id);
    expect(on(q)).toMatchObject({
      hat: "crown",
      wear: { neck: "red-scarf", face: "sunglasses", back: "red-cape" },
    });
    expect(q.critters.filter((c) => c.wear)).toHaveLength(1);
    const critter = toRaceCritter(q, on(q));
    expect([critter.hat, critter.wear]).toEqual(["crown", on(q).wear]);
    expect(critter.stats).toEqual(on(p).stats);
    q = wear(q, "fox", "bow-tie");
    expect(wornIn(on(q), "neck")).toBe("bow-tie");
    expect([isWorn(on(q), "bow-tie"), isWorn(on(q), "red-scarf")]).toEqual([
      true,
      false,
    ]);
    // No hat, as before; the others stay.
    q = wear(q, "fox", null);
    expect([on(q).hat, wornIn(on(q), "back")]).toEqual([null, "red-cape"]);
    for (const slot of SLOTS) q = takeOff(q, "fox", slot);
    expect(on(q)).toEqual(on(p));
    expect(takeOff(q, "fox", "face")).toBe(q);
    expect("wear" in toRaceCritter(q, on(q))).toBe(false);
  });

  it("needs the thing, but trying on does not", () => {
    const poor = fresh();
    expect(wear(poor, "fox", "red-scarf")).toBe(poor);
    expect(dressed(on(poor), "red-scarf").wear).toEqual({ neck: "red-scarf" });
    expect(dressed(on(poor), "sunny").colour).toBe("sunny");
    expect(dressed(on(poor), "nope")).toBe(on(poor));
  });
});

describe("things the view may have no art for", () => {
  it("do not break a critter", () => {
    for (const w of wearablesFor("hat")) {
      expect(() => hatGeometry(w.id)).not.toThrow();
      const { colour, stats } = toRaceCritter(fresh(), activeOwned(fresh()));
      const critter = { id: "x", name: "", speciesId: "fox", colour, stats };
      const worn = { neck: "red-scarf", back: "bat-cape" };
      expect(() =>
        createCritterModel({ ...critter, hat: w.id, wear: worn }),
      ).not.toThrow();
    }
  });

  it("do not break the meadow", () => {
    const effects = { burst() {} } as unknown as Effects;
    for (const { id, spot } of FESTIVAL_ITEMS) {
      expect(findHabitatItem(id)?.spot).toBe(spot);
      const p = placeHabitatItem(fresh({ habitatOwned: [id] }), id);
      expect(p.habitat[spot]).toBe(id);
      const view = createHabitatView(effects, emptyHabitat());
      expect(() => {
        view.set(p.habitat);
        view.update(1, 0.1);
        view.dispose();
      }).not.toThrow();
    }
  });
});
