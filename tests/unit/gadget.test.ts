import { describe, expect, it } from "vitest";
import {
  findSpecies,
  leaningFactor,
  M1_CRITTERS,
} from "../../src/core/critters";
import { PUFF_FLOATIES } from "../../src/core/gadgets";
import { racerFor, SIM_CONFIG, simulateRace } from "../../src/core/simulation";
import { TRACKS } from "../../src/core/tracks";
import type { Critter, Gadget, RaceInput, Track } from "../../src/core/types";
import { raceWhy } from "../../src/core/why";

const cfg = { ...SIM_CONFIG, wobble: 0, quirkChance: 0 };
const ref: Critter = {
  id: "ref",
  name: "Ref",
  speciesId: "fox",
  colour: "#000000",
  stats: { run: 12, swim: 12, climb: 12, fly: 12 },
};
const species = findSpecies("fox");
if (!species) throw new Error("fox");
const swimLean = leaningFactor(species, "swim");
const trackNamed = (name: string): Track => {
  const t = TRACKS.find((x) => x.name === name);
  if (!t) throw new Error(name);
  return t;
};
const race = (track: Track, gadget: Gadget | null) =>
  simulateRace(
    { track, seed: 1, entries: [{ critter: ref, gadget, lane: 0 }] },
    cfg,
  );
const gEvents = (res: ReturnType<typeof race>) =>
  res.events.flatMap((e) =>
    e.type === "gadgetFire" || e.type === "gadgetEnd" ? [e] : [],
  );
const ends = (res: ReturnType<typeof race>) =>
  gEvents(res).flatMap((e) => (e.type === "gadgetEnd" ? [e] : []));

describe("Puff Floaties", () => {
  // Boosted metres (a use is 3 reference seconds, 13.5 m of swimming), and
  // whether each use was cut short by the end of a swim.
  const EXPECTED: Record<string, [number, boolean[]]> = {
    "Meadow Mix": [13.5 + 9 + 13.5, [false, true, false]],
    "Splash Run": [3 * 13.5, [false, false, false]],
  };
  for (const [name, [metres, cuts]] of Object.entries(EXPECTED)) {
    it(`${name}: 3 uses of 3 reference seconds`, () => {
      const res = race(trackNamed(name), PUFF_FLOATIES);
      const r = racerFor(res, 0);
      expect(r.gadgetSaved).toBeCloseTo(metres / 27 / swimLean, 9);
      expect(r.gadgetUsesFired).toBe(3);
      const e = ends(res);
      expect(e.map((x) => x.use)).toEqual([1, 2, 3]);
      expect(e.map((x) => x.cutShort)).toEqual(cuts);
      const none = race(trackNamed(name), null);
      expect(none.racers[0]?.finishTime).toBeCloseTo(
        r.finishTime + r.gadgetSaved,
        9,
      );
    });
  }

  it("Sprint Field: nothing fires and results match no gadget", () => {
    const track = trackNamed("Sprint Field");
    const a = race(track, PUFF_FLOATIES);
    const b = race(track, null);
    expect(racerFor(a, 0).gadgetSaved).toBe(0);
    expect(racerFor(a, 0).gadgetUsesFired).toBe(0);
    expect(gEvents(a)).toHaveLength(0);
    expect(a).toEqual({ ...b, input: a.input });
  });

  it("fires only on swim, at most 13.5 m per use", () => {
    for (const track of TRACKS) {
      const res = race(track, PUFF_FLOATIES);
      const perUse: number[] = [];
      for (const s of racerFor(res, 0).segments) {
        if (!s.gadgetActive) continue;
        const sec = track.sections[s.sectionIndex];
        expect(sec && sec.kind === "swim").toBe(true);
        perUse.push(s.endDist - s.startDist);
      }
      expect(perUse.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(
        40.5 + 1e-9,
      );
      for (const d of perUse) expect(d).toBeLessThanOrEqual(13.5 + 1e-9);
    }
  });
});

describe("charging and carrying", () => {
  const swimTrack: Track = {
    theme: "meadow",
    id: "t",
    name: "T",
    cupCeiling: 20,
    sections: [
      { kind: "run", refSeconds: 3 },
      { kind: "swim", refSeconds: 2 },
      { kind: "swim", refSeconds: 4 },
      { kind: "run", refSeconds: 3 },
    ],
  };

  it("a charging gadget gives no boost for its charge distance", () => {
    const charging: Gadget = {
      ...PUFF_FLOATIES,
      chargeSeconds: 10 / 4.5,
    };
    const res = race(trackNamed("Meadow Mix"), charging);
    const segs = racerFor(res, 0).segments;
    const first = segs.findIndex((s) => track0Swim(s.sectionIndex));
    const s0 = segs[first];
    const s1 = segs[first + 1];
    expect(s0?.gadgetActive).toBe(false);
    expect((s0?.endDist ?? 0) - (s0?.startDist ?? 0)).toBeCloseTo(10, 9);
    expect(s1?.gadgetActive).toBe(true);
    expect(s1?.startDist).toBe(s0?.endDist);
    function track0Swim(i: number) {
      const k = trackNamed("Meadow Mix").sections[i]?.kind;
      return k === "swim";
    }
  });

  it("a use carries across two adjacent matching sections", () => {
    // Swims of 9 m and 18 m (2 and 4 reference seconds).
    const res = race(swimTrack, PUFF_FLOATIES);
    const r = racerFor(res, 0);
    const boosted = r.segments.filter((s) => s.gadgetActive);
    expect(boosted.map((s) => s.sectionIndex)).toEqual([1, 2, 2]);
    // Use 1 takes the first swim and 1 s of the second, use 2 another 3 s.
    expect(r.gadgetUsesFired).toBe(2);
    const dists = boosted.map((s) => s.endDist - s.startDist);
    expect(dists[0]).toBeCloseTo(9, 9);
    expect(dists[1]).toBeCloseTo(4.5, 9);
    expect(dists[2]).toBeCloseTo(13.5, 9);
    expect(ends(res).map((x) => x.cutShort)).toEqual([false, false]);
  });

  const mixed: Track = {
    theme: "meadow",
    id: "m",
    name: "M",
    cupCeiling: 20,
    sections: [
      { kind: "run", refSeconds: 2 },
      { kind: "swim", refSeconds: 4 },
    ],
  };
  const duck: Gadget = { ...PUFF_FLOATIES, terrains: ["run", "swim"] };
  const boostedRefSeconds = (res: ReturnType<typeof race>) =>
    racerFor(res, 0)
      .segments.filter((s) => s.gadgetActive)
      .map((s) => (s.endDist - s.startDist) / (s.sectionIndex === 0 ? 9 : 4.5));

  it("a multi-terrain use carries over by reference seconds left", () => {
    const res = race(mixed, { ...duck, uses: 1 });
    const d = boostedRefSeconds(res);
    expect(d[0]).toBeCloseTo(2, 9);
    expect(d[1]).toBeCloseTo(1, 9);
  });

  it("charge carries across terrains in reference seconds", () => {
    const res = race(mixed, { ...duck, uses: 1, chargeSeconds: 3 });
    const d = boostedRefSeconds(res);
    expect(d).toHaveLength(1);
    expect(d[0]).toBeCloseTo(3, 9);
    const fire = gEvents(res).find((e) => e.type === "gadgetFire");
    const swim = racerFor(res, 0).segments.filter((s) => s.sectionIndex === 1);
    expect(fire?.time).toBe(swim[1]?.startTime);
  });
});

describe("invariants with gadgets", () => {
  const withGadgets = (track: Track, seed: number): RaceInput => ({
    track,
    seed,
    entries: M1_CRITTERS.map((critter, lane) => ({
      critter,
      gadget: PUFF_FLOATIES,
      lane,
    })),
  });

  it("segments contiguous, one sectionEnter per section, why rows sum", () => {
    for (const track of TRACKS) {
      const res = simulateRace(withGadgets(track, 5));
      for (const r of res.racers) {
        expect(r.segments[0]?.startDist).toBe(0);
        r.segments.forEach((s, i) => {
          const n = r.segments[i + 1];
          if (n) {
            expect(n.startTime).toBe(s.endTime);
            expect(n.startDist).toBe(s.endDist);
          }
        });
        expect(r.segments[r.segments.length - 1]?.endDist).toBe(
          res.trackLength,
        );
        const enters = res.events.filter(
          (e) => e.type === "sectionEnter" && e.lane === r.lane,
        );
        expect(enters).toHaveLength(track.sections.length);
        const total = r.sectionTimes.reduce((a, b) => a + b, 0);
        expect(total).toBeCloseTo(r.finishTime, 9);
        const why = raceWhy(res, r.lane);
        const sum = why.rows.reduce((a, row) => a + row.delta, 0);
        expect(Math.abs(sum - why.finishGap)).toBeLessThan(1e-9);
        expect(why.gadget).toEqual({ saved: r.gadgetSaved });
      }
    }
  });

  it("why.gadget is null without a gadget", () => {
    const res = simulateRace({
      ...withGadgets(trackNamed("Meadow Mix"), 1),
      entries: M1_CRITTERS.map((critter, lane) => ({
        critter,
        gadget: null,
        lane,
      })),
    });
    expect(raceWhy(res, 0).gadget).toBeNull();
  });
});
