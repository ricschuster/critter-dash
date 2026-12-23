/** Training and race rewards, and the small choices a player makes. */
import { addWon, type WonSpecial } from "./boxKinds";
import { CUPS, RACES_PER_CUP } from "./cups";
import { earnTokens, type FestivalGain, RUN_TOKENS } from "./festival";
import { befriend, RUN_FRIENDSHIP } from "./friendship";
import {
  activeOwned,
  ceilingFor,
  findOwned,
  newCritter,
  type Profile,
  raceUnlocked,
} from "./profile";
import { countRun } from "./tally";
import type { SpecialRun } from "./training/growth";
import { specialRun } from "./training/plan";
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
 * What 1, 2 and 3 stars add to a skill, by highest open cup: a good run is
 * worth clearly more than a lazy one. The last cup has the largest jump.
 */
export const TRAINING_GAIN: readonly (readonly [number, number, number])[] = [
  [2, 3, 5],
  [2, 3, 5],
  [2, 3, 5],
  [2, 3, 5],
  [2, 3, 5],
  [3, 5, 7],
];
/** On top for a special run, times the cup's scale. */
export const SPECIAL_COINS = 10;
/** Times the gain of a critter that is behind your best in that skill. */
export const CATCH_UP = 2;
/** A species won later starts at this share of the ceiling in every skill. */
export const PRIZE_START = 0.55;
/** Training runs that home asks for after a lost race, ready or not. */
export const PRACTICE_RUNS = 2;
export const BOXES_PER_STEP = 1;
export const BOXES_PER_CUP_WIN = 2;
/** One of the boxes of a cup win and of a Star Cup win. */
export const WIN_SPECIAL: WonSpecial = { legendary: 1 };
/** This race of a cup (from 0) brings a Cute Box for its surprise box. */
export const CUTE_RACE = 2;

/**
 * The boxes for clearing a race of a cup, or of a Star Cup, for the first time;
 * races from 0.
 */
export function clearBoxes(
  raceIndex: number,
  star = false,
): { boxes: number; special: WonSpecial } {
  if (raceIndex === RACES_PER_CUP - 1)
    return { boxes: BOXES_PER_CUP_WIN, special: WIN_SPECIAL };
  const cute = !star && raceIndex === CUTE_RACE;
  return { boxes: BOXES_PER_STEP, special: cute ? { cute: 1 } : {} };
}

/** Race and box coins grow by a quarter per cup. */
export function cupScale(cupIndex: number): number {
  return 1 + 0.25 * cupIndex;
}

export interface TrainingOutcome {
  profile: Profile;
  gained: number;
  /** For a skill at the ceiling, and for a special run. */
  coins: number;
  /** The part of the coins that a special run paid. */
  bonus: number;
  /** The gain was doubled, to catch up with a friend. */
  doubled: boolean;
  /** Tokens and presents of a festival; its coins are not in `coins`. */
  festival: FestivalGain | null;
}

/**
 * Whether a run on this skill counts double: another critter that has been
 * trained is better at it. Friends nobody trained yet do not count, so a new
 * player's first critter learns at the usual pace.
 */
export function catchesUp(
  p: Profile,
  terrain: Terrain,
  speciesId = p.activeCritter,
): boolean {
  const stat = findOwned(p, speciesId)?.stats[terrain];
  if (stat === undefined) return false;
  const { trained } = p.album.tally;
  return p.critters.some(
    (c) =>
      c.speciesId !== speciesId &&
      trained.includes(c.speciesId) &&
      c.stats[terrain] > stat,
  );
}

/** What a run adds to a skill of the active critter; nothing at the ceiling. */
export function trainingGain(
  p: Profile,
  terrain: Terrain,
  stars: Stars,
): { gained: number; doubled: boolean } {
  const ceiling = ceilingFor(p);
  const stat = activeOwned(p).stats[terrain];
  if (stat >= ceiling) return { gained: 0, doubled: false };
  const gains = TRAINING_GAIN[p.cup] ?? (TRAINING_GAIN[0] as [2, 3, 5]);
  const raw = gains[stars - 1] as number;
  const full = stat >= HALF_GAIN_FROM * ceiling ? Math.ceil(raw / 2) : raw;
  const doubled = catchesUp(p, terrain);
  const gained = Math.min(full * (doubled ? CATCH_UP : 1), ceiling - stat);
  return { gained, doubled };
}

/**
 * One finished training run by the active critter. With the day it also counts
 * for the festival that runs on it.
 */
export function applyTraining(
  p: Profile,
  terrain: Terrain,
  stars: Stars,
  special: SpecialRun | null = specialRun(p),
  day?: number,
): TrainingOutcome {
  const run = payTraining(p, terrain, stars, special);
  if (run.profile === p) return { ...run, festival: null };
  const { profile, gain } = earnTokens(run.profile, RUN_TOKENS, day);
  return { ...run, profile, festival: gain };
}

function payTraining(
  p: Profile,
  terrain: Terrain,
  stars: Stars,
  special: SpecialRun | null,
): Omit<TrainingOutcome, "festival"> {
  if (![1, 2, 3].includes(stars))
    return { profile: p, gained: 0, coins: 0, bonus: 0, doubled: false };
  const bonus = special ? Math.round(SPECIAL_COINS * cupScale(p.cup)) : 0;
  p = befriend(p, [p.activeCritter], RUN_FRIENDSHIP);
  const critter = activeOwned(p);
  const { album } = countRun(p, critter.speciesId, terrain, stars);
  const ceiling = ceilingFor(p);
  const warmUps = p.warmUps + 1;
  const stat = critter.stats[terrain];
  if (stat >= ceiling) {
    const coins = CEILING_COINS * stars + bonus;
    return {
      profile: { ...p, album, warmUps, coins: p.coins + coins },
      gained: 0,
      coins,
      bonus,
      doubled: false,
    };
  }
  const { gained, doubled } = trainingGain(p, terrain, stars);
  const trained = {
    ...critter,
    stats: { ...critter.stats, [terrain]: stat + gained },
  };
  return {
    profile: {
      ...p,
      album,
      warmUps,
      coins: p.coins + bonus,
      critters: p.critters.map((c) => (c === critter ? trained : c)),
    },
    gained,
    coins: bonus,
    bonus,
    doubled,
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
  /** Boxes won by this race, of all kinds together. */
  boxes: number;
  /** Those of them that are no surprise boxes. */
  special: WonSpecial;
  /** A race step was cleared for the first time. */
  advanced: boolean;
  /** The cup was won for the first time. */
  cupWon: boolean;
  newSpecies: string | null;
}

/**
 * Pays out a finished race; a locked race or a bad place changes nothing. When
 * the next step was not cleared, home asks for some training.
 */
export function applyRace(
  p: Profile,
  cupIndex: number,
  raceIndex: number,
  place: number,
): RaceOutcome {
  const cup = CUPS[cupIndex];
  const none = {
    profile: p,
    coins: 0,
    boxes: 0,
    special: {},
    advanced: false,
    cupWon: false,
    newSpecies: null,
  };
  if (!cup || !raceUnlocked(p, cupIndex, raceIndex)) return none;
  if (!Number.isInteger(place) || place < 1) return none;
  const final = raceIndex === RACES_PER_CUP - 1;
  const advanced = raceIndex === p.steps[cupIndex] && place <= (final ? 1 : 3);
  const cupWon = advanced && final;
  const missed = !advanced && raceIndex === p.steps[cupIndex];
  const byPlace = PLACE_COINS[
    Math.min(place, PLACE_COINS.length) - 1
  ] as number;
  let coins = Math.round(byPlace * cupScale(cupIndex));
  if (cupWon) coins += CUP_WIN_COINS * (cupIndex + 1);
  const { boxes, special } = advanced
    ? clearBoxes(raceIndex)
    : { boxes: 0, special: {} };
  let next: Profile = {
    ...addWon(p, boxes, special),
    coins: p.coins + coins,
    racesRun: p.racesRun + 1,
    warmUps: 0,
    practice: missed ? PRACTICE_RUNS : 0,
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
  return {
    profile: next,
    coins,
    boxes,
    special,
    advanced,
    cupWon,
    newSpecies,
  };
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
