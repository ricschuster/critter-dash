import { describe, expect, it } from "vitest";
import { M1_CRITTERS } from "../../src/core/critters";
import { PUFF_FLOATIES } from "../../src/core/gadgets";
import { sectionType } from "../../src/core/sections";
import {
  GADGET_FEST,
  racerFor,
  SIM_CONFIG,
  simulateRace,
} from "../../src/core/simulation";
import { TRACKS } from "../../src/core/tracks";
import type { RaceInput, RuleId, Track } from "../../src/core/types";

const track = TRACKS[0] as Track;
const input = (seed: number, rule?: RuleId): RaceInput => {
  const base: RaceInput = {
    track,
    seed,
    entries: M1_CRITTERS.map((critter, lane) => ({
      critter,
      gadget: PUFF_FLOATIES,
      lane,
    })),
  };
  return rule ? { ...base, rule } : base;
};
const quirkEvents = (res: ReturnType<typeof simulateRace>) =>
  res.events.flatMap((e) => (e.type === "quirk" ? [e] : []));
const off = { ...SIM_CONFIG, quirkChance: 0 };

describe("quirks", () => {
  it("never fire at chance 0 and save nothing", () => {
    const res = simulateRace(input(1), off);
    expect(quirkEvents(res)).toEqual([]);
    for (const r of res.racers) expect(r.quirkSaved).toBe(0);
  });

  it("at chance 1 fire once on each matching section, helpful first", () => {
    const res = simulateRace(input(1), { ...SIM_CONFIG, quirkChance: 1 });
    // Lane 0 is a beaver: log ride on both swims, snack stop on all three runs.
    const mine = quirkEvents(res).filter((e) => e.lane === 0);
    expect(mine.map((e) => [e.quirkId, e.sectionIndex])).toEqual([
      ["snack-stop", 0],
      ["log-ride", 1],
      ["snack-stop", 3],
      ["log-ride", 5],
      ["snack-stop", 7],
    ]);
    // Lane 2 is a fox: pounce (helpful) always beats sniffing.
    expect(
      new Set(
        quirkEvents(res)
          .filter((e) => e.lane === 2)
          .map((e) => e.quirkId),
      ),
    ).toEqual(new Set(["pounce"]));
  });

  it("change speed by 1.12 or 0.94 without moving the wobble", () => {
    let helpful = 0;
    let silly = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const res = simulateRace(input(seed));
      const plain = simulateRace(input(seed), off);
      for (const e of quirkEvents(res)) {
        if (e.helpful) helpful++;
        else silly++;
      }
      for (const r of res.racers) {
        const base = racerFor(plain, r.lane);
        const fired = quirkEvents(res).filter((e) => e.lane === r.lane);
        r.sectionTimes.forEach((t, i) => {
          const q = fired.find((e) => e.sectionIndex === i);
          const factor = !q ? 1 : q.helpful ? 1.12 : 0.94;
          expect((base.sectionTimes[i] as number) / t).toBeCloseTo(factor, 9);
          if (q) {
            const kind = track.sections[i]?.kind;
            expect(kind && sectionType(kind).terrain).toBeDefined();
          }
        });
        expect(r.quirkSaved).toBeCloseTo(base.finishTime - r.finishTime, 9);
      }
    }
    expect(helpful).toBeGreaterThan(0);
    expect(silly).toBeGreaterThan(0);
  });
});

describe("special rules", () => {
  const cases = [
    ["rain", "swim", 0.9],
    ["tailwind", "fly", 1.15],
    ["mud", "run", 0.9],
  ] as const;
  for (const [rule, terrain, factor] of cases) {
    it(`${rule} scales ${terrain} speed only, for every racer`, () => {
      const plain = simulateRace({ ...input(3), entries: bare(3) }, off);
      const ruled = simulateRace({ ...input(3, rule), entries: bare(3) }, off);
      for (const r of ruled.racers) {
        r.sectionTimes.forEach((t, i) => {
          const s = track.sections[i];
          if (!s) throw new Error("section");
          const want = sectionType(s.kind).terrain === terrain ? factor : 1;
          expect(
            (racerFor(plain, r.lane).sectionTimes[i] as number) / t,
          ).toBeCloseTo(want, 9);
        });
      }
    });
  }

  it("gadget-fest boosts gadgets by half again", () => {
    const res = simulateRace(input(1, "gadget-fest"), {
      ...off,
      wobble: 0,
    });
    const plain = simulateRace(input(1), { ...off, wobble: 0 });
    const boosted = (r: typeof res) =>
      racerFor(r, 0).segments.find((s) => s.gadgetActive)?.speed as number;
    const base = boosted(plain) / (1 + PUFF_FLOATIES.boost);
    expect(boosted(res) / base).toBeCloseTo(
      1 + PUFF_FLOATIES.boost * GADGET_FEST,
      9,
    );
  });

  function bare(seed: number) {
    return input(seed).entries.map((e) => ({ ...e, gadget: null }));
  }
});
