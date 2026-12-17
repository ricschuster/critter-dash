import { describe, expect, it } from "vitest";
import { TRACKS } from "../../src/core/tracks";
import { CRITTER_MID } from "../../src/view/critterModels";
import {
  BASE_PITCH,
  BASE_YAW,
  CAMERA_SIDE,
  GROUND_CLEARANCE,
  MAX_PITCH,
  PHASE_SHOTS,
  planPitch,
  planShot,
  poseFor,
  RACE_VFOV,
  shotOffset,
  sightClear,
  surfaceHeightAt,
  surfaceTable,
  YAW_DRIFT,
} from "../../src/view/raceCamera";
import {
  COUNT_SECONDS,
  FLY_SECONDS,
  flyoverPose,
  startShot,
} from "../../src/view/startFlyover";
import {
  at,
  buildTrackPath,
  LANE_COUNT,
  LANE_WIDTH,
} from "../../src/view/trackPath";

const DEG = Math.PI / 180;

describe("shotOffset", () => {
  it("sits behind, above and to the side at the given angles", () => {
    const o = shotOffset({ distance: 10, yaw: BASE_YAW, pitch: BASE_PITCH });
    expect(Math.hypot(o.x, o.y, o.z)).toBeCloseTo(10, 6);
    expect(Math.atan2(o.y, Math.hypot(o.x, o.z))).toBeCloseTo(BASE_PITCH, 6);
    expect(Math.atan2(o.x, o.z)).toBeCloseTo(BASE_YAW, 6);
    expect(o.z).toBeGreaterThan(0);
  });
  it("looks down 50 to 60 degrees, turned about 35 degrees", () => {
    expect(BASE_PITCH).toBeGreaterThanOrEqual(50 * DEG);
    expect(BASE_PITCH).toBeLessThanOrEqual(60 * DEG);
    expect(BASE_YAW).toBeCloseTo(35 * DEG, 6);
  });
});

describe("poseFor", () => {
  it("aims between the head and the camera, so the head sits above middle", () => {
    const head = { x: 1, y: 2, z: -30 };
    const p = poseFor(head, { distance: 10, yaw: BASE_YAW, pitch: BASE_PITCH });
    expect(p.aimY).toBe(head.y);
    expect(p.aimZ).toBeGreaterThan(head.z);
    expect(p.aimZ).toBeLessThan(p.z);
  });
});

describe("surfaceTable", () => {
  const path = buildTrackPath(TRACKS[0] as (typeof TRACKS)[number]);
  const table = surfaceTable(path.points);
  it("never reads lower than the profile", () => {
    for (let z = 5; z > at(path.points, path.points.length - 1).z; z -= 0.37)
      expect(table(z)).toBeGreaterThanOrEqual(
        surfaceHeightAt(path.points, z) - 1e-6,
      );
  });
});

describe("sightClear", () => {
  const head = { x: 0, y: 0.5, z: 0 };
  const flat = () => 0;
  it("passes over flat ground", () => {
    expect(sightClear({ x: 0, y: 8, z: 6 }, head, flat)).toBe(true);
  });
  it("fails when a crest is in the way or the camera is too low", () => {
    const crest = (z: number) => (z > 1 && z < 2.5 ? 5 : 0);
    expect(sightClear({ x: 0, y: 6, z: 6 }, head, crest)).toBe(false);
    expect(
      sightClear({ x: 0, y: GROUND_CLEARANCE - 0.1, z: 6 }, head, flat),
    ).toBe(false);
  });
});

describe.each(TRACKS)("race camera plan on $id", (track) => {
  const path = buildTrackPath(track);
  const table = surfaceTable(path.points);

  it("zooms by section: closer on water than on runs", () => {
    const runs: number[] = [];
    const swims: number[] = [];
    for (let d = 0; d < path.length; d += 1) {
      const p = path.pointAt(d);
      const s = planShot(path, d, 1);
      if (p.phase === "swim") swims.push(s.distance);
      const ahead = path.pointAt(Math.min(path.length, d + 2)).phase;
      if (p.phase === "run" && ahead === "run" && p.y < 0.5)
        runs.push(s.distance);
      expect(s.yaw).toBeGreaterThan(0);
      expect(s.yaw).toBeLessThanOrEqual(BASE_YAW + YAW_DRIFT + 1e-9);
    }
    if (swims.length)
      expect(Math.max(...swims)).toBe(PHASE_SHOTS.swim.distance);
    if (runs.length)
      expect(Math.min(...runs)).toBeGreaterThan(PHASE_SHOTS.swim.distance);
  });

  it("keeps the camera and its sight line clear of the ground all race", () => {
    for (const x of [-4, 4]) {
      for (let d = 0; d < path.length; d += 0.5) {
        const shot = planShot(path, d, CAMERA_SIDE);
        const pitch = planPitch(path, d, x, shot, table);
        expect(pitch).toBeGreaterThanOrEqual(shot.pitch);
        const p = path.pointAt(d);
        const head = { x, y: p.y + CRITTER_MID, z: p.z };
        const pose = poseFor(head, { ...shot, pitch });
        if (pitch < MAX_PITCH) expect(sightClear(pose, head, table)).toBe(true);
        expect(pose.y).toBeGreaterThanOrEqual(table(pose.z) + GROUND_CLEARANCE);
      }
    }
  });
});

describe("start", () => {
  it("counts 3, 2, 1 after the fly-over, about 3 s from the tap to Go", () => {
    expect(FLY_SECONDS).toBeCloseTo(1.5);
    expect(COUNT_SECONDS).toBeCloseTo(3);
  });

  for (const aspect of [9 / 19.5, 3 / 4, 16 / 9]) {
    it(`start shot fits all six lanes at aspect ${aspect.toFixed(2)}`, () => {
      const s = startShot(aspect);
      const d = Math.hypot(s.x - s.aimX, s.y - s.aimY, s.z - s.aimZ);
      const half = d * Math.tan((RACE_VFOV / 2) * DEG) * aspect;
      expect(half).toBeGreaterThanOrEqual((LANE_COUNT * LANE_WIDTH) / 2);
    });
  }

  it("fly-over starts high past the far end and ends on the start shot", () => {
    const end = startShot(9 / 19.5);
    const zEnd = -180;
    const a = flyoverPose(0, zEnd, end);
    expect(a.z).toBeLessThan(zEnd);
    expect(a.y).toBeGreaterThan(50);
    expect(a.aimZ).toBeGreaterThan(a.z);
    const b = flyoverPose(1, zEnd, end);
    for (const k of ["x", "y", "z", "aimX", "aimY", "aimZ"] as const)
      expect(b[k]).toBeCloseTo(end[k], 6);
  });
});
