import { describe, expect, it } from "vitest";
import {
  CHASE_FIT_BEHIND,
  CHASE_LEAN,
  CHASE_VFOV,
  chaseFit,
  MIN_PULL_DISTANCE,
  pullIn,
  pullInScale,
  SIGHT_MARGIN,
  visibleHalfWidth,
} from "../../src/view/chaseCamera";
import { LANE_COUNT, LANE_WIDTH, laneX } from "../../src/view/trackPath";

describe("chaseFit", () => {
  for (const [name, aspect] of [
    ["portrait phone", 9 / 19.5],
    ["tablet portrait-ish", 3 / 4],
    ["landscape", 16 / 9],
  ] as const) {
    it(`fits all six lanes for ${name}`, () => {
      const { distance } = chaseFit(aspect);
      const half = visibleHalfWidth(distance, CHASE_VFOV, aspect);
      for (let me = 0; me < LANE_COUNT; me++) {
        const lean = laneX(me) * CHASE_LEAN;
        for (let l = 0; l < LANE_COUNT; l++) {
          const edge = Math.abs(laneX(l) - lean) + LANE_WIDTH / 2;
          expect(edge).toBeLessThanOrEqual(half);
        }
      }
    });
  }
  it("fits the outer lanes at the plane behind your critter", () => {
    for (const aspect of [9 / 19.5, 16 / 9]) {
      const { distance } = chaseFit(aspect);
      const half = visibleHalfWidth(
        distance - CHASE_FIT_BEHIND,
        CHASE_VFOV,
        aspect,
      );
      for (let me = 0; me < LANE_COUNT; me++) {
        const lean = laneX(me) * CHASE_LEAN;
        for (let l = 0; l < LANE_COUNT; l++) {
          const edge = Math.abs(laneX(l) - lean) + LANE_WIDTH / 2;
          expect(edge).toBeLessThanOrEqual(half);
        }
      }
    }
  });
  it("pulls back and up in portrait", () => {
    const p = chaseFit(9 / 19.5);
    const l = chaseFit(16 / 9);
    expect(p.distance).toBeGreaterThan(l.distance);
    expect(p.elevation).toBeGreaterThan(l.elevation);
  });
});

describe("pullInScale", () => {
  const head = { x: 0, y: 1, z: 0 };
  const cam = { x: 0, y: 4, z: 14 };
  it("leaves a clear view alone", () => {
    expect(pullInScale(cam, head, () => 0)).toBe(1);
  });
  it("pulls in until a wall crest no longer blocks the view", () => {
    const wall = (z: number) => (z > 4 && z < 6 ? 6 : 0);
    const s = pullInScale(cam, head, wall);
    expect(s).toBeLessThan(1);
    const cz = head.z + (cam.z - head.z) * s;
    const cy = head.y + (cam.y - head.y) * s;
    for (let k = 0; k < 20; k++) {
      const fr = k / 20;
      const z = cz + (head.z - cz) * fr;
      const y = cy + (head.y - cy) * fr;
      expect(y).toBeGreaterThanOrEqual(wall(z) + SIGHT_MARGIN);
    }
  });
  it("never goes closer than the minimum distance", () => {
    const s = pullInScale(cam, head, () => 100);
    const d = Math.hypot(cam.x, cam.y - head.y, cam.z) * s;
    expect(d).toBeCloseTo(MIN_PULL_DISTANCE, 5);
  });
});

describe("pullIn lift", () => {
  it("lifts only when the closest point is still hidden", () => {
    const head = { x: 0, y: 3, z: 0 };
    const cam = { x: 0, y: 4, z: 14 };
    // A crest one metre behind the head hides it from any near flat view.
    const crest = (z: number) => (z > 0.5 && z < 1.5 ? 5 : 0);
    expect(pullIn(cam, head, crest).lift).toBeGreaterThan(0);
    expect(pullIn(cam, head, () => 0).lift).toBe(0);
  });
});
