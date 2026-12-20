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
          // Face of 0.9 L, then a level lip at the top: it stays up.
          expect(maxRel).toBeCloseTo(0.9 * L, 6);
          expect(minRel).toBeCloseTo(0, 6);
          expect(mid(0.5).phase).toBe("climbUp");
          expect(mid(0.95).phase).toBe("lip");
          expect(path.pointAt(start + 0.5 * L).pitch).toBeCloseTo(Math.PI / 2);
          expect(path.pointAt(start + 0.95 * L).pitch).toBeCloseTo(0);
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
        case "glide":
          expect(mid(0.5).phase).toBe("glide");
          break;
        case "flat":
          expect(maxRel).toBeCloseTo(0, 9);
          expect(minRel).toBeCloseTo(0, 9);
          expect(mid(0.5).phase).toBe("run");
          break;
      }
      expect(mid(0.5).sectionIndex).toBe(i);
      // Climbs raise the baseline by 0.9 L; a glide drops it by the height
      // above the start ground, between 0.15 L and 0.5 L.
      const end = path.pointAt(start + L - 1e-6);
      let delta = 0;
      if (sec.kind === "wall" || sec.kind === "tree" || sec.kind === "cliff") {
        delta = 0.9 * L;
      } else if (sec.kind === "glide") {
        delta = -Math.min(Math.max(baseline, 0.15 * L), 0.5 * L);
      }
      expect(end.y - baseline).toBeCloseTo(delta, 3);
      baseline += delta;
      expect(path.baselineAt(end.z + 1e-4)).toBeCloseTo(baseline, 3);
    });
  });

  it("ends level at the bottom of a glide", () => {
    track.sections.forEach((sec, i) => {
      if (sec.kind !== "glide") return;
      const end = at(path.sectionStarts, i) + sectionLength(sec);
      expect(Math.abs(path.pointAt(end - 0.01).pitch)).toBeLessThan(0.02);
    });
  });
});

describe("climb heights carry over the track", () => {
  const finish = (id: string) => {
    const t = TRACKS.find((x) => x.id === id);
    if (!t) throw new Error(id);
    return buildTrackPath(t).pointAt(Number.POSITIVE_INFINITY).y;
  };
  it("finishes higher than it starts", () => {
    expect(finish("meadow-mix")).toBeCloseTo(5.1, 1);
    expect(finish("treetop-climb")).toBeCloseTo(12.45, 1);
    const highest = Math.max(
      ...TRACKS.flatMap((t) => buildTrackPath(t).points.map((p) => p.y)),
    );
    expect(highest).toBeCloseTo(36.45, 1);
  });
});
