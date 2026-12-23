/** Four places to wear something (docs/design/11_playtest_wishes.md, B). */

import { type BufferGeometry, SkinnedMesh } from "three";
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
import { HAT_IDS, hatGeometry } from "../../src/view/critters/hats";
import { MORE_HATS } from "../../src/view/critters/moreHats";
import { partsFor, SPECIES_IDS } from "../../src/view/critters/species";
import {
  WEAR_IDS,
  wearAlone,
  wearGeometry,
} from "../../src/view/critters/wear";
import type { Effects } from "../../src/view/effects";
import { createGadgetModel } from "../../src/view/gadgetModels";
import { createHabitatView } from "../../src/view/habitat";

/** The twelve hats of the beta are from before there was a limit. */
const isOld = (id: string) => HAT_IDS.includes(id) && !(id in MORE_HATS);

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

describe("art", () => {
  const triangles = (g: BufferGeometry) =>
    (g.getIndex()?.count ?? g.getAttribute("position").count) / 3;
  /** Every number in it is one: a single NaN would spoil the sum. */
  const sound = (g: BufferGeometry) =>
    ["position", "normal", "color"].every((name) => {
      let sum = 0;
      for (const x of g.getAttribute(name).array) sum += Math.abs(x);
      return Number.isFinite(sum);
    });

  it.each(SLOTS)(
    "exists for every %s, on every species, and is light",
    (slot) => {
      const all = wearablesFor(slot).map((w) => w.id);
      expect([...WEAR_IDS[slot]].sort()).toEqual([...all].sort());
      for (const id of all) {
        const alone = wearAlone(id);
        expect(alone && triangles(alone.geometry), id).toBeGreaterThan(50);
        for (const species of slot === "hat" ? ["fox"] : SPECIES_IDS) {
          const g =
            slot === "hat"
              ? hatGeometry(id)
              : wearGeometry(slot, id, species, partsFor(species, "#a08060"));
          if (!g) throw new Error(`No ${id} on ${species}`);
          expect(sound(g), `${id} on ${species}`).toBe(true);
          if (!isOld(id)) expect(triangles(g), id).toBeLessThanOrEqual(1600);
        }
      }
    },
    20_000,
  );

  it("is nothing for an unknown id", () => {
    expect(hatGeometry("nope")).toBeNull();
    expect(wearAlone("nope")).toBeNull();
  });

  it("is one mesh, and gives way to gadgets", () => {
    for (const speciesId of SPECIES_IDS) {
      const model = createCritterModel({
        id: "x",
        name: "",
        speciesId,
        colour: "#a08060",
        stats: { run: 0, swim: 0, climb: 0, fly: 0 },
        hat: "crown",
        wear: { neck: "red-scarf", face: "sunglasses", back: "red-cape" },
      });
      let mesh: SkinnedMesh | null = null;
      let meshes = 0;
      model.root.traverse((o) => {
        if (!(o instanceof SkinnedMesh)) return;
        mesh = o;
        meshes++;
      });
      expect(meshes).toBe(1);
      const bones = (mesh as unknown as SkinnedMesh).skeleton.bones;
      const hidden = () => bones.filter((b) => b.scale.x < 0.01).length;
      for (const id of ["snail-turbo", "bubble-snorkel"]) {
        const gadget = createGadgetModel(id);
        model.attach(gadget.slot, gadget.object);
        model.update(0.1, "run", 0, 5);
        expect(hidden(), id).toBe(1);
        model.detach(gadget.slot);
        expect(hidden()).toBe(0);
      }
    }
  });
});

describe("festival things for the home", () => {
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
