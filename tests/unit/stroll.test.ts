import { describe, expect, it } from "vitest";
import { OBSTACLES, STOPS } from "../../src/view/habitat/layout";
import {
  APART,
  clearWay,
  createStroller,
  distanceToWay,
  type Stroller,
} from "../../src/view/habitat/stroll";
import { sceneryRandom } from "../../src/view/paint";

describe("strolling critters", () => {
  it("have stops clear of everything, each with a way to another", () => {
    for (const s of STOPS) {
      expect(clearWay(s, s)).toBe(true);
      expect(STOPS.some((o) => o !== s && clearWay(s, o))).toBe(true);
    }
  });

  it("measures the distance to a way", () => {
    const [a, b] = [
      { x: 0, z: 0 },
      { x: 4, z: 0 },
    ];
    expect(distanceToWay({ x: 2, z: 3 }, a, b)).toBe(3);
    expect(distanceToWay({ x: 7, z: 4 }, a, b)).toBe(5);
    expect(distanceToWay({ x: 0, z: 2 }, a, a)).toBe(2);
  });

  it.each([1, 2, 3])("walk without bumping into things (seed %i)", (seed) => {
    const random = sceneryRandom(seed);
    const all: Stroller[] = [];
    for (let i = 0; i < 3; i++) all.push(createStroller(all, random));
    const walked = [0, 0, 0];
    let room = 9;
    let apart = 9;
    for (let frame = 0; frame < 30 * 600; frame++) {
      all.forEach((s, i) => {
        const { x, z } = s;
        s.update(1 / 30, all);
        walked[i] = (walked[i] ?? 0) + Math.hypot(s.x - x, s.z - z);
      });
      for (const s of all) {
        const off = (o: { x: number; z: number }) =>
          Math.hypot(s.x - o.x, s.z - o.z);
        for (const o of OBSTACLES) room = Math.min(room, off(o) - o.r);
        for (const o of all) if (o !== s) apart = Math.min(apart, off(o));
      }
    }
    expect(room).toBeGreaterThan(-0.03);
    expect(apart).toBeGreaterThan(APART - 0.05);
    for (const w of walked) expect(w).toBeGreaterThan(5);
  });
});
