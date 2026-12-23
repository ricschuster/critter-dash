/**
 * After the line your critter runs on through the gate and the camera dives
 * after it, over the heads of the others and under the banner. Then it swings
 * round to the front, low and close, for a good look at a critter that cheers
 * or is a good sport. Pure numbers.
 */
import { smoothstep } from "./cameraBlend";
import { CRITTER_MID } from "./critterModels";
import type { CameraPose, Vec } from "./raceCamera";

const DEG = Math.PI / 180;
/** Seconds the swing takes. */
export const SWING_SECONDS = 2.2;
/** It starts this long after the line (seconds). */
export const SWING_AFTER = 0.2;
/** Where it ends: nearly in front, just above the eyes. */
const FRONT = { yaw: 158 * DEG, pitch: 9 * DEG };
/** Behind the critter it looks down this much: over the row, under the gate. */
const DIVE = 33 * DEG;
/** Distance at the end, on an upright and on a wide screen (metres). */
const NEAR = { upright: 5.3, wide: 4.6 };
/** Halfway, where it goes past the critter's side (metres). */
const MIDWAY = 4.2;
/** The picture's middle, from the critter's: a wide screen has a button below. */
const AIM = { upright: 0.2, wide: -0.3 };
/** Half the width that is free of trees, and how high those are (metres). */
const SIDE = 4.7;
const TREE_TOP = 6;
/** With less room than this on its right the camera goes round the left. */
const ROOM = 3;
/** A critter runs on this far past the line, out of the row of the others. */
export const RUN_OUT = 1.5;
const RUN_OUT_SECONDS = 0.8;
/** The one in the close-up goes this much further, out of the gate. */
export const RUN_ON = 3;
const RUN_ON_SECONDS = 1.1;

/** The finish gate: this far past the line, its height, and its lowest flag. */
export const GATE = { past: 1.9, height: 5, flags: 1.35 };

/** Metres past the line, `t` seconds after it. */
export function runOut(t: number): number {
  const u = Math.min(1, Math.max(0, t / RUN_OUT_SECONDS));
  // Off at a run and slowing down.
  return RUN_OUT * u * (2 - u);
}

/** Metres more for the one in the close-up, `t` seconds into the swing. */
export function runOn(t: number): number {
  return RUN_ON * evenly(t / RUN_ON_SECONDS);
}

/**
 * Whether a critter with its feet at `other` stands between the camera and a
 * point: `reach` is half its width with a gadget, `high` how tall it is.
 */
export function inTheWay(
  camera: Vec,
  point: Vec,
  other: Vec,
  reach = 0.9,
  high = 2.6,
): boolean {
  const d = {
    x: point.x - camera.x,
    y: point.y - camera.y,
    z: point.z - camera.z,
  };
  // Where the line of sight comes nearest to it, seen from above.
  const flat = d.x * d.x + d.z * d.z;
  const u =
    ((other.x - camera.x) * d.x + (other.z - camera.z) * d.z) /
    Math.max(1e-6, flat);
  const v = Math.min(1, Math.max(0, u));
  const away = Math.hypot(
    camera.x + d.x * v - other.x,
    camera.z + d.z * v - other.z,
  );
  if (away >= reach) return false;
  const y = camera.y + d.y * v;
  return y > other.y - 0.2 && y < other.y + high;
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
  /** How large the critter is drawn. */
  size = 1,
): CameraPose {
  const at = { x: feet.x, y: feet.y + CRITTER_MID * size, z: feet.z };
  // Not in full, as the gate and the trees keep their size.
  const near = (1 + size) / 2;
  const shape = aspect < 1 ? "upright" : "wide";
  const u = t / SWING_SECONDS;
  const mix = (a: number, b: number, v: number) => a + (b - a) * v;
  const d = { x: from.x - at.x, y: from.y - at.y, z: from.z - at.z };
  const far = Math.hypot(d.x, d.y, d.z);
  // Close and down to the dive first, then round: between the trees at the
  // side, and never with the critter out of the picture.
  const close = evenly(u * 2);
  const dive = evenly(u * 2.6);
  const k = evenly((u - 0.3) / 0.7);
  const out = smoothstep((u - 0.6) / 0.4);
  const r = mix(mix(far, MIDWAY * near, close), NEAR[shape] * near, out);
  // Beside a critter in the right hand lanes there is no room before the trees:
  // held back there, the camera would brush past its body.
  const turn = SIDE - at.x < ROOM ? -1 : 1;
  const yaw = mix(Math.atan2(d.x, d.z), turn * FRONT.yaw, k);
  const pitch = mix(mix(Math.asin(d.y / far), DIVE, dive), FRONT.pitch, k);
  const flat = Math.cos(pitch) * r;
  const y = at.y + Math.sin(pitch) * r;
  // Trees line the track: over their tops it may be outside, below it may not.
  const side = SIDE + Math.max(0, y - feet.y - TREE_TOP);
  return {
    x: Math.min(side, Math.max(-side, at.x + Math.sin(yaw) * flat)),
    y,
    z: at.z + Math.cos(yaw) * flat,
    aimX: mix(from.aimX, at.x, close),
    aimY: mix(from.aimY, at.y + AIM[shape] * size, close),
    aimZ: mix(from.aimZ, at.z, close),
  };
}
