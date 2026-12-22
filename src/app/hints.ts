/** First-run guidance: which button on the home screen pulses. */
import type { Profile } from "../core/profile";
import { upgradesReady } from "./collect";

/** Marked as seen when the player first opens training. */
export const TRAIN_HINT = "train";
/** Marked as seen when the first box is opened. */
export const BOX_HINT = "box";
/** Marked as seen at the first level up. */
export const UPGRADE_HINT = "upgrade";

export function homeHint(
  p: Profile,
): "train" | "race" | "box" | "gadgets" | null {
  const seen = (hint: string) => p.seenHints.includes(hint);
  if (p.boxes > 0 && !seen(BOX_HINT)) return "box";
  if (upgradesReady(p).length > 0 && !seen(UPGRADE_HINT)) return "gadgets";
  if (p.racesRun > 0) return null;
  return seen(TRAIN_HINT) ? "race" : "train";
}
