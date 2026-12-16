import { describe, expect, it } from "vitest";
import { sectionLength } from "../../src/core/sections";
import { TRACKS, trackLength } from "../../src/core/tracks";
import type { Phase } from "../../src/view/trackPath";
import { at, buildTrackPath, laneX } from "../../src/view/trackPath";

describe("laneX", () => {
  it("centres six 1.6 m lanes on x = 0, lane 0 on the left", () => {
    expect(laneX(0)).toBeCloseTo(-4);
    expect(laneX(5)).toBeCloseTo(4);
    expect(laneX(2) + laneX(3)).toBeCloseTo(0);
  });
});

describe.each(TRACKS)("trackPath $id", (track) => {
  const path = buildTrackPath(track);

  it("matches the core lengths and section starts", () => {
    expect(Math.abs(path.length - trackLength(track))).toBeLessThan(1e-9);
    let acc = 0;
    track.sections.forEach((s, i) => {
      expect(Math.abs(at(path.sectionStarts, i) - acc)).toBeLessThan(1e-9);
      acc += sectionLength(s);
    });
  });

  it("is continuous, including at section boundaries", () => {
    const eps = 0.003;
    for (const start of path.sectionStarts.slice(1)) {
      const a = path.pointAt(start - eps);
      const b = path.pointAt(start + eps);
      // Within the path step (2 eps) plus numerical slack.
      expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(2 * eps + 1e-9);
      expect(Math.abs(a.z - b.z)).toBeLessThanOrEqual(2 * eps + 1e-9);
    }
  });

  it("never moves backward in z, and steps are small", () => {
    let prev = path.pointAt(0);
    for (let d = 0.05; d <= path.length; d += 0.05) {
      const p = path.pointAt(d);
      expect(p.z).toBeLessThanOrEqual(prev.z + 1e-9);
      expect(Math.hypot(p.z - prev.z, p.y - prev.y)).toBeLessThanOrEqual(
        0.05 + 1e-6,
      );
      prev = p;
    }
  });

  it("clamps outside the path", () => {
    expect(path.pointAt(-5).z).toBe(0);
    expect(path.pointAt(path.length + 5).z).toBeCloseTo(
      path.pointAt(path.length).z,
    );
  });

  it("has the right shapes and phases per section", () => {
    let baseline = 0;
    track.sections.forEach((sec, i) => {
      const L = sectionLength(sec);
      const start = at(path.sectionStarts, i);
      let maxRel = -Infinity;
      let minRel = Infinity;
      for (let k = 0; k <= 400; k++) {
        const p = path.pointAt(start + (L * k) / 400 - (k === 400 ? 1e-6 : 0));
        maxRel = Math.max(maxRel, p.y - baseline);
        minRel = Math.min(minRel, p.y - baseline);
      }
      const mid = (f: number): { phase: Phase; sectionIndex: number } =>
        path.pointAt(start + L * f);
      switch (sec.kind) {
        case "wall":
        case "tree":
        case "cliff":
          expect(Math.abs(maxRel / (0.42 * L) - 1)).toBeLessThan(0.02);
          expect(mid(0.2).phase).toBe("climbUp");
          expect(mid(0.8).phase).toBe("slideDown");
          expect(path.pointAt(start + 0.2 * L).pitch).toBeCloseTo(Math.PI / 2);
          break;
        case "pool":
        case "river":
          expect(minRel).toBeCloseTo(-0.6, 6);
          expect(mid(0.5).phase).toBe("swim");
          break;
        case "hill":
          expect(maxRel).toBeCloseTo(0.12 * L, 2);
          expect(mid(0.5).phase).toBe("run");
          break;
        case "mud":
          expect(minRel).toBeCloseTo(-0.3, 2);
          expect(mid(0.5).phase).toBe("run");
          break;
        case "gap":
          expect(maxRel).toBeCloseTo(0.15 * L, 2);
          expect(mid(0.5).phase).toBe("fly");
          break;
        case "updraft":
          expect(maxRel).toBeCloseTo(0.2 * L, 2);
          expect(mid(0.5).phase).toBe("fly");
          break;
        case "slide":
          expect(mid(0.5).phase).toBe("fly");
          break;
        case "flat":
          expect(maxRel).toBeCloseTo(0, 9);
          expect(minRel).toBeCloseTo(0, 9);
          expect(mid(0.5).phase).toBe("run");
          break;
      }
      expect(mid(0.5).sectionIndex).toBe(i);
      // After a slide the baseline is 0.15 L lower, for the rest of the track.
      if (sec.kind === "slide") {
        const end = path.pointAt(start + L);
        expect(end.y - baseline).toBeCloseTo(-0.15 * L, 6);
        baseline += -0.15 * L;
        expect(path.baselineAt(end.z - 1)).toBeCloseTo(baseline, 6);
      } else {
        const end = path.pointAt(start + L - 1e-6);
        expect(end.y - baseline).toBeCloseTo(0, 3);
      }
    });
  });
});
