/** Which race modes are open, and which of them were never tried. */
import { type ModeId, modeOpen } from "../core/modes";
import type { Profile } from "../core/profile";
import { markHintSeen } from "../core/rewards";

/** The visitor is not in the hub: it stands in the meadow. */
export type HubMode = Exclude<ModeId, "visit">;

/** In the order of the hub. */
export const MODES: readonly HubMode[] = [
  "cup",
  "wild",
  "trail",
  "relay",
  "family",
  "star",
];

/** Once open, the Star Cups stand beside the cups. */
export function modesFor(p: Profile): readonly HubMode[] {
  if (!modeOpen(p, "star", 1).open) return MODES;
  return ["cup", "star", ...MODES.filter((m) => m !== "cup" && m !== "star")];
}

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
