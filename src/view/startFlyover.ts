/**
 * Race start (docs/design/04_race_slice.md, "Camera"): a fly-over from high
 * above the far end, looking back along the whole track, swooping round and
 * down to the start shot behind and above the start line, which then holds
 * for the countdown.
 */
import { PerspectiveCamera } from "three";
import { smoothstep } from "./cameraBlend";
import type { CameraDirector } from "./cameraDirector";
import { CRITTER_MID } from "./critterModels";
import { type CameraPose, RACE_VFOV } from "./raceCamera";
import { LANE_COUNT, LANE_WIDTH } from "./trackPath";

/** Seconds of fly-over before the countdown numbers. */
export const FLY_SECONDS = 1.5;
/** Seconds each of "3", "2", "1" and "Go!" shows. */
export const COUNT_STEP = 0.5;
/** Seconds from the tap to "Go!" (the race clock starts there). */
export const COUNT_SECONDS = FLY_SECONDS + 3 * COUNT_STEP;

/** Start shot look-down angle (radians). */
const START_PITCH = (28 * Math.PI) / 180;
/** Metres of track kept in view past the outer lanes on the start shot. */
const START_MARGIN = 0.8;

/** The fixed start shot: all six lanes across the width, from behind. */
export function startShot(aspect: number): CameraPose {
  const half = (LANE_COUNT * LANE_WIDTH) / 2 + START_MARGIN;
  const fit = half / (Math.tan((RACE_VFOV * Math.PI) / 360) * aspect);
  const d = Math.max(9, fit);
  return {
    x: 0,
    y: CRITTER_MID + d * Math.sin(START_PITCH),
    z: -1.5 + d * Math.cos(START_PITCH),
    aimX: 0,
    aimY: CRITTER_MID,
    aimZ: -1.5,
  };
}

/**
 * Fly-over pose at u (0..1) for a track ending at zEnd (negative). At 0 the
 * camera is high above and past the far end looking back at the start; it
 * swings round one side and down, ending exactly on the start shot at 1.
 */
export function flyoverPose(
  u: number,
  zEnd: number,
  end: CameraPose,
): CameraPose {
  const k = smoothstep(u);
  const len = Math.abs(zEnd);
  // Orbit centre slides from the middle of the track to the start aim.
  const cz = zEnd / 2 + (end.aimZ - zEnd / 2) * k;
  const cy = end.aimY;
  const r0 = len / 2 + len * 0.35;
  const r1 = Math.hypot(end.x - end.aimX, end.z - end.aimZ);
  const r = r0 + (r1 - r0) * k;
  const h0 = len * 0.55;
  const h1 = end.y - end.aimY;
  // Height stays up while the camera swings round, then swoops down late.
  const h = h0 + (h1 - h0) * k * k;
  const theta = Math.PI * (1 - k);
  return {
    x: end.aimX + r * Math.sin(theta),
    y: cy + h,
    z: cz + r * Math.cos(theta),
    aimX: end.aimX,
    aimY: cy,
    aimZ: cz,
  };
}

export interface StartFlyover extends CameraDirector {
  readonly camera: PerspectiveCamera;
  /** Place the camera at `t` seconds since the tap (holds the start shot). */
  at(t: number): void;
}

export function createStartFlyover(zEnd: number): StartFlyover {
  const camera = new PerspectiveCamera(RACE_VFOV, 1, 0.1, 600);
  return {
    camera,
    update() {},
    at(t) {
      const p = flyoverPose(t / FLY_SECONDS, zEnd, startShot(camera.aspect));
      camera.position.set(p.x, p.y, p.z);
      camera.lookAt(p.aimX, p.aimY, p.aimZ);
    },
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
  };
}
