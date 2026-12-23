import { describe, expect, it } from "vitest";
import { flyersFor } from "../../src/app/flight";
import { homeTiles } from "../../src/app/hints";
import { momentOf } from "../../src/app/nextUp";
import type { Settlement } from "../../src/app/raceRun";
import { SPECIES } from "../../src/core/critters";
import { CUPS, cupRaceInput } from "../../src/core/cups";
import { settle } from "../../src/core/modes";
import { CRITTER_NAMES, randomName } from "../../src/core/names";
import {
  activeOwned,
  cleanName,
  type Profile,
  toRaceCritter,
} from "../../src/core/profile";
import { createRng } from "../../src/core/rng";
import { createProfile } from "../../src/core/save";
import { simulateRace } from "../../src/core/simulation";
import { skillMoment } from "../../src/ui/training/EndPanel";
import { distanceFor } from "../../src/view/framing";
import { podiumCast, podiumWords } from "../../src/view/podium";

describe("names for a new critter", () => {
  it("are forty, all different, and kept as they are", () => {
    expect(CRITTER_NAMES).toHaveLength(40);
    expect(new Set(CRITTER_NAMES).size).toBe(40);
    for (const n of CRITTER_NAMES) expect(cleanName(n)).toBe(n);
  });

  it("are no rival's and no species'", () => {
    const met = [
      ...SPECIES.map((s) => s.name),
      ...CUPS.flatMap((c) =>
        c.races.flatMap((r) => r.rivals.map((x) => x.critter.name)),
      ),
    ];
    expect(CRITTER_NAMES.filter((n) => met.includes(n))).toEqual([]);
  });

  it("leaves out the taken ones, for as long as there are others", () => {
    const rng = createRng(3);
    const [last] = CRITTER_NAMES;
    expect(randomName(rng, CRITTER_NAMES.slice(1))).toBe(last);
    expect(CRITTER_NAMES).toContain(randomName(rng, CRITTER_NAMES));
  });
});

describe("the podium", () => {
  const me = createProfile("Mia", "fox", "mia");
  const result = simulateRace(
    cupRaceInput(0, 0, toRaceCritter(me, activeOwned(me)), null, 5),
  );
  const laneAt = (place: number) =>
    result.racers.find((r) => r.place === place)?.lane ?? -1;
  const ours = (place: number, name: string) => ({
    lane: laneAt(place),
    name,
    colour: "#123456",
  });

  it("has the top three in order, with ours under their own name", () => {
    const cast = podiumCast(result, [ours(2, "Mia")]);
    expect(cast.steps.map((s) => s.place)).toEqual([1, 2, 3]);
    expect(cast.steps.map((s) => s.ours)).toEqual([false, true, false]);
    expect(cast.ground).toEqual([]);
    expect(podiumWords(cast)).toMatch(/^1 .+, 2 Mia, 3 .+$/);
  });

  it("puts only ours on the ground when they are not among them", () => {
    const cast = podiumCast(result, [ours(6, "Ben"), ours(4, "Mia")]);
    expect(cast.ground.map((s) => [s.place, s.name])).toEqual([
      [4, "Mia"],
      [6, "Ben"],
    ]);
  });

  it("shows every friend of a relay team once, without a gadget", () => {
    const entries = result.input.entries.map((e) => ({
      ...e,
      team: {
        run: e.critter,
        swim: e.critter,
        climb: e.critter,
        fly: e.critter,
      },
    }));
    const [first] = podiumCast(
      { ...result, input: { ...result.input, entries } },
      [],
    ).steps;
    expect(first?.critters).toHaveLength(1);
    expect(first?.gadgetId).toBeNull();
  });
});

describe("framing", () => {
  it("steps back for a smaller area, by its tighter side", () => {
    const at = (w: number, h: number) =>
      distanceFor({ x: 0, y: 0, w, h }, 800, 30, 8, 4);
    expect(at(400, 200)).toBeCloseTo(at(400, 800));
    expect(at(200, 800)).toBeCloseTo(2 * at(400, 800));
    expect(at(400, 100)).toBeCloseTo(2 * at(400, 200));
    // Four metres fill the whole height at this distance.
    expect(2 * at(1600, 800) * Math.tan(Math.PI / 12)).toBeCloseTo(4);
  });
});

describe("the first day", () => {
  it("brings the buttons of the home screen one by one", () => {
    const p = createProfile("Mia", "fox", "mia");
    expect(homeTiles(p)).toEqual(["train"]);
    expect(homeTiles({ ...p, racesRun: 1, boxes: 1 })).toEqual([
      "train",
      "gadgets",
      "box",
    ]);
    expect(homeTiles({ ...p, racesRun: 3 })).toEqual([
      "train",
      "gadgets",
      "shop",
      "box",
    ]);
  });
});

describe("moments", () => {
  const settled = (
    before: Profile,
    place: number,
    wild = false,
  ): Settlement => {
    const ref = wild
      ? ({ mode: "wild", seed: 1 } as const)
      : ({ mode: "cup", cup: 0, race: 0 } as const);
    return {
      ref,
      place,
      before,
      outcome: settle(before, ref, place),
      family: null,
    } as unknown as Settlement;
  };

  it("are the first race, round numbers and a longer streak", () => {
    const p = createProfile("Mia", "fox", "mia");
    expect(momentOf(settled(p, 5))).toBe("Your first race!");
    expect(momentOf(settled({ ...p, racesRun: 1 }, 1))).toBeNull();
    expect(momentOf(settled({ ...p, racesRun: 9 }, 5))).toBe("Race number 10!");
    const modes = { ...p.modes, streak: 2, bestStreak: 2 };
    const steps = [1, 0, 0, 0, 0, 0];
    const streaker = { ...p, racesRun: 5, steps, modes };
    expect(momentOf(settled(streaker, 1, true))).toBe("Longest streak!");
    expect(momentOf(settled(streaker, 6, true))).toBeNull();
  });

  it("in training are the next ten and a full skill", () => {
    const gain = {
      before: 8,
      gained: 3,
      coins: 0,
      bonus: 0,
      doubled: false,
      friend: null,
      festival: null,
      ceiling: 20,
    };
    expect(skillMoment(gain)).toBe("10!");
    expect(skillMoment({ ...gain, before: 10 })).toBeNull();
    expect(skillMoment({ ...gain, before: 17 })).toBe("Full!");
    expect(skillMoment({ ...gain, before: 20, gained: 0 })).toBeNull();
  });
});

describe("flying prizes", () => {
  it("are more for more, within reason", () => {
    expect([0, 1, 10, 53, 5000].map(flyersFor)).toEqual([0, 1, 3, 7, 8]);
  });
});
