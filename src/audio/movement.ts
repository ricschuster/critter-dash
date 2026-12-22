/** Your critter's own footfalls, strokes and wing beats, in races and training. */
import type { ThemeId } from "../core/types";
import type { Phase } from "../view/trackPath";
import { play } from "./effects";
import type { EffectId } from "./ids";
import { gainOf } from "./mixer";

/** Kept well under the events. */
const MOVEMENT_DB = -10;
/** Sounds a second; never more than this, however fast the critter is. */
const TOP_RATE = 5;
/** Slower than this is standing. */
const STILL = 0.5;

export function movementOf(
  phase: Phase,
  speed: number,
  theme: ThemeId,
): { id: EffectId; rate: number } {
  switch (phase) {
    case "swim":
      return { id: "paddle", rate: 2.7 };
    case "glide":
      return { id: "flap", rate: 2.2 };
    case "climbUp":
    case "lip":
      return { id: "climb", rate: 3.2 };
    default:
      return {
        // Rock underfoot; grass, sand, leaves and snow are soft.
        id: theme === "canyon" ? "step-hard" : "step-soft",
        // Two footfalls to a stride of the animation.
        rate: Math.min(TOP_RATE, (5 + speed * 0.85) / Math.PI),
      };
  }
}

/** Call each frame with real seconds, so a faster clock does not rattle. */
export function createStepper(theme: ThemeId) {
  let due = 0;
  return (dt: number, phase: Phase, speed: number): void => {
    if (speed < STILL) return;
    const { id, rate } = movementOf(phase, speed, theme);
    due += dt * rate;
    if (due < 1) return;
    due %= 1;
    play(id, { gain: gainOf(MOVEMENT_DB) });
  };
}
