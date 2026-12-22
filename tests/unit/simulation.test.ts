import { describe, expect, it } from "vitest";
import {
  findSpecies,
  leaningFactor,
  M1_CRITTERS,
} from "../../src/core/critters";
import { sectionLength, sectionType } from "../../src/core/sections";
import {
  positionAt,
  racerFor,
  SIM_CONFIG,
  simulateRace,
  statFactor,
} from "../../src/core/simulation";
import { TRACKS, trackLength } from "../../src/core/tracks";
import type { Critter, RaceInput, Track } from "../../src/core/types";

const meadow = TRACKS[0] as Track;
const inputFor = (track: Track, seed: number): RaceInput => ({
  track,
  seed,
  entries: M1_CRITTERS.map((critter, lane) => ({
    critter,
    gadget: null,
    lane,
  })),
});
const noWobble = { ...SIM_CONFIG, wobble: 0, quirkChance: 0 };

describe("statFactor", () => {
  it("matches the design note", () => {
    expect(statFactor(12, 20)).toBeCloseTo(1, 12);
    expect(statFactor(0, 20)).toBeCloseTo(0.4545, 4);
    expect(statFactor(20, 20)).toBeCloseTo(1.3636, 4);
  });
});

describe("simulateRace", () => {
  it("is deterministic for a seed and differs between seeds", () => {
    expect(simulateRace(inputFor(meadow, 5))).toEqual(
      simulateRace(inputFor(meadow, 5)),
    );
    const a = simulateRace(inputFor(meadow, 5)).racers.map((r) => r.finishTime);
    const b = simulateRace(inputFor(meadow, 6)).racers.map((r) => r.finishTime);
    expect(a).not.toEqual(b);
  });

  it("without wobble, a reference racer takes ref seconds scaled by leaning", () => {
    const ref: Critter = {
      id: "ref",
      name: "Ref",
      speciesId: "fox",
      colour: "#000000",
      stats: { run: 12, swim: 12, climb: 12, fly: 12 },
    };
    const species = findSpecies("fox");
    if (!species) throw new Error("fox");
    for (const track of TRACKS) {
      const res = simulateRace(
        { track, seed: 1, entries: [{ critter: ref, gadget: null, lane: 0 }] },
        noWobble,
      );
      const r = racerFor(res, 0);
      track.sections.forEach((s, i) => {
        const lean = leaningFactor(species, sectionType(s.kind).terrain);
        expect(r.sectionTimes[i]).toBeCloseTo(s.refSeconds / lean, 9);
      });
    }
  });

  it("wobble stays within plus or minus the configured share", () => {
    const res = simulateRace(inputFor(meadow, 3), {
      ...SIM_CONFIG,
      quirkChance: 0,
    });
    const r = racerFor(res, 0);
    r.segments.forEach((s, i) => {
      const sec = meadow.sections[i];
      if (!sec) throw new Error("section");
      const type = sectionType(sec.kind);
      const sp = findSpecies(M1_CRITTERS[0]?.speciesId ?? "");
      if (!sp) throw new Error("species");
      const expected =
        type.baseSpeed *
        statFactor((M1_CRITTERS[0] as Critter).stats[type.terrain], 20) *
        leaningFactor(sp, type.terrain);
      expect(s.speed / expected).toBeGreaterThanOrEqual(
        1 - SIM_CONFIG.wobble - 1e-9,
      );
      expect(s.speed / expected).toBeLessThanOrEqual(
        1 + SIM_CONFIG.wobble + 1e-9,
      );
    });
  });

  it("segments are contiguous and end at the track length", () => {
    for (const track of TRACKS) {
      const res = simulateRace(inputFor(track, 9));
      expect(res.trackLength).toBe(trackLength(track));
      for (const r of res.racers) {
        expect(r.segments).toHaveLength(track.sections.length);
        expect(r.segments[0]?.startTime).toBe(0);
        expect(r.segments[0]?.startDist).toBe(0);
        r.segments.forEach((s, i) => {
          expect(s.gadgetActive).toBe(false);
          expect(s.endDist - s.startDist).toBeCloseTo(
            sectionLength(track.sections[i] as never),
            9,
          );
          const next = r.segments[i + 1];
          if (next) {
            expect(next.startTime).toBe(s.endTime);
            expect(next.startDist).toBe(s.endDist);
          }
        });
        const last = r.segments[r.segments.length - 1];
        expect(last?.endDist).toBe(res.trackLength);
        expect(last?.endTime).toBe(r.finishTime);
      }
    }
  });

  it("positionAt matches segment ends and clamps", () => {
    const res = simulateRace(inputFor(meadow, 2));
    for (const r of res.racers) {
      expect(positionAt(res, r.lane, -1)).toBe(0);
      expect(positionAt(res, r.lane, 0)).toBe(0);
      expect(positionAt(res, r.lane, r.finishTime + 5)).toBe(res.trackLength);
      for (const s of r.segments) {
        expect(positionAt(res, r.lane, s.endTime)).toBeCloseTo(s.endDist, 6);
        const mid = (s.startTime + s.endTime) / 2;
        expect(positionAt(res, r.lane, mid)).toBeCloseTo(
          (s.startDist + s.endDist) / 2,
          6,
        );
      }
    }
  });

  it("places are a permutation 1..6 ordered by finish time", () => {
    const res = simulateRace(inputFor(meadow, 4));
    expect(res.racers.map((r) => r.place).sort()).toEqual([1, 2, 3, 4, 5, 6]);
    const byPlace = [...res.racers].sort((a, b) => a.place - b.place);
    for (let i = 1; i < byPlace.length; i++) {
      expect(
        (byPlace[i] as { finishTime: number }).finishTime,
      ).toBeGreaterThanOrEqual(
        (byPlace[i - 1] as { finishTime: number }).finishTime,
      );
    }
  });

  it("a tie goes to the lower lane", () => {
    const twin = M1_CRITTERS[2] as Critter;
    const input: RaceInput = {
      track: meadow,
      seed: 1,
      entries: [
        { critter: M1_CRITTERS[5] as Critter, gadget: null, lane: 0 },
        { critter: M1_CRITTERS[1] as Critter, gadget: null, lane: 1 },
        { critter: twin, gadget: null, lane: 2 },
        { critter: M1_CRITTERS[0] as Critter, gadget: null, lane: 3 },
        { critter: twin, gadget: null, lane: 4 },
        { critter: M1_CRITTERS[3] as Critter, gadget: null, lane: 5 },
      ],
    };
    const res = simulateRace(input, noWobble);
    const l2 = racerFor(res, 2);
    const l4 = racerFor(res, 4);
    expect(l2.finishTime).toBe(l4.finishTime);
    expect(l2.place).toBeLessThan(l4.place);
    expect(l4.place - l2.place).toBe(1);
  });

  it("events are sorted, with start, section entries and one finish per racer", () => {
    const res = simulateRace(inputFor(meadow, 7));
    for (let i = 1; i < res.events.length; i++) {
      expect((res.events[i] as { time: number }).time).toBeGreaterThanOrEqual(
        (res.events[i - 1] as { time: number }).time,
      );
    }
    expect(res.events.filter((e) => e.type === "start")).toHaveLength(1);
    expect(res.events.filter((e) => e.type === "finish")).toHaveLength(6);
    expect(res.events.filter((e) => e.type === "sectionEnter")).toHaveLength(
      6 * meadow.sections.length,
    );
    const finishes = res.events.flatMap((e) =>
      e.type === "finish" ? [e] : [],
    );
    for (const f of finishes) {
      expect(f.place).toBe(racerFor(res, f.lane).place);
      expect(f.time).toBe(racerFor(res, f.lane).finishTime);
    }
  });

  it("leadChange events agree with positionAt", () => {
    const leaderAt = (res: ReturnType<typeof simulateRace>, t: number) => {
      let best = -1;
      let bestD = Number.NEGATIVE_INFINITY;
      for (const r of res.racers) {
        const d = positionAt(res, r.lane, t);
        if (d > bestD) {
          bestD = d;
          best = r.lane;
        }
      }
      return best;
    };
    let seen = 0;
    for (const track of TRACKS) {
      for (let seed = 1; seed <= 20; seed++) {
        const res = simulateRace(inputFor(track, seed));
        for (const e of res.events) {
          if (e.type !== "leadChange") continue;
          seen++;
          expect(leaderAt(res, e.time)).toBe(e.lane);
          expect(leaderAt(res, e.time - 0.1)).not.toBe(e.lane);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
