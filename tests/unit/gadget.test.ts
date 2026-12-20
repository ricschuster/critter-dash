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

const cfg = { ...SIM_CONFIG, wobble: 0 };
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
  // Boosted metres: a 20 m use, a use cut short by the end of a swim, a 20 m use.
  const BOOSTED: Record<string, number> = {
    "Meadow Mix": 20 + 2.5 + 20,
    "Splash Run": 20 + 7 + 20,
  };
  for (const name of ["Meadow Mix", "Splash Run"]) {
    it(`${name}: 3 uses, the second cut short at the end of a swim`, () => {
      const res = race(trackNamed(name), PUFF_FLOATIES);
      const r = racerFor(res, 0);
      expect(r.gadgetSaved).toBeCloseTo(
        (BOOSTED[name] ?? 0) / 27 / swimLean,
        9,
      );
      expect(r.gadgetUsesFired).toBe(3);
      const e = ends(res);
      expect(e.map((x) => x.use)).toEqual([1, 2, 3]);
      expect(e.map((x) => x.cutShort)).toEqual([false, true, false]);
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

  it("fires only on swim, at most 20 m per use", () => {
    for (const track of TRACKS) {
      const res = race(track, PUFF_FLOATIES);
      const perUse: number[] = [];
      for (const s of racerFor(res, 0).segments) {
        if (!s.gadgetActive) continue;
        const sec = track.sections[s.sectionIndex];
        expect(sec && sec.kind === "swim").toBe(true);
        perUse.push(s.endDist - s.startDist);
      }
      expect(perUse.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(60 + 1e-9);
      for (const d of perUse) expect(d).toBeLessThanOrEqual(20 + 1e-9);
    }
  });
});

describe("charging and carrying", () => {
  const swimTrack: Track = {
    id: "t",
    name: "T",
    cupCeiling: 20,
    sections: [
      { kind: "run", refSeconds: 3 },
      { kind: "swim", refSeconds: 3 },
      { kind: "swim", refSeconds: 3 },
      { kind: "run", refSeconds: 3 },
    ],
  };

  it("a charging gadget gives no boost for its charge distance", () => {
    const charging: Gadget = { ...PUFF_FLOATIES, chargeDistance: 10 };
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
    // Two swims of 13.5 m each (3 s * 4.5).
    const res = race(swimTrack, PUFF_FLOATIES);
    const r = racerFor(res, 0);
    const boosted = r.segments.filter((s) => s.gadgetActive);
    expect(boosted.map((s) => s.sectionIndex)).toEqual([1, 2, 2]);
    // Use 1 takes all 13.5 m of the first swim and 6.5 m of the second, use 2 the other 7 m.
    expect(r.gadgetUsesFired).toBe(2);
    const dists = boosted.map((s) => s.endDist - s.startDist);
    expect(dists[0]).toBeCloseTo(13.5, 9);
    expect(dists[1]).toBeCloseTo(6.5, 9);
    expect(dists[2]).toBeCloseTo(7, 9);
    const e = ends(res);
    expect(e.map((x) => x.cutShort)).toEqual([false, true]);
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
