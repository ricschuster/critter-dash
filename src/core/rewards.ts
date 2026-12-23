/** Training and race rewards, and the small choices a player makes. */
import { CUPS, RACES_PER_CUP } from "./cups";
import {
  activeOwned,
  ceilingFor,
  findOwned,
  newCritter,
  type Profile,
  raceUnlocked,
} from "./profile";
import { countRun } from "./tally";
import type { Stars } from "./training/stars";
import type { Terrain } from "./types";

/** Coins for 1st, 2nd, 3rd and any later place in the first cup. */
export const PLACE_COINS = [30, 20, 15, 5] as const;
/** Cup win coins are this times the cup number. */
export const CUP_WIN_COINS = 100;
/** Coins per star for a run on a skill already at the ceiling. */
export const CEILING_COINS = 5;
/** From this share of the ceiling, training gains are halved. */
export const HALF_GAIN_FROM = 0.75;
/**
 * Added to the stars for the gain, by highest open cup. Stars alone left a
 * player behind the rising ceilings, most of all in the last cup's jump of 20.
 */
export const TRAINING_BONUS: readonly number[] = [1, 1, 1, 1, 1, 3];
/** A species won later starts at this share of the ceiling in every skill. */
export const PRIZE_START = 0.55;
/** Training runs that home asks for after a lost race. */
export const PRACTICE_RUNS = 2;
export const BOXES_PER_STEP = 1;
export const BOXES_PER_CUP_WIN = 2;

/** Race and box coins grow by a quarter per cup. */
export function cupScale(cupIndex: number): number {
  return 1 + 0.25 * cupIndex;
}

export interface TrainingOutcome {
  profile: Profile;
  gained: number;
  coins: number;
}

/** One finished training run by the active critter. */
export function applyTraining(
  p: Profile,
  terrain: Terrain,
  stars: Stars,
): TrainingOutcome {
  if (![1, 2, 3].includes(stars)) return { profile: p, gained: 0, coins: 0 };
  const critter = activeOwned(p);
  const { album } = countRun(p, critter.speciesId, terrain, stars);
  const ceiling = ceilingFor(p);
  const left = (p.practice?.runs ?? 0) - 1;
  const practice =
    p.practice && left > 0 ? { ...p.practice, runs: left } : null;
  const stat = critter.stats[terrain];
  if (stat >= ceiling) {
    const coins = CEILING_COINS * stars;
    return {
      profile: { ...p, album, practice, coins: p.coins + coins },
      gained: 0,
      coins,
    };
  }
  const raw = stars + (TRAINING_BONUS[p.cup] ?? 1);
  const full = stat >= HALF_GAIN_FROM * ceiling ? Math.ceil(raw / 2) : raw;
  const gained = Math.min(full, ceiling - stat);
  const trained = {
    ...critter,
    stats: { ...critter.stats, [terrain]: stat + gained },
  };
  return {
    profile: {
      ...p,
      album,
      practice,
      critters: p.critters.map((c) => (c === critter ? trained : c)),
    },
    gained,
    coins: 0,
  };
}

/** A species won later joins, with a head start in every skill. */
export function addFriend(p: Profile, speciesId: string): Profile {
  if (findOwned(p, speciesId)) return p;
  const skill = Math.round(PRIZE_START * ceilingFor(p));
  return { ...p, critters: [...p.critters, newCritter(speciesId, skill)] };
}

export interface RaceOutcome {
  profile: Profile;
  coins: number;
  /** Boxes won by this race. */
  boxes: number;
  /** A race step was cleared for the first time. */
  advanced: boolean;
  /** The cup was won for the first time. */
  cupWon: boolean;
  newSpecies: string | null;
}

/**
 * Pays out a finished race; a locked race or a bad place changes nothing.
 * `lost` is the skill that lost the most time, for home to ask for after a race
 * that did not clear its step.
 */
export function applyRace(
  p: Profile,
  cupIndex: number,
  raceIndex: number,
  place: number,
  lost?: Terrain,
): RaceOutcome {
  const cup = CUPS[cupIndex];
  const none = {
    profile: p,
    coins: 0,
    boxes: 0,
    advanced: false,
    cupWon: false,
    newSpecies: null,
  };
  if (!cup || !raceUnlocked(p, cupIndex, raceIndex)) return none;
  if (!Number.isInteger(place) || place < 1) return none;
  const final = raceIndex === RACES_PER_CUP - 1;
  const advanced = raceIndex === p.steps[cupIndex] && place <= (final ? 1 : 3);
  const cupWon = advanced && final;
  let { practice } = p;
  if (advanced) practice = null;
  else if (lost && raceIndex === p.steps[cupIndex])
    practice = { terrain: lost, runs: PRACTICE_RUNS };
  const byPlace = PLACE_COINS[
    Math.min(place, PLACE_COINS.length) - 1
  ] as number;
  let coins = Math.round(byPlace * cupScale(cupIndex));
  if (cupWon) coins += CUP_WIN_COINS * (cupIndex + 1);
  const boxes = cupWon ? BOXES_PER_CUP_WIN : advanced ? BOXES_PER_STEP : 0;
  let next: Profile = {
    ...p,
    coins: p.coins + coins,
    boxes: p.boxes + boxes,
    racesRun: p.racesRun + 1,
    practice,
    steps: advanced
      ? p.steps.map((s, i) => (i === cupIndex ? s + 1 : s))
      : p.steps,
  };
  let newSpecies: string | null = null;
  if (cupWon) {
    next = {
      ...next,
      cup: Math.max(next.cup, Math.min(cupIndex + 1, CUPS.length - 1)),
      trophies: [...next.trophies, cup.id],
    };
    const prize = cup.prizeSpecies;
    if (prize && !findOwned(next, prize)) {
      newSpecies = prize;
      next = addFriend(next, prize);
    }
  }
  return { profile: next, coins, boxes, advanced, cupWon, newSpecies };
}

export function selectCritter(p: Profile, speciesId: string): Profile {
  return findOwned(p, speciesId) ? { ...p, activeCritter: speciesId } : p;
}

/** Remembers the gadget taken into a race, to preselect it next time. */
export function chooseGadget(p: Profile, id: string | null): Profile {
  if (id !== null && p.gadgets[id] === undefined) return p;
  return { ...p, lastGadget: id };
}

export function markHintSeen(p: Profile, hint: string): Profile {
  return p.seenHints.includes(hint)
    ? p
    : { ...p, seenHints: [...p.seenHints, hint] };
}
