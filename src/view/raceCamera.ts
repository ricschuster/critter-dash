/**
 * Race camera (docs/design/04_race_slice.md, "Camera"): one camera following
 * your critter all race, high, steep and close, turned off the track's line so the
 * track runs diagonally up the screen. It zooms by section and plans its
 * height from the known path profile ahead. The track runs along -z with lanes
 * along x; the diagonal look comes only from the camera's yaw.
 */
import { PerspectiveCamera } from "three";
import type { CameraDirector, Focus } from "./cameraDirector";
import { CRITTER_MID } from "./critterModels";
import type { PathVertex, Phase, TrackPath } from "./trackPath";

const DEG = Math.PI / 180;

export const RACE_VFOV = 60;
/** Rivals closer than this to the camera are hidden. */
export const NEAR_HIDE = 3.5;
/** Least gap between the camera (or its line of sight) and the ground. */
export const GROUND_CLEARANCE = 1;
/** Turn off the track's line (radians). */
export const BASE_YAW = 35 * DEG;
/** Gentle turn drift from section to section (radians, either way). */
export const YAW_DRIFT = 6 * DEG;
/** Usual look-down angle (radians). */
export const BASE_PITCH = 55 * DEG;
/** Steepest the camera may tip to see over a crest (radians). */
export const MAX_PITCH = 80 * DEG;
export interface PhaseShot {
  /** Metres from the head to the camera. */
  distance: number;
  /** Look-down angle (radians). */
  pitch: number;
  /** Turn off the track line (radians). */
  yaw: number;
}
/**
 * The shot by path phase. Water sits lower and turns less, so the far
 * shore shows at the top of the frame across a long pool.
 */
export const PHASE_SHOTS: Record<Phase, PhaseShot> = {
  run: { distance: 16, pitch: BASE_PITCH, yaw: BASE_YAW },
  swim: { distance: 15, pitch: 38 * DEG, yaw: 22 * DEG },
  climbUp: { distance: 14.5, pitch: BASE_PITCH, yaw: BASE_YAW },
  lip: { distance: 14.5, pitch: BASE_PITCH, yaw: BASE_YAW },
  glide: { distance: 16, pitch: 52 * DEG, yaw: BASE_YAW },
};
/** Usual distance to your critter (metres). */
export const RUN_DISTANCE = PHASE_SHOTS.run.distance;
/** Extra distance on wall tops, so the next section shows. */
export const TOP_EXTRA = 1.5;
/** Metres of path ahead the height and zoom plan looks at. */
export const LOOK_AHEAD = 6;
/** Share of the distance the aim sits toward the camera (critter above middle). */
export const AIM_SHIFT = 0.1;

/**
 * How far the camera and its aim slide from your critter's lane toward the
 * middle of the track, so that all six lanes fit a narrow screen.
 */
export const MIDDLE_SHARE = 1;
/** A screen narrower than this (width over height) also pulls back a little. */
export const NARROW_ASPECT = 0.75;
export const NARROW_PULL = 1.1;
/** Metres the blend from the start shot draws back halfway (see blendCameras). */
export const BLEND_PULL = 2.5;

/** Easing time constants (seconds). */
const ZOOM_TAU = 0.7;
const YAW_TAU = 1.2;
const PITCH_RISE_TAU = 0.15;
const PITCH_FALL_TAU = 0.8;
const HEIGHT_TAU = 0.25;

export interface Vec {
  x: number;
  y: number;
  z: number;
}

export interface CameraPose extends Vec {
  aimX: number;
  aimY: number;
  aimZ: number;
}

/** Highest point of the path profile at track z (a wall counts as its crest). */
export function surfaceHeightAt(
  points: readonly PathVertex[],
  z: number,
): number {
  let top = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as PathVertex;
    const b = points[i] as PathVertex;
    if ((a.z - z) * (b.z - z) > 0) continue;
    const dz = b.z - a.z;
    const y =
      dz === 0 ? Math.max(a.y, b.y) : a.y + ((z - a.z) / dz) * (b.y - a.y);
    top = Math.max(top, y);
  }
  return top;
}

/**
 * A fast, conservative surface lookup: the profile sampled every `step`
 * metres of z, each query taking the higher of the two samples around it.
 */
export function surfaceTable(
  points: readonly PathVertex[],
  step = 0.25,
): (z: number) => number {
  const zs = points.map((p) => p.z);
  const zMax = Math.max(...zs) + 20;
  const zMin = Math.min(...zs) - 20;
  const n = Math.ceil((zMax - zMin) / step) + 1;
  const h = new Float32Array(n);
  for (let i = 0; i < n; i++) h[i] = surfaceHeightAt(points, zMax - i * step);
  return (z) => {
    const f = (zMax - z) / step;
    const i = Math.min(n - 1, Math.max(0, Math.floor(f)));
    const j = Math.min(n - 1, i + 1);
    return Math.max(h[i] ?? 0, h[j] ?? 0);
  };
}

export interface Shot {
  /** Metres from the head to the camera. */
  distance: number;
  /** Turn off the track line (radians); the sign picks the side. */
  yaw: number;
  /** Look-down angle (radians). */
  pitch: number;
}

/** Offset from the head to the camera for a shot. */
export function shotOffset(s: Shot): Vec {
  const flat = Math.cos(s.pitch) * s.distance;
  return {
    x: Math.sin(s.yaw) * flat,
    y: Math.sin(s.pitch) * s.distance,
    z: Math.cos(s.yaw) * flat,
  };
}

/** True when the camera and its line of sight to the head clear the ground. */
export function sightClear(
  cam: Vec,
  head: Vec,
  surfaceAt: (z: number) => number,
  margin = GROUND_CLEARANCE,
): boolean {
  if (cam.y < surfaceAt(cam.z) + margin) return false;
  // The last stretch near the head may touch the ground the critter stands on.
  for (let k = 0; k < 24; k++) {
    const fr = k / 24;
    const y = cam.y + (head.y - cam.y) * fr;
    const z = cam.z + (head.z - cam.z) * fr;
    if (y < surfaceAt(z) + margin * (1 - fr)) return false;
  }
  return true;
}

/** Least pitch from `s.pitch` up to MAX_PITCH that sees the head clearly. */
export function clearPitch(
  head: Vec,
  s: Shot,
  surfaceAt: (z: number) => number,
): number {
  for (let p = s.pitch; p < MAX_PITCH; p += 2 * DEG) {
    const o = shotOffset({ ...s, pitch: p });
    const cam = { x: head.x + o.x, y: head.y + o.y, z: head.z + o.z };
    if (sightClear(cam, head, surfaceAt)) return p;
  }
  return MAX_PITCH;
}

/** Camera on the right (+x), the other lanes show beyond your critter. */
export const CAMERA_SIDE = 1;

/** Shot wanted at path distance `dist` (before easing and crest clearing). */
export function planShot(path: TrackPath, dist: number, side: 1 | -1): Shot {
  const here = path.pointAt(dist);
  // Water a little ahead takes over early; otherwise the phase here.
  const ahead = path.pointAt(Math.min(path.length, dist + 2)).phase;
  const phase = ahead === "swim" ? ahead : here.phase;
  const base = PHASE_SHOTS[phase];
  const top = phase === "run" && here.y > 1 ? TOP_EXTRA : 0;
  const drift = Math.sin(here.sectionIndex * 2.4) * YAW_DRIFT;
  return {
    distance: base.distance + top,
    pitch: base.pitch,
    yaw: side * (base.yaw + drift),
  };
}

/**
 * Pitch wanted at `dist`: the steepest of the clear pitches for the critter
 * here and over the next LOOK_AHEAD metres, so the camera rises before a
 * crest would hide it rather than after.
 */
export function planPitch(
  path: TrackPath,
  dist: number,
  x: number,
  shot: Shot,
  surfaceAt: (z: number) => number,
): number {
  let pitch = shot.pitch;
  for (let k = 0; k <= LOOK_AHEAD; k += 1) {
    const p = path.pointAt(Math.min(path.length, dist + k));
    const head = { x, y: p.y + CRITTER_MID, z: p.z };
    pitch = Math.max(pitch, clearPitch(head, shot, surfaceAt));
  }
  return pitch;
}

/** Camera pose for a head point and shot (aim shifted so the head sits high). */
export function poseFor(head: Vec, s: Shot): CameraPose {
  const o = shotOffset(s);
  return {
    x: head.x + o.x,
    y: head.y + o.y,
    z: head.z + o.z,
    aimX: head.x + o.x * AIM_SHIFT,
    aimY: head.y,
    aimZ: head.z + o.z * AIM_SHIFT,
  };
}

export interface RaceCamera extends CameraDirector {
  readonly camera: PerspectiveCamera;
  /** Current distance to the critter, for scaling the marker. */
  readonly distance: number;
  /** The next update snaps to the plan (new race, or a frozen `at=` shot). */
  reset(): void;
}

export function createRaceCamera(
  path: TrackPath,
  getFocus: () => Focus,
): RaceCamera {
  const camera = new PerspectiveCamera(RACE_VFOV, 1, 0.1, 500);
  const surfaceAt = surfaceTable(path.points);
  let first = true;
  let dist = RUN_DISTANCE;
  let yaw = BASE_YAW;
  let pitch = BASE_PITCH;
  let y = 0;

  const ease = (from: number, to: number, dt: number, tau: number) =>
    from + (to - from) * (1 - Math.exp(-dt / tau));

  const director: RaceCamera & { distance: number } = {
    camera,
    distance: RUN_DISTANCE,
    reset() {
      first = true;
    },
    update(_time, dt) {
      const f = getFocus();
      const plan = planShot(path, f.dist, CAMERA_SIDE);
      if (camera.aspect < NARROW_ASPECT) plan.distance *= NARROW_PULL;
      const wantPitch = planPitch(path, f.dist, f.x, plan, surfaceAt);
      if (first) {
        dist = plan.distance;
        yaw = plan.yaw;
        pitch = wantPitch;
        y = f.y;
      } else {
        dist = ease(dist, plan.distance, dt, ZOOM_TAU);
        yaw = ease(yaw, plan.yaw, dt, YAW_TAU);
        pitch = ease(
          pitch,
          wantPitch,
          dt,
          wantPitch > pitch ? PITCH_RISE_TAU : PITCH_FALL_TAU,
        );
        y = ease(y, f.y, dt, HEIGHT_TAU);
      }
      first = false;
      director.distance = dist;
      const pose = poseFor(
        // The track's middle is at x = 0.
        { x: f.x * (1 - MIDDLE_SHARE), y: y + CRITTER_MID, z: f.z },
        { distance: dist, yaw, pitch },
      );
      // Never within GROUND_CLEARANCE of the ground under the camera.
      const floor = surfaceAt(pose.z) + GROUND_CLEARANCE;
      camera.position.set(pose.x, Math.max(pose.y, floor), pose.z);
      camera.lookAt(pose.aimX, pose.aimY, pose.aimZ);
    },
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
  };
  return director;
}
