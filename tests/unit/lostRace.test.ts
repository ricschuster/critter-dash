/** After a lost race (docs/design/10_release_quality.md, T6). */
import { describe, expect, it } from "vitest";
import { firstChoice, gadgetCards } from "../../src/app/gadgetChoice";
import {
  homeHint,
  markGadgetsSeen,
  UPGRADE_HINT,
  upgradeDue,
} from "../../src/app/hints";
import { nextUp, resultsPulse, trainTip } from "../../src/app/nextUp";
import type { Settlement } from "../../src/app/raceRun";
import { firstTrail, nextMedal } from "../../src/app/screens/Medals";
import { STARTER_SPECIES } from "../../src/core/critters";
import { CUPS, PLAYER_LANE } from "../../src/core/cups";
import { gadgetAtLevel } from "../../src/core/gadgets";
import {
  planRace,
  type RaceRef,
  raceInput,
  settle,
} from "../../src/core/modes";
import {
  applyTraining,
  newProfile,
  nextBox,
  nextSkill,
  openBox,
  type Profile,
  trainingDue,
  upgradeGadget,
  usefulUpgrade,
} from "../../src/core/progress";
import { racerFor, simulateRace } from "../../src/core/simulation";
import {
  createRun,
  FIXED_DT,
  starsFor,
  stepRun,
} from "../../src/core/training";
import { planRun } from "../../src/core/training/plan";
import { createPlayer } from "../../src/core/training/players";
import type { Terrain } from "../../src/core/types";

const withSkill = (p: Profile, v: number): Profile => ({
  ...p,
  critters: p.critters.map((c) => ({
    ...c,
    stats: { run: v, swim: v, climb: v, fly: v },
  })),
});

const at = (cup: number, race: number, skill = 10): Profile => ({
  ...withSkill(newProfile("p", "Kit", "fox"), skill),
  cup,
  steps: CUPS.map((_, i) => (i < cup ? 5 : i === cup ? race : 0)),
  racesRun: 5 * cup + race,
});

function finish(before: Profile, ref: RaceRef, place: number): Settlement {
  const { track } = planRace(before, ref);
  const result = simulateRace(raceInput(before, ref, null, 1));
  expect(result.input.track).toBe(track);
  const outcome = settle(before, ref, place);
  return { ref, result, place, before, outcome, family: null };
}
const pulseOf = (s: Settlement) =>
  resultsPulse(s, trainTip(s.outcome.profile, s.ref));

describe("the results of a lost race", () => {
  const ref: RaceRef = { mode: "cup", cup: 0, race: 2 };

  it("lead to training while the critter is not ready, or far behind", () => {
    expect(pulseOf(finish(at(0, 2, 4), ref, 4))).toBe("train");
    expect(pulseOf(finish(at(0, 2, 19), ref, 6))).toBe("train");
  });

  it("lead to another try after a near miss of a ready critter, once", () => {
    const first = finish(at(0, 2, 19), ref, 4);
    expect(pulseOf(first)).toBe("next");
    const again = finish(first.outcome.profile, ref, 4);
    expect(pulseOf(again)).toBe("train");
  });

  it("never lead to training that has nothing left to give", () => {
    const s = finish(at(0, 2, 20), ref, 6);
    expect(pulseOf(finish(s.outcome.profile, ref, 6))).toBe("next");
  });

  it("do so in the trails too, and leave a won race as it was", () => {
    const trail: RaceRef = { mode: "trail", terrain: "run", step: 0 };
    expect(pulseOf(finish(at(0, 3, 4), trail, 6))).toBe("train");
    expect(pulseOf(finish(at(0, 3, 4), trail, 2))).toBeNull();
    // An older race again is no step missed.
    const old: RaceRef = { mode: "cup", cup: 0, race: 0 };
    const s = finish(at(0, 2, 19), old, 6);
    expect(nextUp(s, 1, []).label).toBe("Next race");
    expect(pulseOf(s)).toBe("next");
    expect(pulseOf(finish(at(0, 2, 19), ref, 1))).toBe("home");
  });
});

describe("a child who only presses what pulses", () => {
  /** Through cups 1 and 2; the races, and the worst row without training. */
  const play = (face: string, seed: number) => {
    let p: Profile = { ...newProfile(`p${seed}`, "Kit", face) };
    let races = 0;
    let lost = 0;
    let worst = 0;
    let n = 0;
    const next = () => seed * 1000 + ++n;
    const train = (terrain: Terrain) => {
      const run = createRun(next(), terrain, planRun(p));
      const player = createPlayer("loose", next());
      while (!run.finished) stepRun(run, player(run), FIXED_DT);
      p = applyTraining(p, terrain, starsFor(run.points)).profile;
      lost = 0;
    };
    let go: ReturnType<typeof homeHint>["go"] | "home" = homeHint(p).go;
    while (p.cup < 2 && races < 120) {
      if (go === "home") go = homeHint(p).go;
      else if (go === "box") {
        p = openBox(p, next(), nextBox(p) ?? undefined).profile;
        go = "home";
      } else if (go === "gadgets") {
        const id = usefulUpgrade(p);
        p = markGadgetsSeen(p);
        if (id) p = upgradeGadget(p, id);
        p = { ...p, seenHints: [UPGRADE_HINT] };
        go = "home";
      } else if (go === "train") {
        do train(nextSkill(p));
        while (trainingDue(p));
        go = "race";
      } else {
        const ref: RaceRef = {
          mode: "cup",
          cup: p.cup,
          race: p.steps[p.cup] ?? 0,
        };
        const id = firstChoice(p, gadgetCards(p, planRace(p, ref)));
        const gadget = gadgetAtLevel(id, p.gadgets[id] ?? 1);
        const result = simulateRace(raceInput(p, ref, gadget, next()));
        const { place } = racerFor(result, PLAYER_LANE);
        const outcome = settle(p, ref, place);
        const s = { ref, result, place, before: p, outcome, family: null };
        p = outcome.profile;
        races++;
        lost = outcome.advanced ? 0 : lost + 1;
        worst = Math.max(worst, lost);
        const pulse = pulseOf(s);
        expect(pulse).not.toBeNull();
        go = pulse === "next" ? "race" : (pulse as "home" | "train");
      }
    }
    return { races, worst, through: p.cup >= 2 };
  };

  it("gets through two cups, never losing three times without training", () => {
    const all = STARTER_SPECIES.flatMap((face) =>
      Array.from({ length: 20 }, (_, i) => play(face, i + 1)),
    );
    expect(all.every((r) => r.through)).toBe(true);
    expect(Math.max(...all.map((r) => r.worst))).toBeLessThanOrEqual(2);
    const mean = all.reduce((sum, r) => sum + r.races, 0) / all.length;
    if (process.env.SHOW)
      console.log(mean, Math.max(...all.map((r) => r.races)));
    expect(mean).toBeLessThan(25);
  }, 60_000);
});

describe("coins for a level up", () => {
  const rich = (): Profile => ({
    ...at(0, 2, 19),
    coins: 300,
    seenHints: [UPGRADE_HINT],
  });

  it("pulse once between two races, when they help in the next", () => {
    const p = rich();
    expect(homeHint(p).go).toBe("gadgets");
    const looked = markGadgetsSeen(p);
    expect(markGadgetsSeen(looked)).toBe(looked);
    expect(homeHint(looked).go).toBe("race");
    const raced = settle(looked, { mode: "cup", cup: 0, race: 0 }, 1).profile;
    expect(upgradeDue(raced)).toBe(true);
    expect(upgradeDue({ ...p, coins: 10 })).toBe(false);
  });

  it("name the gadget that is best there once it is better", () => {
    // Duckpond Dash only has running and swimming.
    const p = { ...at(0, 1, 10), coins: 300 };
    expect(["puff-floaties", "acorn-skates"]).toContain(usefulUpgrade(p));
  });
});

describe("boxes", () => {
  it("hold no starting gadget while a new one waits", () => {
    let p: Profile = { ...at(0, 0), boxes: 60 };
    const won: string[] = [];
    for (let seed = 0; won.length < 4 && seed < 60; seed++) {
      const { prize, profile } = openBox(p, seed);
      p = profile;
      if (prize?.kind !== "gadget") continue;
      expect(prize.tier).toBe("splash");
      if (!prize.duplicate) won.push(prize.id);
    }
    expect(new Set(won).size).toBe(4);
  });

  it("hold none at its top level while a new one waits", () => {
    const p: Profile = { ...at(1, 0), boxes: 1 };
    const gadgets = { ...p.gadgets, "snail-turbo": 6, "gecko-gloves": 8 };
    for (let seed = 0; seed < 400; seed++) {
      const { prize } = openBox({ ...p, gadgets }, seed);
      if (prize?.kind !== "gadget") continue;
      expect(["snail-turbo", "gecko-gloves"]).not.toContain(prize.id);
      expect(prize.tier).not.toBe("sprout");
    }
  });
});

describe("the trails", () => {
  it("open on the newest one that is not gold", () => {
    const open = (n: number) => (step: number) => step < n;
    expect(nextMedal([0, 0, 0, 0, 0, 0], open(3))).toBe(2);
    expect(nextMedal([0, 2, 3, 0, 0, 0], open(3))).toBe(1);
    expect(nextMedal([3, 3, 3, 0, 0, 0], open(3))).toBe(-1);
    const p = at(2, 0);
    expect(firstTrail(p)).toBe("run");
    const { modes } = p;
    const trails = { ...modes.trails, run: [3, 3, 3, 0, 0, 0] as const };
    expect(firstTrail({ ...p, modes: { ...modes, trails } as never })).not.toBe(
      "run",
    );
  });
});
