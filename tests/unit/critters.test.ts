import { describe, expect, it } from "vitest";
import {
  leaningFactor,
  M1_CRITTERS,
  power,
  SPECIES,
  STARTER_SPECIES,
  startingStats,
  validateCritter,
} from "../../src/core/critters";
import { RIVAL_SPECIES } from "../../src/core/modes/rivals";
import type { Critter, Species, Terrain } from "../../src/core/types";
import { SPECIES_IDS } from "../../src/view/critters/species";
import { QUIRK_IDS } from "../../src/view/quirks";

const sp = (id: string): Species => {
  const s = SPECIES.find((x) => x.id === id);
  if (!s) throw new Error(id);
  return s;
};
const factors = (id: string) =>
  (["run", "swim", "climb", "fly"] as Terrain[]).map((t) =>
    leaningFactor(sp(id), t),
  );

/** Won outside the cups, in the order they joined. */
const LATER = [
  "turtle",
  "frog",
  "koala",
  "bat",
  "pig",
  "cougar",
  "lion",
  "penguin",
  "monkey",
  "seal",
  "octopus",
  "reindeer",
  "easter-bunny",
  "spider",
];

describe("species leanings", () => {
  it("beaver: run 1.03, swim 1.08, climb 0.92, fly 1", () => {
    expect(factors("beaver")).toEqual([1.03, 1.08, 0.92, 1]);
  });
  it("fox: run 1.08, swim 0.92, climb 1.03, fly 1", () => {
    expect(factors("fox")).toEqual([1.08, 0.92, 1.03, 1]);
  });
  it("flying squirrel: run 1, swim 0.92, climb 1.03, fly 1.08", () => {
    expect(factors("flying-squirrel")).toEqual([1, 0.92, 1.03, 1.08]);
  });
});

describe("the later species", () => {
  it("lean as the design note says", () => {
    const leanings = LATER.map((id) => {
      const s = sp(id);
      return [s.strong, s.second, s.weak];
    });
    expect(leanings).toEqual([
      ["swim", "climb", "run"],
      ["run", "swim", "fly"],
      ["climb", "swim", "fly"],
      ["fly", "climb", "run"],
      ["run", "swim", "climb"],
      ["climb", "run", "swim"],
      ["run", "climb", "fly"],
      ["swim", "run", "fly"],
      ["climb", "run", "swim"],
      ["swim", "fly", "climb"],
      ["swim", "climb", "fly"],
      ["fly", "run", "climb"],
      ["run", "climb", "swim"],
      ["climb", "fly", "run"],
    ]);
    // The three of the festivals stand last.
    expect(SPECIES.slice(-3).map((s) => s.id)).toEqual(LATER.slice(-3));
  });
  it("never race as made-up rivals, so the balance stays as tuned", () => {
    const pool = RIVAL_SPECIES.map((s) => s.id);
    expect(pool).toHaveLength(8);
    for (const id of LATER) expect(pool).not.toContain(id);
  });
});

describe("all species", () => {
  it("have names, colours and one helpful and one silly quirk", () => {
    expect(SPECIES.map((s) => s.name)).toEqual([
      "Bodo",
      "Finn",
      "Sky",
      "Ollie",
      "Hattie",
      "Gus",
      "Ruby",
      "Pip",
      "Hazel",
      "Otto",
      "Tilda",
      "Fred",
      "Kiki",
      "Bruno",
      "Paula",
      "Cora",
      "Leo",
      "Pablo",
      "Momo",
      "Selma",
      "Olga",
      "Rune",
      "Flops",
      "Wilma",
    ]);
    for (const s of SPECIES) {
      expect(s.colour).toMatch(/^#[0-9a-f]{6}$/);
      expect(new Set([s.strong, s.second, s.weak]).size).toBe(3);
      expect(s.quirks.map((q) => q.helpful)).toEqual([true, false]);
    }
    const quirks = SPECIES.flatMap((s) => s.quirks.map((q) => q.id));
    expect(new Set(quirks).size).toBe(2 * SPECIES.length);
    // Every quirk has its joke in the race view, and no joke is left over.
    expect([...QUIRK_IDS].sort()).toEqual([...quirks].sort());
    expect([...SPECIES_IDS].sort()).toEqual(SPECIES.map((s) => s.id).sort());
  });
  it("start at 7, 6, 5 and 4", () => {
    expect(startingStats(sp("fox"))).toEqual({
      run: 7,
      climb: 6,
      fly: 5,
      swim: 4,
    });
    expect(STARTER_SPECIES).toEqual(["beaver", "fox", "flying-squirrel"]);
  });
});

describe("M1 critters", () => {
  it("has six that validate with distinct colours", () => {
    expect(M1_CRITTERS).toHaveLength(6);
    for (const c of M1_CRITTERS) expect(validateCritter(c)).toEqual([]);
    expect(new Set(M1_CRITTERS.map((c) => c.colour)).size).toBe(6);
  });
  it("powers match the design note", () => {
    expect(M1_CRITTERS.map((c) => c.name)).toEqual([
      "Bodo",
      "Bea",
      "Finn",
      "Fay",
      "Sky",
      "Sol",
    ]);
    expect(M1_CRITTERS.map(power)).toEqual([56, 36, 50, 34, 52, 32]);
  });
});

describe("validateCritter", () => {
  const good = M1_CRITTERS[0] as Critter;
  it("flags bad stats", () => {
    expect(
      validateCritter({ ...good, stats: { ...good.stats, run: -1 } }),
    ).not.toEqual([]);
    expect(
      validateCritter({ ...good, stats: { ...good.stats, swim: 101 } }),
    ).not.toEqual([]);
    expect(
      validateCritter({ ...good, stats: { ...good.stats, fly: 1.5 } }),
    ).not.toEqual([]);
  });
  it("flags unknown species, empty name and bad colour", () => {
    expect(validateCritter({ ...good, speciesId: "dragon" })).not.toEqual([]);
    expect(validateCritter({ ...good, name: " " })).not.toEqual([]);
    expect(validateCritter({ ...good, colour: "red" })).not.toEqual([]);
    expect(validateCritter({ ...good, colour: "#fff" })).not.toEqual([]);
  });
});
