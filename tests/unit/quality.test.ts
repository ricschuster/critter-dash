import { describe, expect, it } from "vitest";
import { KICK_FOV, KICK_SECONDS, kickAt } from "../../src/view/cameraKick";
import {
  createQualityMeter,
  type QualityMeter,
  qualitySteps,
} from "../../src/view/quality";

/** Feeds `seconds` of frames of one length; returns how many steps down. */
function run(m: QualityMeter, ms: number, seconds: number): number {
  let downs = 0;
  for (let t = 0; t < seconds * 1000; t += ms) if (m.sample(ms)) downs++;
  return downs;
}

describe("quality steps", () => {
  it("lowers the pixel ratio to 1 first, then the shadow map", () => {
    expect(qualitySteps(2.6, 1536)).toEqual([
      { pixelRatio: 2, shadowMap: 1536 },
      { pixelRatio: 1.5, shadowMap: 1536 },
      { pixelRatio: 1.25, shadowMap: 1536 },
      { pixelRatio: 1, shadowMap: 1536 },
      { pixelRatio: 1, shadowMap: 1024 },
      { pixelRatio: 1, shadowMap: 512 },
    ]);
  });
  it("never raises a low device ratio", () => {
    expect(qualitySteps(1, 1024)).toEqual([
      { pixelRatio: 1, shadowMap: 1024 },
      { pixelRatio: 1, shadowMap: 512 },
    ]);
  });
});

describe("quality meter", () => {
  it("stays put at 60 and 50 frames a second", () => {
    const m = createQualityMeter(6);
    expect(run(m, 16.7, 30)).toBe(0);
    expect(run(m, 20, 30)).toBe(0);
    expect(m.level).toBe(0);
  });
  it("steps down only after about two slow seconds", () => {
    const m = createQualityMeter(6);
    expect(run(m, 30, 1.9)).toBe(0);
    expect(run(m, 30, 1)).toBe(1);
    expect(m.level).toBe(1);
  });
  it("ignores a short hitch and long pauses", () => {
    const m = createQualityMeter(6);
    run(m, 16.7, 3);
    expect(run(m, 60, 0.3)).toBe(0);
    expect(run(m, 16.7, 5)).toBe(0);
    for (let i = 0; i < 20; i++) expect(m.sample(5000)).toBe(false);
    expect(m.level).toBe(0);
  });
  it("steps down on a very slow device too", () => {
    const m = createQualityMeter(6);
    expect(run(m, 400, 4)).toBe(1);
  });
  it("never goes back up and stops at the last level", () => {
    const m = createQualityMeter(3);
    run(m, 40, 20);
    expect(m.level).toBe(2);
    expect(run(m, 10, 20)).toBe(0);
    expect(run(m, 40, 20)).toBe(0);
    expect(m.level).toBe(2);
  });
  it("starts where the last scene ended, within range", () => {
    expect(createQualityMeter(4, 2).level).toBe(2);
    expect(createQualityMeter(2, 5).level).toBe(1);
  });
});

describe("camera kick", () => {
  it("is still before, after and without a boost", () => {
    for (const t of [-1, KICK_SECONDS, 9, Number.POSITIVE_INFINITY])
      expect(kickAt(t)).toEqual({ fov: 0, x: 0, y: 0 });
  });
  it("stays subtle", () => {
    for (let t = 0; t < KICK_SECONDS; t += 0.01) {
      const k = kickAt(t);
      expect(k.fov).toBeGreaterThanOrEqual(0);
      expect(k.fov).toBeLessThanOrEqual(KICK_FOV);
      expect(Math.hypot(k.x, k.y)).toBeLessThan(0.15);
    }
  });
});
