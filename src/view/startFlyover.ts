/**
 * Race start (docs/design/04_race_slice.md, "Camera"): a fly-over from high
 * beside the start, with the whole track in the picture, swooping round and
 * down to the start shot behind and above the start line, which then holds
 * for the countdown.
 */
import { PerspectiveCamera } from "three";
import { smoothstep } from "./cameraBlend";
import type { CameraDirector } from "./cameraDirector";
import { CRITTER_MID } from "./critterModels";
import {
  type CameraPose,
  inPicture,
  RACE_VFOV,
  shotOffset,
} from "./raceCamera";
import { LANE_COUNT, LANE_WIDTH, type PathVertex } from "./trackPath";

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
 * Where the fly-over begins: beside and behind the start, and high. Less to
 * the side on an upright screen, which has no room across.
 */
const FAR_YAW = { upright: (20 * Math.PI) / 180, wide: (38 * Math.PI) / 180 };
const FAR_PITCH = (30 * Math.PI) / 180;
/** Never further from the track's middle than this: beyond is only haze. */
const FAR_MOST = 200;
/** Share of the picture, each way, that the track fills at the beginning. */
const FILL = 0.92;

/**
 * Where the fly-over of a track begins, on a screen of this shape: with all of
 * the track in the picture, or as much as fits from FAR_MOST.
 */
export function firstShot(
  points: readonly PathVertex[],
  aspect: number,
): CameraPose {
  const mid = (values: number[]) =>
    (Math.min(...values) + Math.max(...values)) / 2;
  const aim = {
    y: mid(points.map((p) => p.y)),
    z: mid(points.map((p) => p.z)),
  };
  const side = (LANE_COUNT * LANE_WIDTH) / 2;
  const corners = points.flatMap((p) =>
    [-side, side].map((x) => ({ x, y: p.y, z: p.z })),
  );
  const yaw = aspect < 1 ? FAR_YAW.upright : FAR_YAW.wide;
  const from = (distance: number): CameraPose => {
    const o = shotOffset({ yaw, pitch: FAR_PITCH, distance });
    return {
      x: o.x,
      y: aim.y + o.y,
      z: aim.z + o.z,
      aimX: 0,
      aimY: aim.y,
      aimZ: aim.z,
    };
  };
  for (let distance = 40; distance < FAR_MOST; distance += 4) {
    const pose = from(distance);
    const all = corners.every((c) => {
      const at = inPicture(pose, c, aspect);
      return Math.max(Math.abs(at.x), Math.abs(at.y)) <= FILL;
    });
    if (all) return pose;
  }
  return from(FAR_MOST);
}

/**
 * Fly-over pose at u (0..1). At 0 the whole track is in the picture, from high
 * beside the start: its walls face that way, so none fills the picture. Then
 * it swoops in and round behind the start, ending exactly on the start shot.
 */
export function flyoverPose(
  u: number,
  from: CameraPose,
  end: CameraPose,
): CameraPose {
  const k = smoothstep(u);
  const mix = (a: number, b: number) => a + (b - a) * k;
  const aim = {
    x: mix(from.aimX, end.aimX),
    y: mix(from.aimY, end.aimY),
    z: mix(from.aimZ, end.aimZ),
  };
  const turned = (p: CameraPose) => {
    const d = { x: p.x - p.aimX, y: p.y - p.aimY, z: p.z - p.aimZ };
    const flat = Math.hypot(d.x, d.z);
    return {
      far: Math.hypot(flat, d.y),
      yaw: Math.atan2(d.x, d.z),
      pitch: Math.atan2(d.y, flat),
    };
  };
  const a = turned(from);
  const b = turned(end);
  const o = shotOffset({
    distance: mix(a.far, b.far),
    yaw: mix(a.yaw, b.yaw),
    pitch: mix(a.pitch, b.pitch),
  });
  return {
    x: aim.x + o.x,
    y: aim.y + o.y,
    z: aim.z + o.z,
    aimX: aim.x,
    aimY: aim.y,
    aimZ: aim.z,
  };
}

export interface StartFlyover extends CameraDirector {
  readonly camera: PerspectiveCamera;
  /** Place the camera at `t` seconds since the tap (holds the start shot). */
  at(t: number): void;
}

export function createStartFlyover(
  points: readonly PathVertex[],
): StartFlyover {
  const camera = new PerspectiveCamera(RACE_VFOV, 1, 0.1, 600);
  let from = firstShot(points, 1);
  return {
    camera,
    update() {},
    at(t) {
      const p = flyoverPose(t / FLY_SECONDS, from, startShot(camera.aspect));
      camera.position.set(p.x, p.y, p.z);
      camera.lookAt(p.aimX, p.aimY, p.aimZ);
    },
    resize(w, h) {
      camera.aspect = w / h;
      from = firstShot(points, camera.aspect);
      camera.updateProjectionMatrix();
    },
  };
}
