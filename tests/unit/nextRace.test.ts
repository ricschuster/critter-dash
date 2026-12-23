/** The next race leads the training (docs/design/10_release_quality.md, S1). */
import { describe, expect, it } from "vitest";
import { firstChoice, gadgetCards } from "../../src/app/gadgetChoice";
import { homeHint, markGadgetsSeen, UPGRADE_HINT } from "../../src/app/hints";
import { STARTER_SPECIES, TERRAINS } from "../../src/core/critters";
import { CUPS, PLAYER_LANE } from "../../src/core/cups";
import { gadgetAtLevel } from "../../src/core/gadgets";
import { planRace, raceInput, settle } from "../../src/core/modes";
import {
  applyRace,
  applyTraining,
  ceilingFor,
  MOST_WARM_UPS,
  markHintSeen,
  newProfile,
  nextBox,
  nextRace,
  nextSkill,
  openBox,
  type Profile,
  raceReady,
  trainingDue,
} from "../../src/core/progress";
import { racerFor, simulateRace } from "../../src/core/simulation";
import {
  createRun,
  FIXED_DT,
  SPECIAL_RUNS,
  starsFor,
  stepRun,
} from "../../src/core/training";
import { planRun } from "../../src/core/training/plan";
import { createPlayer } from "../../src/core/training/players";
import type { Terrain } from "../../src/core/types";

const fresh = (face = "fox"): Profile => newProfile("p1", "Kit", face);

const withStats = (
  p: Profile,
  stats: Partial<Record<Terrain, number>>,
): Profile => ({
  ...p,
  critters: p.critters.map((c) =>
    c.speciesId === p.activeCritter
      ? { ...c, stats: { ...c.stats, ...stats } }
      : c,
  ),
});

const at = (cup: number, race: number): Profile => ({
  ...fresh(),
  cup,
  steps: CUPS.map((_, i) => (i < cup ? 5 : i === cup ? race : 0)),
  racesRun: 5 * cup + race,
});

describe("the next race", () => {
  it("is the open cup race, then the Star Cups, then none", () => {
    expect(nextRace(fresh())).toEqual({ mode: "cup", cup: 0, race: 0 });
    expect(nextRace(at(2, 3))).toEqual({ mode: "cup", cup: 2, race: 3 });
    const won = at(5, 5);
    expect(nextRace(won)).toEqual({ mode: "star", cup: 0, race: 0 });
    const stars = (list: number[]): Profile => ({
      ...won,
      modes: { ...won.modes, stars: list },
    });
    expect(nextRace(stars([5, 2, 0, 0, 0, 0]))).toEqual({
      mode: "star",
      cup: 1,
      race: 2,
    });
    expect(nextRace(stars([5, 5, 5, 5, 5, 5]))).toBeNull();
  });
});

describe("the skill it needs", () => {
  it("is one of the track, whatever the weakest skill is", () => {
    // Duckpond Dash only has running and swimming.
    const p = withStats(at(0, 1), { run: 8, swim: 8, climb: 1, fly: 1 });
    expect(["run", "swim"]).toContain(nextSkill(p));
    expect(nextSkill(withStats(p, { swim: 20 }))).toBe("run");
    expect(nextSkill(withStats(p, { run: 20 }))).toBe("swim");
  });

  it("is the weakest when the race gains nothing more, or there is none", () => {
    const p = withStats(at(0, 1), { run: 20, swim: 20, climb: 9, fly: 4 });
    expect(nextSkill(p)).toBe("fly");
    const done = at(5, 5);
    const all = {
      ...done,
      modes: { ...done.modes, stars: [5, 5, 5, 5, 5, 5] },
    };
    expect(nextSkill(withStats(all, { climb: 0 }))).toBe("climb");
  });
});

describe("ready or not", () => {
  const strong = withStats(at(0, 1), { run: 20, swim: 20 });

  it("compares the critter with the rivals", () => {
    expect(raceReady(withStats(at(0, 1), { run: 3, swim: 3 }))).toBe(false);
    expect(raceReady(strong)).toBe(true);
  });

  it("asks for three runs in a row at most, and again after a race", () => {
    let p = withStats(at(4, 2), { run: 0, swim: 0, climb: 0, fly: 0 });
    for (let i = 0; i < MOST_WARM_UPS; i++) {
      expect(homeHint(p).go).toBe("train");
      p = applyTraining(p, nextSkill(p), 1, null).profile;
    }
    expect(homeHint(p).go).toBe("race");
    expect(trainingDue(applyRace(p, 4, 2, 6).profile)).toBe(true);
    const wild = settle(p, { mode: "wild", seed: 1 }, 6).profile;
    expect(trainingDue(wild)).toBe(true);
  });

  it("asks for two runs after a lost race, ready or not", () => {
    expect(trainingDue(strong)).toBe(false);
    const lost = applyRace(strong, 0, 1, 5).profile;
    expect(lost.practice).toBe(2);
    expect(trainingDue(lost)).toBe(true);
    const once = applyTraining(lost, "climb", 1).profile;
    expect(trainingDue(once)).toBe(true);
    expect(trainingDue(applyTraining(once, "climb", 1).profile)).toBe(false);
    // An older race again changes nothing.
    expect(applyRace(strong, 0, 0, 6).profile.practice).toBe(0);
  });

  it("goes on to the race when every skill is full", () => {
    const top = ceilingFor(at(0, 1));
    const full = { run: top, swim: top, climb: top, fly: top };
    const p = withStats(at(0, 1), full);
    expect(trainingDue(applyRace(p, 0, 1, 5).profile)).toBe(false);
  });
});

describe("a new player who follows the pulses", () => {
  /** The place in the first try at Duckpond Dash. */
  const secondRace = (face: string, seed: number, bot: "decent" | "loose") => {
    let p: Profile = { ...fresh(face), id: `p${seed}` };
    for (let step = 1; step < 40; step++) {
      const { go } = homeHint(p);
      if (go === "box")
        p = openBox(p, seed * 100 + step, nextBox(p) ?? undefined).profile;
      else if (go === "gadgets")
        p = markGadgetsSeen(markHintSeen(p, UPGRADE_HINT));
      else if (go === "train") {
        const terrain = nextSkill(p);
        const run = createRun(seed * 100 + step, terrain, planRun(p));
        const player = createPlayer(bot, seed * 100 + step);
        while (!run.finished) stepRun(run, player(run), FIXED_DT);
        p = applyTraining(p, terrain, starsFor(run.points)).profile;
      } else {
        const ref = nextRace(p);
        if (!ref) break;
        const id = firstChoice(p, gadgetCards(p, planRace(p, ref)));
        const gadget = gadgetAtLevel(id, p.gadgets[id] ?? 1);
        const result = simulateRace(raceInput(p, ref, gadget, seed + step));
        const { place } = racerFor(result, PLAYER_LANE);
        if (ref.race === 1) return place;
        p = settle(p, ref, place).profile;
      }
    }
    throw new Error("never got to race 2");
  };

  it.each(["decent", "loose"] as const)(
    "does well in race 2 at the first try, %s",
    (bot) => {
      const places = STARTER_SPECIES.flatMap((face) =>
        Array.from({ length: 80 }, (_, i) => secondRace(face, i + 1, bot)),
      );
      const share = (most: number) =>
        places.filter((x) => x <= most).length / places.length;
      expect(share(3)).toBeGreaterThanOrEqual(0.85);
      // The aim of 50% is for a decent player; a loose one comes near it.
      expect(share(1)).toBeGreaterThanOrEqual(bot === "decent" ? 0.5 : 0.35);
    },
    30_000,
  );
});

describe("a run without steering", () => {
  const idle = (
    terrain: Terrain,
    level: number,
    special: (typeof SPECIAL_RUNS)[number] | null,
    seed: number,
  ) => {
    const run = createRun(seed, terrain, { level, special });
    while (!run.finished) stepRun(run, 0, FIXED_DT);
    return starsFor(run.points);
  };

  it("never earns a second star, in any skill, cup or special run", () => {
    for (const special of [null, ...SPECIAL_RUNS])
      for (let level = 0; level < CUPS.length; level++)
        for (const terrain of TERRAINS)
          for (let seed = 1; seed <= 8; seed++)
            expect(idle(terrain, level, special, seed)).toBe(1);
    // Acorns enough for two stars lie on the straight line of this one.
    expect(idle("climb", 5, "rush", 118)).toBe(1);
  }, 30_000);

  it("gains less than half of what a good run does", () => {
    for (let cup = 0; cup < CUPS.length; cup++) {
      const p = withStats(at(cup, 0), { run: 5 });
      const gain = (stars: 1 | 3) =>
        applyTraining(p, "run", stars, null).gained;
      expect(gain(1)).toBeLessThan(gain(3) / 2);
    }
  });
});
