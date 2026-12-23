/**
 * What the next race asks of the training (docs/design/10_release_quality.md,
 * S1): which race it is, the skill that helps most there, and whether the
 * active critter is ready for it.
 */
import { TERRAINS } from "./critters";
import { PLAYER_LANE, RACES_PER_CUP } from "./cups";
import { planRace, type RaceRef, raceInput, STAR_CUPS } from "./modes";
import {
  activeOwned,
  bestOwnedGadget,
  ceilingFor,
  type Profile,
  toRaceCritter,
  weakestSkill,
} from "./profile";
import { trainingGain } from "./rewards";
import { racerFor, SIM_CONFIG, simulateRace } from "./simulation";
import type { Critter, Terrain } from "./types";

export type NextRef = Extract<RaceRef, { mode: "cup" | "star" }>;

/** Training runs in a row that home asks for before it points at the race. */
export const MOST_WARM_UPS = 3;
/** Ready: on paper this share faster than the best rival, as luck evens it out. */
export const READY_LEAD = 0.025;

/** No luck: only skills, leanings and gadgets count. */
const CALM = { ...SIM_CONFIG, wobble: 0, quirkChance: 0 };

/** The next open cup race, after the cups a Star Cup race; null when all are won. */
export function nextRace(p: Profile): NextRef | null {
  const race = p.steps[p.cup] ?? 0;
  if (race < RACES_PER_CUP) return { mode: "cup", cup: p.cup, race };
  const cup = STAR_CUPS.findIndex(
    (_, i) => (p.modes.stars[i] ?? 0) < RACES_PER_CUP,
  );
  return cup < 0 ? null : { mode: "star", cup, race: p.modes.stars[cup] ?? 0 };
}

/**
 * The skill to train: the one in which a good run saves the active critter the
 * most time in the next race. Without a next race, or with nothing to gain
 * there, the weakest.
 */
export function nextSkill(p: Profile): Terrain {
  const owned = activeOwned(p);
  const weakest = weakestSkill(p, owned.speciesId);
  const ref = nextRace(p);
  if (!ref) return weakest;
  const { track, rule } = planRace(p, ref);
  const mine = toRaceCritter(p, owned);
  const seconds = (critter: Critter) => {
    const entries = [{ critter, gadget: null, lane: 0 }];
    const input = { track, seed: 1, entries };
    return racerFor(simulateRace(rule ? { ...input, rule } : input, CALM), 0)
      .finishTime;
  };
  const now = seconds(mine);
  let best = weakest;
  let most = 0;
  for (const t of TERRAINS) {
    const { gained } = trainingGain(p, t, 2);
    if (gained === 0) continue;
    const stats = { ...mine.stats, [t]: mine.stats[t] + gained };
    const saved = now - seconds({ ...mine, stats });
    if (saved > most + 1e-9) {
      best = t;
      most = saved;
    }
  }
  return best;
}

/** About even with the rivals of the next race, with the best gadget owned. */
export function raceReady(p: Profile): boolean {
  const ref = nextRace(p);
  if (!ref) return true;
  const { track, rule } = planRace(p, ref);
  const input = raceInput(p, ref, bestOwnedGadget(p, track, rule), 1);
  const { racers } = simulateRace(input, CALM);
  const time = (mine: boolean) =>
    Math.min(
      ...racers
        .filter((r) => (r.lane === PLAYER_LANE) === mine)
        .map((r) => r.finishTime),
    );
  return time(true) <= time(false) * (1 - READY_LEAD);
}

/**
 * Whether to train before the next race: until the critter is ready, after a
 * lost race for a run or two in any case, but never for long. Before the very
 * first race one run is enough.
 */
export function trainingDue(p: Profile): boolean {
  const { stats } = activeOwned(p);
  // With every skill full, only racing is left.
  if (TERRAINS.every((t) => stats[t] >= ceilingFor(p))) return false;
  if (p.racesRun === 0) return p.warmUps === 0;
  return p.warmUps < MOST_WARM_UPS && (p.warmUps < p.practice || !raceReady(p));
}
