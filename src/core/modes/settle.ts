/** What a finished race pays and unlocks, in every mode. */

import { CUPS, RACES_PER_CUP } from "../cups";
import { findOwned, type Profile } from "../profile";
import {
  addFriend,
  applyRace,
  BOXES_PER_CUP_WIN,
  BOXES_PER_STEP,
  cupScale,
  PLACE_COINS,
  PRACTICE_RUNS,
  type RaceOutcome,
} from "../rewards";
import type { Terrain } from "../types";
import { type FamilyRef, LANES, type RaceRef, refOpen } from "./plan";
import {
  allTrailMedals,
  countGolds,
  earnedFriends,
  GOLD,
  type Medal,
  type ModesState,
  RELAY_PRIZE,
  TRAIL_PRIZE,
} from "./state";

/** Coins for having no medal, bronze, silver and gold, before the cup scale. */
export const MEDAL_COINS = [0, 20, 40, 60] as const;
export const BOXES_PER_FIRST_GOLD = 1;
/** Every this many races of a streak give a box. */
export const STREAK_BOX_EVERY = 3;
/** For winning a Star Cup, on top of the place. */
export const STAR_COINS = 400;
export const FAMILY_COINS = 10;
export const FAMILY_WIN_COINS = 20;

export interface ModeOutcome extends RaceOutcome {
  /** The medal of this race; always 0 outside trails and relays. */
  medal: Medal;
  /** The medal beats the best one so far. */
  better: boolean;
  /** The wild streak after this race. */
  streak: number;
  /** This race ended a streak. */
  streakEnded: boolean;
  /** This race won a star for the first time. */
  star: boolean;
}

export function medalFor(place: number): Medal {
  return place === 1 ? 3 : place === 2 ? 2 : place === 3 ? 1 : 0;
}

const placeCoins = (place: number, cupIndex: number): number =>
  Math.round(
    (PLACE_COINS[Math.min(place, PLACE_COINS.length) - 1] as number) *
      cupScale(cupIndex),
  );

/** Coins that all medals up to this one have paid. */
const medalCoins = (medal: Medal, cupIndex: number): number =>
  Math.round(MEDAL_COINS[medal] * cupScale(cupIndex));

/**
 * Pays out a finished race; a locked race or a bad place changes nothing.
 * `lost` is the skill that lost the most time. After a race out of the top 3
 * home asks for it, except after a relay, where it belongs to a friend who may
 * not be the active critter. Family races use `settleFamily`.
 */
export function settle(
  p: Profile,
  ref: RaceRef,
  place: number,
  lost?: Terrain,
): ModeOutcome {
  const { streak } = p.modes;
  const none: ModeOutcome = {
    profile: p,
    coins: 0,
    boxes: 0,
    advanced: false,
    cupWon: false,
    newSpecies: null,
    medal: 0,
    better: false,
    streak,
    streakEnded: false,
    star: false,
  };
  if (ref.mode === "cup")
    return { ...none, ...applyRace(p, ref.cup, ref.race, place, lost) };
  if (ref.mode === "family" || !refOpen(p, ref)) return none;
  if (!Number.isInteger(place) || place < 1 || place > LANES) return none;

  const medal = medalFor(place);
  const pay = (coins: number, boxes: number, modes: ModesState): Profile => ({
    ...p,
    coins: p.coins + coins,
    boxes: p.boxes + boxes,
    racesRun: p.racesRun + 1,
    practice:
      medal === 0 && lost && ref.mode !== "relay"
        ? { terrain: lost, runs: PRACTICE_RUNS }
        : p.practice,
    modes,
  });

  if (ref.mode === "wild") {
    const now = medal > 0 ? streak + 1 : 0;
    const coins = placeCoins(place, p.cup);
    const boxes = now > 0 && now % STREAK_BOX_EVERY === 0 ? 1 : 0;
    const bestStreak = Math.max(p.modes.bestStreak, now);
    return {
      ...none,
      profile: pay(coins, boxes, { ...p.modes, streak: now, bestStreak }),
      coins,
      boxes,
      streak: now,
      streakEnded: streak > 0 && now === 0,
    };
  }

  if (ref.mode === "star") {
    const done = p.modes.stars[ref.cup] ?? 0;
    const final = ref.race === RACES_PER_CUP - 1;
    const advanced = ref.race === done && place <= (final ? 1 : 3);
    const star = advanced && final;
    const coins = placeCoins(place, CUPS.length - 1) + (star ? STAR_COINS : 0);
    const boxes = star ? BOXES_PER_CUP_WIN : advanced ? BOXES_PER_STEP : 0;
    const stars = p.modes.stars.map((n, i) =>
      advanced && i === ref.cup ? n + 1 : n,
    );
    const profile = pay(coins, boxes, { ...p.modes, stars });
    return { ...none, profile, coins, boxes, advanced, star };
  }

  const { step } = ref;
  const cupIndex = ref.mode === "trail" ? step : step + 1;
  const medals =
    ref.mode === "trail" ? p.modes.trails[ref.terrain] : p.modes.relays;
  const before = medals[step] ?? 0;
  const better = medal > before;
  let coins = placeCoins(place, cupIndex);
  let boxes = 0;
  let { modes } = p;
  if (better) {
    coins += medalCoins(medal, cupIndex) - medalCoins(before, cupIndex);
    if (medal === GOLD) boxes = BOXES_PER_FIRST_GOLD;
    const next = medals.map((m, i) => (i === step ? medal : m));
    modes =
      ref.mode === "trail"
        ? { ...modes, trails: { ...modes.trails, [ref.terrain]: next } }
        : { ...modes, relays: next };
  }
  let profile = pay(coins, boxes, modes);
  const prize = (ref.mode === "trail" ? TRAIL_PRIZE : RELAY_PRIZE).speciesId;
  let newSpecies: string | null = null;
  if (earnedFriends(modes).includes(prize) && !findOwned(p, prize)) {
    profile = addFriend(profile, prize);
    newSpecies = prize;
  }
  return { ...none, profile, coins, boxes, newSpecies, medal, better };
}

/**
 * Pays everyone who took part; `places` is by profile id. If a player or a
 * place is missing nothing changes and `winner` is "".
 */
export function settleFamily(
  profiles: Profile[],
  ref: FamilyRef,
  places: Readonly<Record<string, number>>,
): { profiles: Profile[]; coins: Record<string, number>; winner: string } {
  const ids = ref.players.map((x) => x.profileId);
  const place = (id: string) => places[id] ?? 0;
  const ok =
    ids.length > 0 &&
    ids.every((id) => place(id) >= 1 && profiles.some((p) => p.id === id));
  if (!ok) return { profiles, coins: {}, winner: "" };
  const winner = ids.reduce((a, b) => (place(b) < place(a) ? b : a));
  const coins = Object.fromEntries(
    ids.map((id) => [id, id === winner ? FAMILY_WIN_COINS : FAMILY_COINS]),
  );
  return {
    coins,
    winner,
    profiles: profiles.map((p) => {
      const won = coins[p.id];
      if (won === undefined) return p;
      const familyWins = p.modes.familyWins + (p.id === winner ? 1 : 0);
      return {
        ...p,
        coins: p.coins + won,
        racesRun: p.racesRun + 1,
        modes: { ...p.modes, familyWins },
      };
    }),
  };
}

export interface MedalSummary {
  gold: number;
  silver: number;
  bronze: number;
  /** Races in the set. */
  total: number;
}

function summary(medals: readonly Medal[]): MedalSummary {
  const count = (m: Medal) => medals.filter((x) => x === m).length;
  return {
    gold: count(3),
    silver: count(2),
    bronze: count(1),
    total: medals.length,
  };
}

/** One trail, or all four together. */
export function trailMedals(p: Profile, terrain?: Terrain): MedalSummary {
  return summary(terrain ? p.modes.trails[terrain] : allTrailMedals(p.modes));
}

export function relayMedals(p: Profile): MedalSummary {
  return summary(p.modes.relays);
}

/** Golds in trails and relays together. */
export function totalGolds(p: Profile): number {
  return countGolds(allTrailMedals(p.modes)) + countGolds(p.modes.relays);
}

export interface PrizeProgress {
  speciesId: string;
  golds: number;
  needed: number;
  /** Golds still to win, 0 when done. */
  left: number;
  owned: boolean;
}

/** How far off the friend of the trails or the relays is. */
export function prizeProgress(
  p: Profile,
  mode: "trail" | "relay",
): PrizeProgress {
  const { speciesId, golds: needed } =
    mode === "trail" ? TRAIL_PRIZE : RELAY_PRIZE;
  const golds = (mode === "trail" ? trailMedals(p) : relayMedals(p)).gold;
  return {
    speciesId,
    golds,
    needed,
    left: Math.max(0, needed - golds),
    owned: findOwned(p, speciesId) !== undefined,
  };
}
