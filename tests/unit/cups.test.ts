import { describe, expect, it } from "vitest";
import { M1_CRITTERS, power, SPECIES } from "../../src/core/critters";
import {
  CUPS,
  cupRaceInput,
  PLAYER_LANE,
  SAME_GADGET_MAX,
  validateCup,
} from "../../src/core/cups";
import { balance, gadgetBestShare } from "../../src/core/harness";
import { simulateRace } from "../../src/core/simulation";
import { trackRefSeconds, validateTrack } from "../../src/core/tracks";
import type { Critter } from "../../src/core/types";
import { buildTrackPath } from "../../src/view/trackPath";

const tracks = CUPS.flatMap((c) => c.races.map((r) => r.track));

describe("cups", () => {
  it("are six, with the ceilings, themes and prizes of the note", () => {
    expect(CUPS.map((c) => [c.id, c.ceiling, c.prizeSpecies])).toEqual([
      ["meadow", 20, "otter"],
      ["beach", 35, "hare"],
      ["autumn", 50, "goat"],
      ["canyon", 65, "red-panda"],
      ["snow", 80, "puffin"],
      ["night", 100, null],
    ]);
    for (const c of CUPS) expect(c.theme).toBe(c.id);
    for (const c of CUPS) expect(validateCup(c)).toEqual([]);
  });

  it("have 30 valid tracks with unique ids and names", () => {
    expect(tracks).toHaveLength(30);
    expect(new Set(tracks.map((t) => t.id)).size).toBe(30);
    expect(new Set(tracks.map((t) => t.name)).size).toBe(30);
    for (const t of tracks) {
      expect(validateTrack(t)).toEqual([]);
      expect(trackRefSeconds(t)).toBeGreaterThanOrEqual(28);
    }
  });

  it.each(tracks)(
    "$id builds a path that stays above the start ground",
    (t) => {
      const path = buildTrackPath(t);
      for (const p of path.points) {
        expect(Number.isFinite(p.y + p.z)).toBe(true);
        // Swims dip 0.6 m.
        expect(p.y).toBeGreaterThanOrEqual(-0.6 - 1e-6);
      }
    },
  );

  it("have special rules on one or two races from cup 2", () => {
    const counts = CUPS.map((c) => c.races.filter((r) => r.rule).length);
    expect(counts[0]).toBe(0);
    for (const n of counts.slice(1)) {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(2);
    }
  });

  it("gives rivals different gadgets where another one helps", () => {
    for (const { track, rivals } of CUPS.slice(1).flatMap((c) => c.races)) {
      const ids = rivals.map((r) => r.gadget?.id);
      // One of the five picks badly, and may carry a third of the same.
      for (const id of ids) {
        const same = ids.filter((x) => x === id).length;
        expect(same, track.id).toBeLessThanOrEqual(SAME_GADGET_MAX + 1);
      }
      expect(new Set(ids).size, track.id).toBeGreaterThanOrEqual(3);
    }
    const all = CUPS.flatMap((c) => c.races.flatMap((r) => r.rivals));
    const worn = new Set(all.map((r) => r.gadget?.id));
    // Not all 23, but old and new ones of every tier.
    expect(worn.size).toBeGreaterThanOrEqual(18);
  });

  it("flags a broken cup", () => {
    const cup = CUPS[0];
    if (!cup) throw new Error("cup");
    expect(validateCup({ ...cup, races: cup.races.slice(1) })).not.toEqual([]);
    expect(validateCup({ ...cup, ceiling: 30 })).not.toEqual([]);
    expect(validateCup({ ...cup, prizeSpecies: "dragon" })).not.toEqual([]);
  });
});

describe("cupRaceInput", () => {
  const strong: Critter = {
    ...(M1_CRITTERS[0] as Critter),
    stats: { run: 90, swim: 90, climb: 3, fly: 20 },
  };

  it("puts the player in lane 2 with stats clamped to the ceiling", () => {
    const input = cupRaceInput(1, 1, strong, null, 5);
    expect(input.seed).toBe(5);
    expect(input.rule).toBe("rain");
    expect(input.entries.map((e) => e.lane)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(input.entries[PLAYER_LANE]?.critter.stats).toEqual({
      run: 35,
      swim: 35,
      climb: 3,
      fly: 20,
    });
    expect(strong.stats.run).toBe(90);
    expect(simulateRace(input).racers).toHaveLength(6);
  });

  it("omits the rule on a plain race and rejects a missing race", () => {
    expect("rule" in cupRaceInput(0, 0, strong, null, 1)).toBe(false);
    expect(() => cupRaceInput(6, 0, strong, null, 1)).toThrow();
  });

  it("uses known species for rivals", () => {
    const ids = new Set(SPECIES.map((s) => s.id));
    for (const c of CUPS)
      for (const r of c.races)
        for (const rival of r.rivals)
          expect(ids.has(rival.critter.speciesId)).toBe(true);
  });
});

// Smaller samples than `npm run tune`, so the bounds have a few points of slack.
describe("balance targets", () => {
  it.each(CUPS.map((c, i) => [c.name, i] as const))("%s", (_name, i) => {
    const b = balance(i, 300, 1);
    if (b.newTop3 !== null) {
      expect(b.newTop3).toBeGreaterThanOrEqual(0.43);
      expect(b.newTop3).toBeLessThanOrEqual(0.67);
    }
    expect(b.finalAt75).toBeGreaterThanOrEqual(0.47);
    expect(b.finalAt75).toBeLessThanOrEqual(0.68);
    expect(b.finalAt100).toBeGreaterThanOrEqual(0.75);
    if (b.entryTop3 !== null) expect(b.entryTop3).toBeGreaterThanOrEqual(0.7);
  });

  it("each final is the hardest, or nearly", () => {
    for (const cup of CUPS) {
      const strength = cup.races.map((r) =>
        r.rivals.reduce((sum, { critter }) => sum + power(critter), 0),
      );
      const final = strength.at(-1) as number;
      expect(final).toBeGreaterThan((strength[0] as number) * 1.2);
      expect(final).toBeGreaterThanOrEqual(0.98 * Math.max(...strength));
    }
  });

  it("every gadget is best somewhere in its tier", () => {
    for (const tier of ["sprout", "splash", "sparkle", "sunburst"] as const) {
      for (const share of Object.values(gadgetBestShare(tier)))
        expect(share).toBeGreaterThanOrEqual(0.099);
    }
  });

  it("no gadget is best on much more than half the tracks in its tier", () => {
    for (const tier of ["sprout", "splash", "sparkle", "sunburst"] as const) {
      for (const share of Object.values(gadgetBestShare(tier)))
        expect(share).toBeLessThanOrEqual(0.6);
    }
  });
});
