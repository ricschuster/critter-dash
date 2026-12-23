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
 * shore shows at the top of the frame across a long pool. A wall is seen from
 * nearly straight behind: so it stands up, and the lanes stay side by side.
 */
export const PHASE_SHOTS: Record<Phase, PhaseShot> = {
  run: { distance: 16, pitch: BASE_PITCH, yaw: BASE_YAW },
  swim: { distance: 15, pitch: 38 * DEG, yaw: 22 * DEG },
  climbUp: { distance: 15.5, pitch: 14 * DEG, yaw: 17 * DEG },
  lip: { distance: 14.5, pitch: 40 * DEG, yaw: 28 * DEG },
  glide: { distance: 16, pitch: 52 * DEG, yaw: BASE_YAW },
};
/** Usual distance to your critter (metres). */
export const RUN_DISTANCE = PHASE_SHOTS.run.distance;
/** Extra distance on wall tops, so the next section shows. */
export const TOP_EXTRA = 1.5;
/** Metres of path ahead the height and zoom plan looks at. */
export const LOOK_AHEAD = 6;
/** Share of the distance the aim sits toward the camera (critter above middle). */
export const AIM_SHIFT = 0.02;

/**
 * How far the camera and its aim slide from your critter's lane toward the
 * middle of the track, so that all six lanes fit a narrow screen.
 */
export const MIDDLE_SHARE = 1;
/** A screen narrower than this (width over height) also pulls back a little. */
export const NARROW_ASPECT = 0.75;
export const NARROW_PULL = 1.1;
/**
 * Once the field is off the line the camera moves in to this share of its
 * distance. At the start it stays back, where all six are side by side.
 */
export const CLOSER = 0.72;
/** Nearer still, once the race is on, when all are drawn small (events). */
export const TINY_CLOSER = 0.8;
/** Race seconds from which it moves in, and how slowly (seconds). */
export const CLOSER_FROM = 1.5;
const CLOSER_TAU = 0.9;
/** Metres the blend from the start shot draws back halfway (see blendCameras). */
export const BLEND_PULL = 2.5;

/** Easing time constants (seconds). */
const ZOOM_TAU = 0.7;
const YAW_TAU = 1.2;
/** From the look down of one section to that of the next. */
const TILT_TAU = 0.45;
/** Quick, as something hides your critter; slow on the way back. */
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
  // Water or a wall a little ahead takes over early; otherwise the phase here.
  const ahead = path.pointAt(Math.min(path.length, dist + 2)).phase;
  const early = ahead === "swim" || ahead === "climbUp";
  const phase = early ? ahead : here.phase;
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

/** The nearest rival gets into the picture from this near, and out from that far. */
export const COMPANY_IN = 12;
export const COMPANY_OUT = 14;
/** Most the camera backs off for a rival, as a share of its distance. */
export const COMPANY_PULL = 0.8;
/** Most the picture's middle moves toward the rival (metres). */
const COMPANY_SLIDE = 5;
/** While you lead: the chaser is in the picture up to this many seconds behind. */
export const CHASE_IN = 1.5;
export const CHASE_OUT = 1.7;
const CHASE_PULL = 1.1;
const CHASE_SLIDE = 10;
/** Share of the way to the chaser: beyond the middle, so that you stay large. */
const CHASE_SHARE = 0.7;
/** On a narrow screen it also looks more along the track, or loses the chaser. */
const CHASE_TURN = 0.6;
const COMPANY_TAU = 0.55;
/** On a wall the picture's middle is this much higher, so that its top shows. */
const WALL_LIFT = 1.6;
const WALL_TAU = 0.6;
/** Where in the picture both have to be, from the middle to the edge. */
const FRAME = { x: 0.8, top: 0.68, bottom: 0.6 };

/**
 * A family race: the most the camera backs off for the family, how far its
 * middle moves to those behind (metres), and how slowly it does so (seconds).
 */
const FAMILY_PULL = 1.2;
const FAMILY_SLIDE = 9;
const FAMILY_TAU = 0.8;
/** Those already in the picture may come this much nearer to its edge. */
const KEEP = 1.15;
/** In the last stretch only those count who are this near to the first (metres). */
const LAST_METRES = 30;
const FIGHTING = 9;

/** A point in the picture of a pose: -1 to 1 both ways when it is in view. */
export function inPicture(
  pose: CameraPose,
  p: Vec,
  aspect: number,
): { x: number; y: number } {
  const f = {
    x: pose.aimX - pose.x,
    y: pose.aimY - pose.y,
    z: pose.aimZ - pose.z,
  };
  const len = Math.hypot(f.x, f.y, f.z);
  const flat = Math.hypot(f.x, f.z);
  const d = { x: p.x - pose.x, y: p.y - pose.y, z: p.z - pose.z };
  const depth = Math.max(0.01, (d.x * f.x + d.y * f.y + d.z * f.z) / len);
  // Right is level: forward crossed with straight up.
  const right = (-d.x * f.z + d.z * f.x) / flat;
  const up = (d.y * flat * flat - f.y * (d.x * f.x + d.z * f.z)) / (flat * len);
  const half = Math.tan((RACE_VFOV * DEG) / 2) * depth;
  return { x: right / (half * aspect), y: up / half };
}

/** How far the camera backs off (a share) and its middle moves for a rival. */
export interface Company {
  pull: number;
  y: number;
  z: number;
  /** Share of the turn off the track's line that is taken back. */
  turn: number;
}
const ALONE: Company = { pull: 0, y: 0, z: 0, turn: 0 };

/**
 * The least change of the shot that has you and the rival both in the picture;
 * as much as there is when even that is not enough. `head` is what the camera
 * looks at, `mine` and `rival` are the two critters.
 */
export function companyFor(
  head: Vec,
  mine: Vec,
  rival: Vec,
  shot: Shot,
  aspect: number,
  surfaceAt: (z: number) => number,
  /** You lead and the rival chases: there is more room for it. */
  chased = false,
): Company {
  const most = chased ? CHASE_PULL : COMPANY_PULL;
  const turn = chased && aspect < NARROW_ASPECT ? CHASE_TURN : 0;
  const slide = chased ? CHASE_SLIDE : COMPANY_SLIDE;
  const share = chased ? CHASE_SHARE : 0.5;
  const toward = (d: number) => Math.min(slide, Math.max(-slide, d * share));
  // Never down: a wall's edge would come between the camera and you.
  const y = Math.max(0, toward(rival.y - mine.y));
  const z = toward(rival.z - mine.z);
  let best = ALONE;
  for (let k = 0; k <= 10; k++) {
    const c = {
      pull: (most * k) / 10,
      y: (y * k) / 10,
      z: (z * k) / 10,
      turn: (turn * k) / 10,
    };
    const pose = poseFor(
      { x: head.x, y: head.y + c.y, z: head.z + c.z },
      {
        ...shot,
        distance: shot.distance * (1 + c.pull),
        yaw: shot.yaw * (1 - c.turn),
      },
    );
    if (k > 0 && !sightClear(pose, mine, surfaceAt, 0.5)) continue;
    const seen = (p: Vec) => {
      const at = inPicture(pose, p, aspect);
      return (
        Math.abs(at.x) <= FRAME.x && at.y <= FRAME.top && at.y >= -FRAME.bottom
      );
    };
    if (k > 0 && !seen(mine)) continue;
    best = c;
    if (seen(rival)) break;
  }
  return best;
}

const inFrame = (at: { x: number; y: number }, room = 1): boolean =>
  Math.abs(at.x) <= FRAME.x * room &&
  at.y <= FRAME.top * room &&
  at.y >= -FRAME.bottom * room;

/**
 * The same for a family: all of them with the least change, or else as many of
 * the leading ones as fit. `family` is in race order; its first is always in.
 * `were` is how many were in the picture until now, who stay a little longer.
 */
export function familyCompany(
  head: Vec,
  family: readonly Vec[],
  shot: Shot,
  aspect: number,
  surfaceAt: (z: number) => number,
  were = 0,
): { company: Company; count: number } {
  const first = family[0] as Vec;
  // Alone it counts too: an outer lane is near the edge of a narrow picture.
  for (let count = family.length; count > 0; count--) {
    const shown = family.slice(0, count);
    const room = count <= were ? KEEP : 1;
    const back = Math.max(...shown.map((p) => p.z)) - first.z;
    for (let k = 0; k <= 8; k++)
      for (const share of [0, 0.25, 0.5]) {
        const z = Math.min(FAMILY_SLIDE, back * share);
        const pull = (FAMILY_PULL * k) / 8;
        const pose = poseFor(
          { x: head.x, y: head.y, z: head.z + z },
          { ...shot, distance: shot.distance * (1 + pull) },
        );
        if (!shown.every((p) => inFrame(inPicture(pose, p, aspect), room)))
          continue;
        if ((k > 0 || z > 0) && !sightClear(pose, first, surfaceAt, 0.5))
          continue;
        return { company: { pull, y: 0, z, turn: 0 }, count };
      }
  }
  return { company: ALONE, count: 1 };
}

/** The rival to show, and how many seconds are between you. */
export interface Rival extends Focus {
  seconds: number;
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
  /** The nearest rival, whom the camera backs off for. */
  getRival: () => Rival | null = () => null,
  /** How far it is pushed in for a big moment, as a share of its distance. */
  getPush: () => number = () => 0,
  /** A family race: all of the family in race order. The focus is on the first. */
  getFamily: (() => readonly Focus[]) | null = null,
  /** How large the largest racer is drawn. */
  fieldSize = 1,
): RaceCamera {
  const camera = new PerspectiveCamera(RACE_VFOV, 1, 0.1, 500);
  const surfaceAt = surfaceTable(path.points);
  const closest = CLOSER * (fieldSize < 1 ? TINY_CLOSER : 1);
  let first = true;
  let dist = RUN_DISTANCE;
  let yaw = BASE_YAW;
  let pitch = BASE_PITCH;
  /** Look down of the section, before anything in the way. */
  let tilt = BASE_PITCH;
  let y = 0;
  let company = ALONE;
  let near = false;
  /** How many of the family are in the picture. */
  let count = 0;
  let closer = 1;
  let lift = 0;

  const ease = (from: number, to: number, dt: number, tau: number) =>
    from + (to - from) * (1 - Math.exp(-dt / tau));

  const director: RaceCamera & { distance: number } = {
    camera,
    distance: RUN_DISTANCE,
    reset() {
      first = true;
    },
    update(time, dt) {
      const f = getFocus();
      const plan = planShot(path, f.dist, CAMERA_SIDE);
      if (camera.aspect < NARROW_ASPECT) plan.distance *= NARROW_PULL;
      const wantCloser = time < CLOSER_FROM ? 1 : closest;
      closer = first ? wantCloser : ease(closer, wantCloser, dt, CLOSER_TAU);
      tilt = first ? plan.pitch : ease(tilt, plan.pitch, dt, TILT_TAU);
      const wantPitch = planPitch(
        path,
        f.dist,
        f.x,
        { ...plan, pitch: tilt },
        surfaceAt,
      );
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
      const wantLift = path.pointAt(f.dist).phase === "climbUp" ? WALL_LIFT : 0;
      lift = first ? wantLift : ease(lift, wantLift, dt, WALL_TAU);
      // The track's middle is at x = 0.
      const head = {
        x: f.x * (1 - MIDDLE_SHARE),
        y: y + lift + CRITTER_MID,
        z: f.z,
      };
      const rival = getRival();
      const away = rival ? Math.abs(rival.dist - f.dist) : 1e9;
      const chased = rival !== null && rival.dist < f.dist;
      near =
        away <= (near ? COMPANY_OUT : COMPANY_IN) ||
        (chased && rival.seconds <= (near ? CHASE_OUT : CHASE_IN));
      const withFamily = (family: readonly Focus[]) => {
        const left = path.length - f.dist;
        const shown = family.filter(
          (p) => left > LAST_METRES || f.dist - p.dist < FIGHTING,
        );
        const next = familyCompany(
          head,
          shown.map((p) => ({ x: p.x, y: p.y + CRITTER_MID, z: p.z })),
          { distance: dist * closer, yaw, pitch },
          camera.aspect,
          surfaceAt,
          count,
        );
        count = next.count;
        return next.company;
      };
      const want = getFamily
        ? withFamily(getFamily())
        : near && rival
          ? companyFor(
              head,
              { x: f.x, y: f.y + CRITTER_MID, z: f.z },
              { x: rival.x, y: rival.y + CRITTER_MID, z: rival.z },
              { distance: dist * closer, yaw, pitch },
              camera.aspect,
              surfaceAt,
              chased,
            )
          : ALONE;
      const tau = getFamily ? FAMILY_TAU : COMPANY_TAU;
      const toward = (key: keyof Company) =>
        first ? want[key] : ease(company[key], want[key], dt, tau);
      company = {
        pull: toward("pull"),
        y: toward("y"),
        z: toward("z"),
        turn: toward("turn"),
      };
      first = false;
      const distance = dist * closer * (1 + company.pull) * (1 - getPush());
      director.distance = distance;
      const pose = poseFor(
        { x: head.x, y: head.y + company.y, z: head.z + company.z },
        { distance, yaw: yaw * (1 - company.turn), pitch },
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
