import { describe, expect, it } from "vitest";
import {
  CHASE_FIT_BEHIND,
  CHASE_LEAN,
  CHASE_VFOV,
  chaseFit,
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
