/** Chase camera: behind and above your critter, all six lanes in the width. */
import { PerspectiveCamera } from "three";
import type { CameraDirector, Focus } from "./cameraDirector";
import { LANE_COUNT, LANE_WIDTH, laneX, type PathVertex } from "./trackPath";

export const CHASE_VFOV = 50;
/** Extra metres of track kept in view past the outer lanes. */
export const CHASE_MARGIN = 0.6;
/** Fraction of your lane's x the camera leans toward. */
export const CHASE_LEAN = 0.25;

const HALF_SPAN =
  (LANE_COUNT * LANE_WIDTH) / 2 +
  CHASE_MARGIN +
  CHASE_LEAN * Math.abs(laneX(0));

/** Half the width visible on a plane facing the camera at this distance. */
export function visibleHalfWidth(
  distance: number,
  vfovDeg: number,
  aspect: number,
): number {
  return distance * Math.tan((vfovDeg * Math.PI) / 360) * aspect;
}

/** Metres behind your critter where the six lanes are fitted to the width. */
export const CHASE_FIT_BEHIND = 3;
/** Rivals closer than this to the camera are hidden. */
export const NEAR_HIDE = 2.5;

/**
 * Distance to the critter and elevation angle (radians) for a screen shape.
 * The six lanes fit the width at a plane CHASE_FIT_BEHIND metres behind your
 * critter, so an outer-lane racer just behind you stays in frame.
 */
export function chaseFit(aspect: number): {
  distance: number;
  elevation: number;
} {
  const distance =
    CHASE_FIT_BEHIND +
    Math.max(
      3.5,
      HALF_SPAN / (Math.tan((CHASE_VFOV * Math.PI) / 360) * aspect),
    );
  // Landscape (about 1.78) stays low; tall phones (about 0.46) rise higher.
  const k = Math.min(1, Math.max(0, (1.4 - aspect) / (1.4 - 0.46)));
  const elevation = 0.3 + k * 0.25;
  return { distance, elevation };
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

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  aimX: number;
  aimY: number;
  aimZ: number;
}

export interface ChaseDirector extends CameraDirector {
  readonly camera: PerspectiveCamera;
  /** The undamped chase pose for the current focus (start pan ends here). */
  pose(): CameraPose;
  /** Current distance to the critter, for scaling markers. */
  readonly distance: number;
}

/** Metres above the head the chase camera may normally rise. */
export const CHASE_HEIGHT_CAP = 6;
/** Closest the camera may be pulled in to your critter's head. */
export const MIN_PULL_DISTANCE = 3;
/** Clearance kept above the ground along the line of sight. */
export const SIGHT_MARGIN = 0.7;
/** Time constant (seconds) of the pull-in easing. */
export const PULL_TAU = 0.3;

interface Vec {
  x: number;
  y: number;
  z: number;
}

/**
 * Pull-in for the camera at `cam` looking at `head`: a scale (0..1) on the
 * offset from the head so the line of sight clears the ground profile (1 means
 * none), never closer than minDist metres. If even the closest point is hidden
 * (the critter is just behind a wall crest), `lift` is the extra height, up to
 * CHASE_HEIGHT_CAP, that lets the camera see over it.
 */
export function pullIn(
  cam: Vec,
  head: Vec,
  baselineAt: (z: number) => number,
  margin = SIGHT_MARGIN,
  minDist = MIN_PULL_DISTANCE,
): { scale: number; lift: number } {
  const dx = cam.x - head.x;
  const dy = cam.y - head.y;
  const dz = cam.z - head.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= minDist) return { scale: 1, lift: 0 };
  const sMin = minDist / dist;
  const clear = (s: number, lift: number) => {
    const cy = head.y + dy * s + lift;
    const cz = head.z + dz * s;
    for (let k = 0; k < 20; k++) {
      const fr = k / 20;
      const y = cy + (head.y - cy) * fr;
      const z = cz + (head.z - cz) * fr;
      if (y < baselineAt(z) + margin) return false;
    }
    return true;
  };
  for (let s = 1; s > sMin; s -= 0.04)
    if (clear(s, 0)) return { scale: s, lift: 0 };
  for (let lift = 0; lift <= CHASE_HEIGHT_CAP; lift += 0.5)
    if (clear(sMin, lift)) return { scale: sMin, lift };
  return { scale: sMin, lift: CHASE_HEIGHT_CAP };
}

/** The scale part of pullIn. */
export function pullInScale(
  cam: Vec,
  head: Vec,
  baselineAt: (z: number) => number,
  margin = SIGHT_MARGIN,
  minDist = MIN_PULL_DISTANCE,
): number {
  return pullIn(cam, head, baselineAt, margin, minDist).scale;
}

export function createChaseDirector(
  getFocus: () => Focus,
  baselineAt: (z: number) => number,
): ChaseDirector & { reset(): void } {
  const camera = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  let ty = 0;
  let ts = 1;
  let tl = 0;
  let first = true;

  // The ideal pose with a modest height cap, then pulled in toward the head
  // along the line of sight until the ground no longer hides it.
  const compute = (f: Focus, y: number, aspect: number) => {
    const { distance, elevation } = chaseFit(aspect);
    const lean = f.x * CHASE_LEAN;
    const cz = f.z + distance * Math.cos(elevation);
    const head = { x: f.x, y: y + 0.8, z: f.z };
    const cy = Math.max(
      Math.min(y + distance * Math.sin(elevation), head.y + CHASE_HEIGHT_CAP),
      baselineAt(cz) + 1,
    );
    const cam = { x: lean, y: cy, z: cz };
    const target = pullIn(cam, head, baselineAt);
    const at = (s: number, lift: number): CameraPose => ({
      x: head.x + (cam.x - head.x) * s,
      y: head.y + (cam.y - head.y) * s + lift,
      z: head.z + (cam.z - head.z) * s,
      aimX: lean,
      aimY: y + 0.3,
      aimZ: f.z,
    });
    return { distance, target, at };
  };

  const director: ChaseDirector & { distance: number; reset(): void } = {
    camera,
    distance: 12,
    reset() {
      first = true;
    },
    pose() {
      const f = getFocus();
      const c = compute(f, f.y, camera.aspect);
      return c.at(c.target.scale, c.target.lift);
    },
    update(_time, dt) {
      const f = getFocus();
      // Damp the height and the pull-in; z follows the critter exactly.
      ty = first ? f.y : ty + (f.y - ty) * (1 - Math.exp(-dt * 3.5));
      const c = compute(f, ty, camera.aspect);
      const k = 1 - Math.exp(-dt / PULL_TAU);
      ts = first ? c.target.scale : ts + (c.target.scale - ts) * k;
      tl = first ? c.target.lift : tl + (c.target.lift - tl) * k;
      first = false;
      director.distance = c.distance * ts;
      const pose = c.at(ts, tl);
      camera.position.set(pose.x, pose.y, pose.z);
      camera.lookAt(pose.aimX, pose.aimY, pose.aimZ);
    },
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
  };
  return director;
}
