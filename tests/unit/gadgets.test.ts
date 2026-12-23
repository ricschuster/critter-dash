import { describe, expect, it } from "vitest";
import {
  findGadget,
  GADGETS,
  gadgetAtLevel,
  levelCost,
  PUFF_FLOATIES,
  TIER_INFO,
  tierOpenFrom,
  validateGadget,
} from "../../src/core/gadgets";

describe("Puff Floaties", () => {
  it("has the design note numbers", () => {
    expect(PUFF_FLOATIES).toEqual({
      id: "puff-floaties",
      name: "Puff Floaties",
      tier: "sprout",
      terrains: ["swim"],
      boost: 0.2,
      uses: 3,
      secondsPerUse: 3,
      chargeSeconds: 0,
    });
  });
  it("validates", () => {
    expect(validateGadget(PUFF_FLOATIES)).toEqual([]);
  });
  it("flags invalid values", () => {
    expect(validateGadget({ ...PUFF_FLOATIES, terrains: [] })).not.toEqual([]);
    expect(validateGadget({ ...PUFF_FLOATIES, boost: 0 })).not.toEqual([]);
    expect(validateGadget({ ...PUFF_FLOATIES, uses: 0 })).not.toEqual([]);
    expect(validateGadget({ ...PUFF_FLOATIES, secondsPerUse: 0 })).not.toEqual(
      [],
    );
    expect(validateGadget({ ...PUFF_FLOATIES, chargeSeconds: -1 })).not.toEqual(
      [],
    );
    expect(
      validateGadget({ ...PUFF_FLOATIES, tier: "x" as never }),
    ).not.toEqual([]);
  });
});

describe("the gadget list", () => {
  it("has 23 valid gadgets with unique ids, four of them sprout", () => {
    expect(GADGETS).toHaveLength(23);
    expect(new Set(GADGETS.map((g) => g.id)).size).toBe(23);
    for (const g of GADGETS) expect(validateGadget(g)).toEqual([]);
    expect(GADGETS.filter((g) => g.tier === "sprout")).toHaveLength(4);
    expect(findGadget("duck-boat")?.terrains).toEqual(["swim", "run"]);
    expect(findGadget("nope")).toBeUndefined();
  });
  it("has the nine of the playtest wishes with their tiers and terrains", () => {
    const wanted = {
      "banana-slide": ["splash", "run", "swim"],
      "paper-plane": ["splash", "fly"],
      "yoyo-rope": ["splash", "climb"],
      "jelly-jet": ["sparkle", "swim"],
      "pogo-mushroom": ["sparkle", "climb", "run"],
      "bee-balloon": ["sparkle", "fly", "climb"],
      "teapot-rocket": ["sunburst", "run", "climb"],
      "moon-bubble": ["sunburst", "swim", "fly"],
      "disco-wheels": ["sunburst", "run", "swim"],
    };
    for (const [id, [tier, ...terrains]] of Object.entries(wanted)) {
      const g = findGadget(id);
      expect(g?.tier, id).toBe(tier);
      expect(g?.terrains, id).toEqual(terrains);
      expect(gadgetAtLevel(id, 99).boost, id).toBeGreaterThan(g?.boost ?? 1);
    }
  });
  it("gives multi-terrain gadgets 0.7 times the boost", () => {
    expect(findGadget("frog-springs")?.boost).toBeCloseTo(0.196, 9);
    expect(findGadget("cloud-whale")?.boost).toBeCloseTo(0.315, 9);
  });
  it("adds two boost points a level, clamped to the top level", () => {
    expect(gadgetAtLevel("puff-floaties", 1)).toEqual(PUFF_FLOATIES);
    expect(gadgetAtLevel("puff-floaties", 3).boost).toBe(0.24);
    expect(gadgetAtLevel("puff-floaties", 99).boost).toBe(0.26);
    expect(gadgetAtLevel("comet-carrot", 10).boost).toBe(0.495);
    expect(() => gadgetAtLevel("nope", 1)).toThrow();
  });
  it("prices levels and opens tiers by cup", () => {
    expect(levelCost("sprout", 2)).toBe(80);
    expect(levelCost("sunburst", 3)).toBe(300);
    expect(TIER_INFO.sparkle.topLevel).toBe(8);
    expect(tierOpenFrom).toEqual({
      sprout: 0,
      splash: 0,
      sparkle: 1,
      sunburst: 3,
    });
  });
});
