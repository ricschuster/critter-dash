import { describe, expect, it } from "vitest";
import { PLAYER_LANE } from "../../src/core/cups";
import { PUFF_FLOATIES } from "../../src/core/gadgets";
import { simulateRace } from "../../src/core/simulation";
import { TRACKS } from "../../src/core/tracks";
import { hudState, ordinal } from "../../src/view/hudState";
import { buildRaceInput, parseRaceOptions } from "../../src/view/raceOptions";

const MINE = PLAYER_LANE;
const race = (q: string, seed = 7) =>
  simulateRace(buildRaceInput(parseRaceOptions(q), seed));

describe("hudState", () => {
  const result = race("");
  const me = result.racers[MINE];

  it("changes place when passed, and tracks distance order", () => {
    const places = new Set<number>();
    let last = 0;
    for (let t = 0; t < (me?.finishTime ?? 0); t += 0.25) {
      const p = hudState(result, MINE, t).place;
      expect(p).toBeGreaterThanOrEqual(1);
      expect(p).toBeLessThanOrEqual(6);
      places.add(p);
      last = p;
    }
    expect(last).toBeGreaterThan(0);
    expect(places.size).toBeGreaterThan(1);
  });

  it("gives the final place after finishing", () => {
    const s = hudState(result, MINE, (me?.finishTime ?? 0) + 5);
    expect(s.finished).toBe(true);
    expect(s.place).toBe(me?.place);
    expect(hudState(result, MINE, 0.01).finished).toBe(false);
  });

  it("names the nearest rival until you are home", () => {
    const near = hudState(result, MINE, 8).rival;
    expect(near?.lane).not.toBe(MINE);
    expect(near?.gap).toBeGreaterThanOrEqual(0);
    expect(hudState(result, MINE, 0).rival).toBeNull();
    expect(hudState(result, MINE, (me?.finishTime ?? 0) + 1).rival).toBeNull();
    expect(hudState(result, MINE, 8).photo).toBe(false);
  });

  it("counts gadget uses and flags active", () => {
    const g0 = hudState(result, MINE, 0).gadget;
    expect(g0).toMatchObject({ uses: PUFF_FLOATIES.uses, used: 0 });
    let maxUsed = 0;
    let sawActive = false;
    for (let t = 0; t < (me?.finishTime ?? 0); t += 0.1) {
      const g = hudState(result, MINE, t).gadget;
      maxUsed = Math.max(maxUsed, g?.used ?? 0);
      if (g?.active) {
        sawActive = true;
        expect(g.used).toBeGreaterThan(0);
      }
    }
    expect(maxUsed).toBe(me?.gadgetUsesFired);
    expect(sawActive).toBe(me?.gadgetUsesFired ? true : sawActive);
    expect(g0?.idle).toBe(false);
  });

  it("drains the running use from 1 to 0", () => {
    const mine = result.events.filter(
      (e) => "lane" in e && e.lane === MINE && e.type.startsWith("gadget"),
    );
    const [fire, end] = mine.map((e) => e.time) as [number, number];
    const left = (t: number) => hudState(result, MINE, t).gadget?.left ?? -1;
    expect(mine[0]?.type).toBe("gadgetFire");
    expect(left(fire - 0.01)).toBe(0);
    expect(left(fire)).toBeCloseTo(1);
    expect(left((fire + end) / 2)).toBeCloseTo(0.5);
    expect(left(end - 1e-6)).toBeCloseTo(0);
  });

  it("has no gadget card when the gadget is off", () => {
    expect(hudState(race("gadget=0"), MINE, 3).gadget).toBeNull();
  });

  it("marks the gadget idle on a track with no matching terrain", () => {
    const sprint = TRACKS.find(
      (t) => !t.sections.some((s) => s.kind === "swim"),
    );
    expect(sprint).toBeDefined();
    const r = race(`track=${sprint?.id}`);
    expect(hudState(r, MINE, 1).gadget?.idle).toBe(true);
  });

  it("strip fractions run 0 to 1 and racers stay in range", () => {
    const s = hudState(result, MINE, 10);
    expect(s.sections[0]?.frac0).toBe(0);
    expect(s.sections.at(-1)?.frac1).toBeCloseTo(1, 9);
    for (let i = 1; i < s.sections.length; i++)
      expect(s.sections[i]?.frac0).toBeCloseTo(
        s.sections[i - 1]?.frac1 ?? 0,
        9,
      );
    expect(s.racers).toHaveLength(6);
    expect(s.racers.filter((r) => r.mine)).toHaveLength(1);
    for (const r of s.racers) {
      expect(r.frac).toBeGreaterThanOrEqual(0);
      expect(r.frac).toBeLessThanOrEqual(1);
    }
  });

  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 6, 11].map(ordinal)).toEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "6th",
      "11th",
    ]);
  });
});
