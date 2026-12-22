/** First-run guidance: which button on the home screen pulses. */
import type { Profile } from "../core/profile";

/** Marked as seen when the player first opens training. */
export const TRAIN_HINT = "train";

export function homeHint(p: Profile): "train" | "race" | null {
  if (p.racesRun > 0) return null;
  return p.seenHints.includes(TRAIN_HINT) ? "race" : "train";
}
