/** Which button on the home screen pulses: always one sensible next step. */
import {
  ceilingFor,
  isChampion,
  type Profile,
  skillToTrain,
} from "../core/profile";
import type { Terrain } from "../core/types";
import { shopReady, upgradesReady } from "./collect";

/** Marked as seen when the player first opens training. */
export const TRAIN_HINT = "train";
/** Marked as seen at the first level up. */
export const UPGRADE_HINT = "upgrade";

/** Marked as seen when the big celebration starts. */
export const ENDING_HINT = "ending";

/** The last cup is won, but the celebration was not seen yet. */
export function endingDue(p: Profile): boolean {
  return isChampion(p) && !p.seenHints.includes(ENDING_HINT);
}

export interface NextStep {
  go: "train" | "race" | "box" | "gadgets";
  /** The skill to train, when a race named one. */
  terrain?: Terrain;
}

/**
 * Boxes first, then the first level up ever. After a lost race a few training
 * runs on the skill that lost it, and otherwise the next race.
 */
export function homeHint(p: Profile): NextStep {
  const seen = (hint: string) => p.seenHints.includes(hint);
  if (p.boxes > 0) return { go: "box" };
  if (upgradesReady(p).length > 0 && !seen(UPGRADE_HINT))
    return { go: "gadgets" };
  if (p.racesRun === 0) return { go: seen(TRAIN_HINT) ? "race" : "train" };
  if (p.practice) {
    const terrain = skillToTrain(p, p.practice.terrain);
    const active = p.critters.find((c) => c.speciesId === p.activeCritter);
    // With every skill full, only racing is left.
    if ((active?.stats[terrain] ?? 0) < ceilingFor(p))
      return { go: "train", terrain };
  }
  return { go: "race" };
}

export type HomeTile = "train" | "gadgets" | "shop" | "box";

/**
 * The buttons under "Race". A new player starts with training only; the others
 * come when there is something in them, so that nothing empty calls for a tap.
 */
export function homeTiles(p: Profile): HomeTile[] {
  const raced = (races: number) => p.racesRun >= races;
  return [
    "train",
    ...(raced(1) ? (["gadgets"] as const) : []),
    ...(raced(2) || shopReady(p) ? (["shop"] as const) : []),
    ...(raced(3) || p.boxes > 0 ? (["box"] as const) : []),
  ];
}
