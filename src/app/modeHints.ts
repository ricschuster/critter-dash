/** Which race modes are open, and which of them were never tried. */
import { type ModeId, modeOpen } from "../core/modes";
import type { Profile } from "../core/profile";
import { markHintSeen } from "../core/rewards";

/** In the order of the hub. */
export const MODES: readonly ModeId[] = [
  "cup",
  "wild",
  "trail",
  "relay",
  "family",
];

const modeHint = (mode: ModeId) => `mode-${mode}`;

/** Open, but never opened from the hub; the cups are known by then. */
export function isNewMode(
  p: Profile,
  mode: ModeId,
  playerCount: number,
): boolean {
  return (
    mode !== "cup" &&
    modeOpen(p, mode, playerCount).open &&
    !p.seenHints.includes(modeHint(mode))
  );
}

export const markModeSeen = (p: Profile, mode: ModeId): Profile =>
  markHintSeen(p, modeHint(mode));
