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

export function createChaseDirector(
  getFocus: () => Focus,
  baselineAt: (z: number) => number,
): ChaseDirector {
  const camera = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  let ty = 0;
  let first = true;

  const compute = (f: Focus, y: number, aspect: number) => {
    const { distance, elevation } = chaseFit(aspect);
    const lean = f.x * CHASE_LEAN;
    const cz = f.z + distance * Math.cos(elevation);
    const aim = y + 0.3;
    const head = y + 0.8;
    let cy = Math.max(y + distance * Math.sin(elevation), baselineAt(cz) + 1);
    // Keep the ground (a wall crest, say) from hiding the critter's head: the
    // line of sight must clear the baseline over the whole span, up to just
    // short of the critter.
    for (let k = 1; k <= 19; k++) {
      const fr = k / 20;
      const ground = baselineAt(cz + (f.z - cz) * fr) + 0.7;
      cy = Math.max(cy, Math.min((ground - head * fr) / (1 - fr), head + 24));
    }
    return {
      distance,
      pose: { x: lean, y: cy, z: cz, aimX: lean, aimY: aim, aimZ: f.z },
    };
  };

  const director: ChaseDirector & { distance: number } = {
    camera,
    distance: 12,
    pose() {
      const f = getFocus();
      return compute(f, f.y, camera.aspect).pose;
    },
    update(_time, dt) {
      const f = getFocus();
      // Damp the height only; z follows the critter exactly.
      ty = first ? f.y : ty + (f.y - ty) * (1 - Math.exp(-dt * 3.5));
      first = false;
      const { distance, pose } = compute(f, ty, camera.aspect);
      director.distance = distance;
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
