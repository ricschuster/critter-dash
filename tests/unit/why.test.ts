import { describe, expect, it } from "vitest";
import { M1_CRITTERS } from "../../src/core/critters";
import { sectionType } from "../../src/core/sections";
import { racerFor, simulateRace } from "../../src/core/simulation";
import { TRACKS } from "../../src/core/tracks";
import type { RaceInput, Track } from "../../src/core/types";
import { raceWhy } from "../../src/core/why";

const inputFor = (track: Track, seed: number): RaceInput => ({
  track,
  seed,
  entries: M1_CRITTERS.map((critter, lane) => ({
    critter,
    gadget: null,
    lane,
  })),
});

describe("raceWhy", () => {
  it("rows sum to the finish gap for every lane on every track", () => {
    for (const track of TRACKS) {
      const res = simulateRace(inputFor(track, 11));
      for (const r of res.racers) {
        const why = raceWhy(res, r.lane);
        const sum = why.rows.reduce((a, row) => a + row.delta, 0);
        expect(Math.abs(sum - why.finishGap)).toBeLessThan(1e-9);
        const target = racerFor(res, why.against);
        expect(why.finishGap).toBeCloseTo(r.finishTime - target.finishTime, 12);
      }
    }
  });

  it("only lists terrains on the track, in run, swim, climb, fly order", () => {
    const meadow = raceWhy(simulateRace(inputFor(TRACKS[0] as Track, 1)), 0);
    expect(meadow.rows.map((r) => r.terrain)).toEqual([
      "run",
      "swim",
      "climb",
      "fly",
    ]);
    const splash = TRACKS[1] as Track;
    const why = raceWhy(simulateRace(inputFor(splash, 1)), 0);
    const onTrack = new Set(
      splash.sections.map((s) => sectionType(s.kind).terrain),
    );
    expect(why.rows.map((r) => r.terrain)).toEqual(["run", "swim"]);
    expect(onTrack.size).toBe(2);
  });

  it("compares the winner with second place and others with the winner", () => {
    const res = simulateRace(inputFor(TRACKS[0] as Track, 1));
    const winner = res.racers.find((r) => r.place === 1);
    const second = res.racers.find((r) => r.place === 2);
    const fourth = res.racers.find((r) => r.place === 4);
    if (!winner || !second || !fourth) throw new Error("places");
    const w = raceWhy(res, winner.lane);
    expect(w.against).toBe(second.lane);
    expect(w.finishGap).toBeLessThanOrEqual(0);
    const f = raceWhy(res, fourth.lane);
    expect(f.against).toBe(winner.lane);
    expect(f.finishGap).toBeGreaterThan(0);
  });

  it("flags trainThis on the largest positive delta only", () => {
    const res = simulateRace(inputFor(TRACKS[0] as Track, 1));
    for (const r of res.racers) {
      const why = raceWhy(res, r.lane);
      const flagged = why.rows.filter((row) => row.trainThis);
      const positives = why.rows.filter((row) => row.delta > 0);
      if (positives.length === 0) {
        expect(flagged).toHaveLength(0);
      } else {
        expect(flagged).toHaveLength(1);
        expect(flagged[0]?.delta).toBe(
          Math.max(...positives.map((p) => p.delta)),
        );
      }
    }
  });
});
