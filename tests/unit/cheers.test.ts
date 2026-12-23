import { describe, expect, it } from "vitest";
import {
  CHEER_BOOST,
  CHEER_MAX,
  CHEER_SECONDS,
  dashSeconds,
  FINAL_SECONDS,
  finalFrom,
  PERFECT_EXTRA,
  perfectSpots,
  SPARKS_MAX,
  spotAt,
} from "../../src/core/cheers";
import {
  CUPS,
  cupRaceInput,
  PLAYER_LANE,
  RACES_PER_CUP,
} from "../../src/core/cups";
import { gadgetAtLevel } from "../../src/core/gadgets";
import { closeness, familyOdds, finalWins } from "../../src/core/harness";
import { createRng } from "../../src/core/rng";
import { sectionLength } from "../../src/core/sections";
import {
  positionAt,
  racerFor,
  simulateRace,
  timeAt,
} from "../../src/core/simulation";
import type { CheerEvent, Critter, RaceInput } from "../../src/core/types";
import { raceWhy } from "../../src/core/why";

const critter: Critter = {
  id: "player",
  name: "Player",
  speciesId: "fox",
  colour: "#888888",
  stats: { run: 40, swim: 40, climb: 40, fly: 40 },
};
/** Every gadget kind meets every terrain somewhere in these. */
const GADGET_IDS = ["puff-floaties", "acorn-skates"];

function raceWith(cheers: number[], n = 0, lane = PLAYER_LANE): RaceInput {
  const input = cupRaceInput(
    n % CUPS.length,
    n % RACES_PER_CUP,
    critter,
    gadgetAtLevel(GADGET_IDS[n % 2] as string, 2),
    100 + n,
  );
  return {
    ...input,
    entries: input.entries.map((e) => (e.lane === lane ? { ...e, cheers } : e)),
  };
}

describe("the rules", () => {
  const started = (cheers: number[], n = 0) => {
    const result = simulateRace(raceWith(cheers, n));
    return result.events.flatMap((e) =>
      e.type === "cheer"
        ? [{ ...e, at: positionAt(result, e.lane, e.time) }]
        : [],
    );
  };
  const greedy = Array.from({ length: 200 }, (_, i) => i / 4);

  it("keep dashes five seconds apart, from start to start", () => {
    const times = (cheers: number[]) => started(cheers).map((e) => e.time);
    expect(times([])).toEqual([]);
    expect(times([1, 5.9, 6.1])).toEqual([1, 6.1]);
    expect(times([9, 2])).toEqual([2, 9]);
    expect(times([-1, Number.NaN, Number.POSITIVE_INFINITY, 4])).toEqual([4]);
  });

  it("keep the third for the last stretch, however fast the taps", () => {
    for (let n = 0; n < 30; n++) {
      const dashes = started(greedy, n);
      expect(dashes).toHaveLength(CHEER_MAX);
      expect(dashes.slice(0, 2).map((e) => e.time)).toEqual([0, 5]);
      const { track } = raceWith([], n);
      const [, , last] = dashes;
      expect(last?.at).toBeGreaterThanOrEqual(finalFrom(track) - 1e-6);
      expect((last?.at ?? 0) - finalFrom(track)).toBeLessThan(4.5);
      expect(last?.use).toBe(CHEER_MAX);
    }
  });

  it("let saved dashes go in the last stretch too", () => {
    const { finishTime } = racerFor(simulateRace(raceWith([])), PLAYER_LANE);
    const late = greedy.map((t) => t + finishTime - 7);
    expect(started(late).map((e) => e.use)).toEqual([1, 2]);
  });

  it("leave no trace of a dash that was refused", () => {
    for (let n = 0; n < 30; n++) {
      const plain = simulateRace(raceWith([0, 5], n));
      const asked = simulateRace(raceWith([0, 1.3, 5, 7.7, 10.2, 12], n));
      expect(asked).toEqual({ ...plain, input: asked.input });
    }
  });

  it("end the race with the last eight seconds of its track", () => {
    for (const track of CUPS.flatMap((c) => c.races.map((r) => r.track))) {
      const from = finalFrom(track);
      let seconds = 0;
      let at = 0;
      for (const s of track.sections) {
        const length = sectionLength(s);
        const share = Math.min(1, Math.max(0, (at + length - from) / length));
        seconds += share * s.refSeconds;
        at += length;
      }
      expect(seconds).toBeCloseTo(FINAL_SECONDS, 9);
    }
  });
});

describe("a dash", () => {
  it("adds a tenth for as long as it lasts, over section and gadget edges", () => {
    let crossed = 0;
    let boosted = 0;
    for (let n = 0; n < 60; n++) {
      const at = 2 + n * 0.37;
      const plain = simulateRace(raceWith([], n));
      const result = simulateRace(raceWith([at], n));
      const { segments } = racerFor(result, PLAYER_LANE);
      const dash = segments.filter((s) => s.cheering);
      if (racerFor(plain, PLAYER_LANE).finishTime < at + CHEER_SECONDS + 1)
        continue;
      expect(dash[0]?.startTime).toBe(at);
      const start = result.events.find((e) => e.type === "cheer");
      const perfect = start?.type === "cheer" && start.perfect;
      expect(dash.at(-1)?.endTime).toBe(at + dashSeconds(perfect));
      for (const s of dash) {
        const mid = (s.startDist + s.endDist) / 2;
        const same = racerFor(plain, PLAYER_LANE).segments.find(
          (p) => p.startDist <= mid && p.endDist >= mid,
        );
        expect(s.speed).toBeCloseTo((same?.speed ?? 0) * (1 + CHEER_BOOST), 9);
        expect(s.gadgetActive).toBe(same?.gadgetActive);
      }
      if (new Set(dash.map((s) => s.sectionIndex)).size > 1) crossed++;
      if (new Set(dash.map((s) => s.gadgetActive)).size > 1) boosted++;
    }
    expect(crossed).toBeGreaterThan(5);
    expect(boosted).toBeGreaterThan(2);
  });

  it("joins up in time and metres, and saves what it says", () => {
    for (let n = 0; n < 30; n++) {
      const plain = racerFor(simulateRace(raceWith([], n)), PLAYER_LANE);
      const result = simulateRace(raceWith([3, 9, 15], n));
      const r = racerFor(result, PLAYER_LANE);
      r.segments.forEach((s, i) => {
        const before = r.segments[i - 1];
        expect(s.startTime).toBe(before?.endTime ?? 0);
        expect(s.startDist).toBeCloseTo(before?.endDist ?? 0, 9);
        expect(s.endDist - s.startDist).toBeCloseTo(
          (s.endTime - s.startTime) * s.speed,
          9,
        );
      });
      expect(r.segments.at(-1)?.endDist).toBeCloseTo(result.trackLength, 9);
      expect(r.gadgetUsesFired).toBe(plain.gadgetUsesFired);
      expect(plain.finishTime - r.finishTime).toBeCloseTo(r.cheerSaved, 9);
      expect(plain.cheerSaved).toBe(0);
    }
  });

  it("after the finish does nothing", () => {
    const plain = simulateRace(raceWith([]));
    const late = racerFor(plain, PLAYER_LANE).finishTime + 1;
    const result = simulateRace(raceWith([late]));
    expect(result.racers).toEqual(plain.racers);
    expect(result.events).toEqual(plain.events);
  });

  it("changes nothing before its start", () => {
    const rng = createRng(5);
    for (let n = 0; n < 120; n++) {
      const first = n % 3 === 0 ? [] : [rng.next() * 6];
      const last = first[0] ?? -5;
      const at = last + 5 + rng.next() * 18;
      const before = simulateRace(raceWith(first, n));
      const after = simulateRace(raceWith([...first, at], n));
      const past = (r: typeof before) => r.events.filter((e) => e.time < at);
      expect(past(after)).toEqual(past(before));
      for (const { lane } of before.racers) {
        for (let k = 0; k <= 40; k++) {
          const t = (at * k) / 40;
          expect(positionAt(after, lane, t)).toBe(positionAt(before, lane, t));
        }
        const done = (r: typeof before) =>
          racerFor(r, lane).segments.filter((s) => s.endTime < at);
        expect(done(after)).toEqual(done(before));
        if (lane !== PLAYER_LANE)
          expect(racerFor(after, lane).segments).toEqual(
            racerFor(before, lane).segments,
          );
      }
    }
  });
});

describe("a perfect dash", () => {
  const tracks = CUPS.flatMap((c) => c.races.map((r) => r.track));

  it("has its spots in order, apart, and ending with the finish", () => {
    for (const track of tracks) {
      const spots = perfectSpots(track);
      const { trackLength } = simulateRace({ ...raceWith([]), track });
      spots.forEach((s, i) => {
        expect(s.to).toBeGreaterThan(s.from);
        expect(s.from).toBeGreaterThanOrEqual(spots[i - 1]?.to ?? 0);
      });
      expect(spots.at(-1)?.kind).toBe("last");
      expect(spots.at(-1)?.to).toBeCloseTo(trackLength, 9);
      expect(spots.filter((s) => s.kind === "last")).toHaveLength(1);
    }
  });

  it("is one that starts in a spot, and only lasts longer", () => {
    let perfect = 0;
    let plain = 0;
    for (let n = 0; n < 60; n++) {
      const at = 1 + n * 0.3;
      const result = simulateRace(raceWith([at], n));
      const e = result.events.find((x) => x.type === "cheer");
      const mine = racerFor(result, PLAYER_LANE);
      if (e?.type !== "cheer" || mine.finishTime < at + 3) continue;
      const spots = perfectSpots(result.input.track);
      const inSpot = spotAt(spots, positionAt(result, PLAYER_LANE, at));
      expect(e.perfect).toBe(inSpot !== null);
      const lasted = mine.segments
        .filter((s) => s.cheering)
        .reduce((sum, s) => sum + s.endTime - s.startTime, 0);
      expect(lasted).toBeCloseTo(
        CHEER_SECONDS + (e.perfect ? PERFECT_EXTRA : 0),
        9,
      );
      if (e.perfect) perfect++;
      else plain++;
    }
    expect(perfect).toBeGreaterThan(5);
    expect(plain).toBeGreaterThan(5);
  });
});

describe("sparks", () => {
  const taps = Array.from({ length: 200 }, (_, i) => i / 4);
  const final = (sparks: number | undefined, n: number) => {
    const input = raceWith(taps, n);
    const mine = input.entries.find((e) => e.lane === PLAYER_LANE);
    if (mine && sparks !== undefined) mine.sparks = sparks;
    const result = simulateRace(input);
    const events = result.events.filter(
      (e): e is CheerEvent => e.type === "cheer",
    );
    return { result, events };
  };

  it("make only the Final Dash longer, around the usual two seconds", () => {
    expect(dashSeconds(false, 0)).toBeLessThan(CHEER_SECONDS);
    expect(dashSeconds(false, SPARKS_MAX)).toBeGreaterThan(CHEER_SECONDS);
    for (let n = 0; n < 30; n++) {
      const all = [0, 1, 2, 3].map((s) => final(s, n));
      all.forEach(({ events }, sparks) => {
        const [one, two, three] = events;
        expect([one?.sparks, two?.sparks, three?.sparks]).toEqual([
          0,
          0,
          sparks,
        ]);
        for (const e of [one, two])
          expect(e?.seconds).toBe(dashSeconds(e?.perfect ?? false));
        expect(three?.seconds).toBe(
          dashSeconds(three?.perfect ?? false, sparks),
        );
      });
      const times = all.map(
        ({ result }) => racerFor(result, PLAYER_LANE).finishTime,
      );
      for (let i = 1; i < 4; i++)
        expect(times[i]).toBeLessThanOrEqual(times[i - 1] as number);
      expect(times[3]).toBeLessThan(times[0] as number);
    }
  });

  it("are none, or three at most, whatever is asked for", () => {
    const counts = [undefined, -2, Number.NaN, 1.9, 99].map(
      (s) => final(s, 0).events[2]?.sparks,
    );
    expect(counts).toEqual([0, 0, 0, 1, SPARKS_MAX]);
  });
});

describe("a fair family race", () => {
  it("gives all who cheer alike the same chance", () => {
    for (const odds of [
      familyOdds([3, 3], 500, 1),
      familyOdds([3, 3, 3, 3], 500, 1),
    ])
      for (const o of odds)
        expect(Math.abs(o - 1 / odds.length)).toBeLessThan(0.05);
  });
  it("is easier for who cheers, but not won by it", () => {
    const [cheers] = familyOdds([3, 0], 400, 1);
    expect(cheers).toBeGreaterThan(0.57);
    expect(cheers).toBeLessThan(0.75);
  });
});

describe("the why table with dashes", () => {
  it("still adds up, and names what they saved", () => {
    for (let n = 0; n < 30; n++) {
      const result = simulateRace(raceWith([4, 12], n));
      const why = raceWhy(result, PLAYER_LANE);
      const sum = why.rows.reduce((a, r) => a + r.delta, 0);
      expect(sum).toBeCloseTo(why.finishGap, 9);
      expect(why.cheer?.saved).toBeGreaterThan(0.2);
      expect(why.cheer?.saved).toBeLessThanOrEqual(
        2 * CHEER_BOOST * dashSeconds(true) + 1e-9,
      );
    }
    expect(raceWhy(simulateRace(raceWith([])), PLAYER_LANE).cheer).toBeNull();
  });
});

it("timeAt is the inverse of positionAt", () => {
  const result = simulateRace(raceWith([3, 9]));
  for (const { lane, finishTime } of result.racers)
    for (let t = 0; t <= finishTime; t += 0.7)
      expect(timeAt(result, lane, positionAt(result, lane, t))).toBeCloseTo(
        t,
        9,
      );
  expect(timeAt(result, 0, -1)).toBe(0);
  expect(timeAt(result, 0, 1e9)).toBe(racerFor(result, 0).finishTime);
});

describe("balance", () => {
  // Smaller samples than `npm run tune`, so the bounds have some slack.
  it.each(CUPS.map((c, i) => [c.name, i] as const))("final of %s", (_, i) => {
    const [none, two, plain, sparks] = finalWins(i, 0.75, 400, 1);
    expect(two).toBeGreaterThan(0.47);
    expect(two).toBeLessThan(0.68);
    expect(none).toBeGreaterThan(0.39);
    expect(none).toBeLessThan(two);
    expect(plain).toBeGreaterThan(two);
    expect(sparks).toBeGreaterThanOrEqual(plain);
  });

  it("finals end close, with company most of the way", () => {
    const c = closeness(0, RACES_PER_CUP - 1, 0.75, 40, 1);
    expect(c.topGap).toBeLessThan(1.2);
    expect(c.near).toBeGreaterThan(0.8);
  });
});
