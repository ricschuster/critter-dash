import { describe, expect, it } from "vitest";
import {
  buyHabitatItem,
  clearHabitatSpot,
  emptyHabitat,
  HABITAT_ITEMS,
  HABITAT_SPOTS,
  placeHabitatItem,
} from "../../src/core/habitat";
import {
  createProfile,
  loadSave,
  SAVE_KEY,
  type SaveStorage,
  writeSave,
} from "../../src/core/save";

const rich = () => ({ ...createProfile("Kit", "fox", "k"), coins: 1000 });

function storageWith(profile: unknown): SaveStorage {
  const data = new Map([
    [SAVE_KEY, JSON.stringify({ version: 1, profiles: [profile] })],
  ]);
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}
const load = (profile: unknown) => loadSave(storageWith(profile)).profiles[0];

describe("habitat items", () => {
  it("has three for each spot, priced 100 to 800", () => {
    expect(HABITAT_ITEMS).toHaveLength(18);
    expect(new Set(HABITAT_ITEMS.map((i) => i.id)).size).toBe(18);
    expect(new Set(HABITAT_ITEMS.map((i) => i.name)).size).toBe(18);
    for (const spot of HABITAT_SPOTS)
      expect(HABITAT_ITEMS.filter((i) => i.spot === spot)).toHaveLength(3);
    for (const { price } of HABITAT_ITEMS) {
      expect(price).toBeGreaterThanOrEqual(100);
      expect(price).toBeLessThanOrEqual(800);
    }
  });
});

describe("buying and placing", () => {
  it("pays once and places apart from buying", () => {
    const p = rich();
    const bought = buyHabitatItem(p, "duck-pond");
    expect(bought.coins).toBe(850);
    expect(bought.habitatOwned).toEqual(["duck-pond"]);
    expect(bought.habitat).toEqual(emptyHabitat());
    expect(p.habitatOwned).toEqual([]);
    expect(buyHabitatItem(bought, "duck-pond")).toBe(bought);
    const placed = placeHabitatItem(bought, "duck-pond");
    expect(placed.habitat.water).toBe("duck-pond");
    expect(placeHabitatItem(placed, "duck-pond")).toBe(placed);
  });

  it("returns the same profile for what is not allowed", () => {
    const poor = { ...rich(), coins: 149 };
    expect(buyHabitatItem(poor, "duck-pond")).toBe(poor);
    expect(buyHabitatItem(poor, "moon-base")).toBe(poor);
    expect(placeHabitatItem(poor, "duck-pond")).toBe(poor);
    expect(placeHabitatItem(poor, "moon-base")).toBe(poor);
    expect(clearHabitatSpot(poor, "water")).toBe(poor);
  });

  it("swaps owned items freely and clears a spot", () => {
    let p = rich();
    for (const id of ["duck-pond", "bubble-spring"])
      p = placeHabitatItem(buyHabitatItem(p, id), id);
    expect(p.habitat.water).toBe("bubble-spring");
    const swapped = placeHabitatItem(p, "duck-pond");
    expect(swapped.habitat.water).toBe("duck-pond");
    expect(swapped.coins).toBe(p.coins);
    const cleared = clearHabitatSpot(swapped, "water");
    expect(cleared.habitat.water).toBeNull();
    expect(cleared.habitatOwned).toEqual(["duck-pond", "bubble-spring"]);
  });
});

describe("habitat in the save", () => {
  it("round trips", () => {
    const p = placeHabitatItem(buyHabitatItem(rich(), "kites"), "kites");
    const storage = storageWith(null);
    writeSave(storage, { version: 1, profiles: [p] });
    expect(loadSave(storage).profiles).toEqual([p]);
  });

  it("starts empty for a save from before the habitat", () => {
    const { habitat: _h, habitatOwned: _o, ...old } = rich();
    expect(load(old)).toEqual(rich());
  });

  it("drops unknown, unowned and misplaced items", () => {
    const p = load({
      ...rich(),
      habitatOwned: ["kites", "kites", "moon-base", 4, "swing"],
      habitat: {
        sky: "kites",
        house: "swing",
        water: "duck-pond",
        tree: 7,
        attic: "swing",
      },
    });
    expect(p?.habitatOwned).toEqual(["kites", "swing"]);
    expect(p?.habitat).toEqual({ ...emptyHabitat(), sky: "kites" });
    expect(load({ ...rich(), habitat: 5, habitatOwned: "x" })).toEqual(rich());
  });
});
