/**
 * What a player has reached in the race modes (docs/design/07_beta.md). Kept
 * apart from the rest of the modes, so that profile.ts and save.ts can use it.
 */
import { TERRAINS } from "../critters";
import { CUPS, RACES_PER_CUP } from "../cups";
import type { Terrain } from "../types";

/** None, bronze, silver, gold. */
export type Medal = 0 | 1 | 2 | 3;
export const MEDALS: readonly Medal[] = [0, 1, 2, 3];
export const GOLD: Medal = 3;

export interface ModesState {
  /** Wild races in a row with a top 3 place. */
  streak: number;
  bestStreak: number;
  /** Best medal of each trail race. */
  trails: Record<Terrain, Medal[]>;
  /** Best medal of each relay. */
  relays: Medal[];
  /** Species ids picked by hand; null lets the game pick the best team. */
  relayTeam: Record<Terrain, string> | null;
  familyWins: number;
  /** Races cleared in each Star Cup, 0 to 5; five is the star. */
  stars: number[];
}

/** One trail race per cup. */
export const TRAIL_STEPS = CUPS.length;
/** One relay per cup from the second. */
export const RELAY_STEPS = CUPS.length - 1;

export const TRAIL_PRIZE = { speciesId: "hedgehog", golds: 6 } as const;
export const RELAY_PRIZE = { speciesId: "barn-owl", golds: 3 } as const;

const noMedals = (n: number): Medal[] => Array.from({ length: n }, () => 0);

export function emptyModes(): ModesState {
  return {
    streak: 0,
    bestStreak: 0,
    trails: {
      run: noMedals(TRAIL_STEPS),
      swim: noMedals(TRAIL_STEPS),
      climb: noMedals(TRAIL_STEPS),
      fly: noMedals(TRAIL_STEPS),
    },
    relays: noMedals(RELAY_STEPS),
    relayTeam: null,
    familyWins: 0,
    stars: CUPS.map(() => 0),
  };
}

/** Its final is won: the star is on the trophy. */
export const starWon = (p: { modes: ModesState }, cup: number): boolean =>
  (p.modes.stars[cup] ?? 0) >= RACES_PER_CUP;

export const starCount = (p: { modes: ModesState }): number =>
  CUPS.filter((_, i) => starWon(p, i)).length;

export const countGolds = (medals: readonly Medal[]): number =>
  medals.filter((m) => m === GOLD).length;

export const allTrailMedals = (m: ModesState): Medal[] =>
  TERRAINS.flatMap((t) => m.trails[t]);

/** The prize species these medals have won. */
export function earnedFriends(m: ModesState): string[] {
  const won: string[] = [];
  if (countGolds(allTrailMedals(m)) >= TRAIL_PRIZE.golds)
    won.push(TRAIL_PRIZE.speciesId);
  if (countGolds(m.relays) >= RELAY_PRIZE.golds)
    won.push(RELAY_PRIZE.speciesId);
  return won;
}

/** The team if it is four different owned critters, or else null. */
export function cleanTeam(
  raw: unknown,
  owned: (speciesId: string) => boolean,
): Record<Terrain, string> | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { run, swim, climb, fly } = raw as Record<string, unknown>;
  const ids = [run, swim, climb, fly];
  if (!ids.every((id) => typeof id === "string" && owned(id))) return null;
  if (new Set(ids).size !== ids.length) return null;
  return { run, swim, climb, fly } as Record<Terrain, string>;
}
