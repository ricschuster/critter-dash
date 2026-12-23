import { describe, expect, it } from "vitest";
import { nextUp } from "../../src/app/nextUp";
import type { Settlement } from "../../src/app/raceRun";
import { validateCritter } from "../../src/core/critters";
import { CUPS, PLAYER_LANE } from "../../src/core/cups";
import { starRate } from "../../src/core/harness";
import {
  modeOpen,
  planRace,
  raceInput,
  refOpen,
  STAR_CEILING,
  STAR_COINS,
  STAR_CUPS,
  settle,
  starCount,
} from "../../src/core/modes";
import { newProfile, type Profile } from "../../src/core/profile";
import { loadSave, SAVE_KEY } from "../../src/core/save";
import { sectionType } from "../../src/core/sections";
import { STAR_SIZE, validateTrack } from "../../src/core/tracks";
import type { RuleId, Terrain } from "../../src/core/types";
import { buildTrackPath } from "../../src/view/trackPath";

const player = (steps: number[], stars = [0, 0, 0, 0, 0, 0]): Profile => {
  const p = newProfile("p", "Mia", "fox");
  const cup = Math.min(5, steps.filter((s) => s === 5).length);
  return { ...p, steps, cup, modes: { ...p.modes, stars } };
};
const champion = (...stars: number[]) =>
  player([5, 5, 5, 5, 5, 5], [...stars, 0, 0, 0, 0, 0, 0].slice(0, 6));
const star = (cup: number, race: number) =>
  ({ mode: "star", cup, race }) as const;

describe("the Star Cups", () => {
  it("are the six cups at ceiling 100, each race with a rule that shows", () => {
    const terrain: Record<RuleId, Terrain | null> = {
      rain: "swim",
      tailwind: "fly",
      mud: "run",
      "gadget-fest": null,
      turbo: null,
    };
    expect(STAR_CUPS.map((c) => c.name)).toEqual(CUPS.map((c) => c.name));
    STAR_CUPS.forEach((cup) => {
      cup.races.forEach(({ track, rule, rivals }) => {
        expect(validateTrack(track, STAR_SIZE)).toEqual([]);
        expect(track.cupCeiling).toBe(STAR_CEILING);
        expect(rule).toBeDefined();
        const on = terrain[rule as RuleId];
        if (on)
          expect(
            track.sections.some((s) => sectionType(s.kind).terrain === on),
          ).toBe(true);
        for (const { critter } of rivals) {
          expect(validateCritter(critter)).toEqual([]);
          expect(Math.max(...Object.values(critter.stats))).toBeLessThanOrEqual(
            STAR_CEILING,
          );
        }
      });
    });
  });

  it("have 30 tracks of their own that stay above the start ground", () => {
    const tracks = STAR_CUPS.flatMap((c) => c.races.map((r) => r.track));
    const old = CUPS.flatMap((c) => c.races.map((r) => r.track.name));
    expect(new Set(tracks.map((t) => t.id)).size).toBe(30);
    expect(new Set([...old, ...tracks.map((t) => t.name)]).size).toBe(60);
    for (const t of tracks)
      for (const p of buildTrackPath(t).points)
        expect(p.y, t.name).toBeGreaterThanOrEqual(-0.6 - 1e-6);
  });

  it("use every terrain for at least an eighth of a cup", () => {
    for (const cup of STAR_CUPS) {
      const sum = { run: 0, swim: 0, climb: 0, fly: 0 };
      for (const { track } of cup.races)
        for (const s of track.sections)
          sum[sectionType(s.kind).terrain] += s.refSeconds;
      const all = Object.values(sum).reduce((a, b) => a + b, 0);
      expect(Math.min(...Object.values(sum)) / all, cup.id).toBeGreaterThan(
        0.125,
      );
    }
  });

  it("leave the cups as they were", () => {
    for (const c of CUPS) {
      expect(c.races[0]?.track.cupCeiling).toBe(c.ceiling);
      for (const r of c.races)
        for (const { critter } of r.rivals)
          expect(Math.max(...Object.values(critter.stats))).toBeLessThanOrEqual(
            c.ceiling,
          );
    }
  });

  it("open with the golden acorn, every cup at its first race", () => {
    const almost = player([5, 5, 5, 5, 5, 4]);
    expect(modeOpen(almost, "star", 1)).toEqual({
      open: false,
      need: "Win all six cups",
    });
    expect(refOpen(almost, star(0, 0))).toBe(false);
    const p = champion(2);
    const open = (cup: number) =>
      [-1, 0, 1, 2, 3, 5].filter((race) => refOpen(p, star(cup, race)));
    expect([open(0), open(5), open(6)]).toEqual([[0, 1, 2], [0], []]);
  });

  it("race the planned rivals, with the player in their lane", () => {
    const p = champion();
    const ref = star(3, 0);
    const input = raceInput(p, ref, null, 4);
    expect(input.rule).toBe(planRace(p, ref).rule);
    expect(input.entries).toHaveLength(6);
    expect(input.entries[PLAYER_LANE]?.critter.speciesId).toBe("fox");
  });

  it("clear with a top 3, and win the star with the final", () => {
    const p = champion(4);
    expect(settle(p, star(0, 4), 2)).toMatchObject({
      star: false,
      advanced: false,
      boxes: 0,
    });
    const won = settle(p, star(0, 4), 1);
    expect(won).toMatchObject({ star: true, cupWon: false, boxes: 2 });
    expect(won.coins).toBe(68 + STAR_COINS);
    expect(starCount(won.profile)).toBe(1);
    // Again: only the coins for the place.
    const again = settle(won.profile, star(0, 4), 1);
    expect(again).toMatchObject({ star: false, coins: 68, boxes: 0 });
    expect(settle(p, star(1, 0), 3).profile.modes.stars[1]).toBe(1);
    expect(settle(p, star(1, 0), 4).profile.modes.stars[1]).toBe(0);
    expect(settle(p, star(1, 1), 1).profile).toBe(p);
  });

  it("lead on to the next race or the next star", () => {
    const go = (p: Profile, race: number, place: number) => {
      const ref = star(0, race);
      const outcome = settle(p, ref, place);
      return nextUp({ ref, outcome } as Settlement, 1, [p]);
    };
    expect(go(champion(1), 1, 1).screen).toEqual({
      id: "setup",
      ref: star(0, 2),
    });
    expect(go(champion(1), 1, 5).label).toBe("Retry");
    expect(go(champion(4), 4, 1).screen).toEqual({ id: "cups", star: true });
  });

  it("are saved, for champions only, with bad numbers repaired", () => {
    const load = (p: Profile, stars: unknown) => {
      const raw = { ...p, modes: { ...p.modes, stars } };
      const text = JSON.stringify({ version: 1, profiles: [raw] });
      const getItem = (k: string) => (k === SAVE_KEY ? text : null);
      return loadSave({ getItem, setItem: () => {} }).profiles[0]?.modes.stars;
    };
    expect(load(champion(), [5, 2, 9, "x", -1])).toEqual([5, 2, 5, 0, 0, 0]);
    expect(load(champion(), "all")).toEqual([0, 0, 0, 0, 0, 0]);
    expect(load(player([5, 2, 0, 0, 0, 0]), [5])).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

// Smaller samples than `npm run tune`, so the bounds have some points of slack.
describe("star balance", () => {
  it.each(STAR_CUPS.map((c, i) => [c.id, i] as const))("%s", (_, i) => {
    const final = (level: number) => starRate(i, 4, 100, level, 1, 300, 1);
    expect(final(6)).toBeGreaterThanOrEqual(0.41);
    expect(final(6)).toBeLessThanOrEqual(0.64);
    expect(final(10)).toBeGreaterThanOrEqual(0.55);
    expect(final(10)).toBeLessThanOrEqual(0.79);
    expect(starRate(i, 0, 80, 3, 3, 300, 1)).toBeGreaterThanOrEqual(0.7);
  });
});
