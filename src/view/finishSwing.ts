/**
 * After the line the camera swings round to the front, low and close, for a good
 * look at a critter that cheers or is a good sport. Pure numbers.
 */
import { smoothstep } from "./cameraBlend";
import { CRITTER_MID } from "./critterModels";
import type { CameraPose, Vec } from "./raceCamera";

const DEG = Math.PI / 180;
/** Seconds the swing takes. */
export const SWING_SECONDS = 2;
/** It starts this long after the line (seconds). */
export const SWING_AFTER = 0.2;
/** Where it ends: nearly in front, just above the eyes. */
const FRONT = { yaw: 158 * DEG, pitch: 9 * DEG };
/** Distance at the end, on an upright and on a wide screen (metres). */
const NEAR = { upright: 5.3, wide: 4.6 };
/** Halfway, where it goes past the others (metres). */
const MIDWAY = 4.2;
/** The picture's middle, from the critter's: a wide screen has a button below. */
const AIM = { upright: 0.2, wide: -0.3 };
/** Half the width that is free of trees, and how high those are (metres). */
const SIDE = 4.7;
const TREE_TOP = 6;
/** A critter runs on this far past the line, out of the row of the others. */
export const RUN_OUT = 1.5;
const RUN_OUT_SECONDS = 0.8;

/** Metres past the line, `t` seconds after it. */
export function runOut(t: number): number {
  const u = Math.min(1, Math.max(0, t / RUN_OUT_SECONDS));
  // Off at a run and slowing down.
  return RUN_OUT * u * (2 - u);
}

/** Soft at both ends and even in between: nowhere so fast that it dazes. */
function evenly(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  const soft = 0.3;
  const top = 1 / (1 - soft);
  if (v < soft) return (top * v * v) / (2 * soft);
  if (v > 1 - soft) return 1 - (top * (1 - v) ** 2) / (2 * soft);
  return top * (v - soft / 2);
}

/** The pose `t` seconds into a swing that began at `from`, round `feet`. */
export function swingPose(
  t: number,
  from: CameraPose,
  feet: Vec,
  aspect: number,
): CameraPose {
  const at = { x: feet.x, y: feet.y + CRITTER_MID, z: feet.z };
  const shape = aspect < 1 ? "upright" : "wide";
  const u = t / SWING_SECONDS;
  const mix = (a: number, b: number, v: number) => a + (b - a) * v;
  const d = { x: from.x - at.x, y: from.y - at.y, z: from.z - at.z };
  const far = Math.hypot(d.x, d.y, d.z);
  // Close first, then down, then round: between the trees at the side, under
  // the banner, and never with the critter out of the picture.
  const close = evenly(u * 2);
  const down = evenly((u - 0.12) * 2.1);
  const k = evenly((u - 0.22) / 0.78);
  const out = smoothstep((u - 0.6) / 0.4);
  const r = mix(mix(far, MIDWAY, close), NEAR[shape], out);
  const yaw = mix(Math.atan2(d.x, d.z), FRONT.yaw, k);
  const pitch = mix(Math.asin(d.y / far), FRONT.pitch, down);
  const flat = Math.cos(pitch) * r;
  const y = at.y + Math.sin(pitch) * r;
  // Trees line the track: over their tops it may be outside, below it may not.
  const side = SIDE + Math.max(0, y - feet.y - TREE_TOP);
  return {
    x: Math.min(side, Math.max(-side, at.x + Math.sin(yaw) * flat)),
    y,
    z: at.z + Math.cos(yaw) * flat,
    aimX: mix(from.aimX, at.x, close),
    aimY: mix(from.aimY, at.y + AIM[shape], close),
    aimZ: mix(from.aimZ, at.z, close),
  };
}
