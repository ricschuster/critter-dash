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
        case "climb":
          // Face of 0.9 L, then a level lip at the top: it stays up.
          expect(maxRel).toBeCloseTo(0.9 * L, 6);
          expect(minRel).toBeCloseTo(0, 6);
          expect(mid(0.5).phase).toBe("climbUp");
          expect(mid(0.95).phase).toBe("lip");
          expect(path.pointAt(start + 0.5 * L).pitch).toBeCloseTo(Math.PI / 2);
          expect(path.pointAt(start + 0.95 * L).pitch).toBeCloseTo(0);
          break;
        case "swim":
          expect(minRel).toBeCloseTo(-0.6, 6);
          expect(mid(0.5).phase).toBe("swim");
          break;
        case "glide":
          expect(mid(0.5).phase).toBe("glide");
          break;
        case "run":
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
      if (sec.kind === "climb") {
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

describe("glide landing", () => {
  const sectionsOf = (id: string) => {
    const t = TRACKS.find((x) => x.id === id);
    if (!t) throw new Error(id);
    const path = buildTrackPath(t);
    return { t, path };
  };
  it("ends in a level 0.1 L lip at the lower height, unless a climb is next", () => {
    for (const track of TRACKS) {
      const path = buildTrackPath(track);
      track.sections.forEach((sec, i) => {
        if (sec.kind !== "glide") return;
        const L = sectionLength(sec);
        const s = at(path.sections, i);
        const start = at(path.sectionStarts, i);
        const nextClimb = track.sections[i + 1]?.kind === "climb";
        const lipStart = start + (nextClimb ? L : 0.9 * L);
        const tail = path.pointAt(start + L - 1e-6);
        expect(tail.y).toBeCloseTo(s.yEnd, 6);
        if (nextClimb) {
          expect(path.pointAt(start + 0.99 * L).phase).toBe("glide");
        } else {
          const a = path.pointAt(lipStart + 0.01);
          expect(a.phase).toBe("run");
          expect(a.y).toBeCloseTo(s.yEnd, 6);
          expect(Math.abs(a.pitch)).toBeLessThan(1e-9);
          expect(path.pointAt(lipStart - 0.05).phase).toBe("glide");
          expect(s.zStart - s.zEnd).toBeGreaterThan(0);
        }
      });
    }
  });
  it("High Steps glide 4 lands against the climb face at its drop height", () => {
    const { t, path } = sectionsOf("high-steps");
    const gi = t.sections.findIndex(
      (s, i) => s.kind === "glide" && t.sections[i + 1]?.kind === "climb",
    );
    expect(gi).toBeGreaterThan(0);
    const g = at(path.sections, gi);
    const c = at(path.sections, gi + 1);
    expect(g.yEnd).toBeCloseTo(c.yStart, 9);
    expect(g.zEnd).toBeCloseTo(c.zStart, 9);
    expect(g.yEnd).toBeLessThan(g.yStart);
  });
  it("section arc lengths equal the section lengths", () => {
    for (const track of TRACKS) {
      const path = buildTrackPath(track);
      path.sections.forEach((s) => {
        let arc = 0;
        let prev = path.pointAt(s.startDist);
        for (let d = s.startDist + 0.01; d < s.endDist; d += 0.01) {
          const p = path.pointAt(d);
          arc += Math.hypot(p.z - prev.z, p.y - prev.y);
          prev = p;
        }
        expect(Math.abs(arc - s.length)).toBeLessThan(0.02);
      });
      expect(path.length).toBeCloseTo(trackLength(track), 9);
    }
  });
});

describe("heights over the track", () => {
  const finish = (id: string) => {
    const t = TRACKS.find((x) => x.id === id);
    if (!t) throw new Error(id);
    return buildTrackPath(t).pointAt(Number.POSITIVE_INFINITY).y;
  };
  it("every glide returns to the start ground", () => {
    expect(finish("meadow-mix")).toBeCloseTo(0, 6);
    expect(finish("high-steps")).toBeCloseTo(0, 6);
    expect(finish("splash-run")).toBeCloseTo(0, 6);
    expect(finish("sprint-field")).toBeCloseTo(0, 6);
  });
  it("tracks climb to their highest points", () => {
    const highest = (id: string) => {
      const t = TRACKS.find((x) => x.id === id);
      if (!t) throw new Error(id);
      return Math.max(...buildTrackPath(t).points.map((p) => p.y));
    };
    expect(highest("meadow-mix")).toBeCloseTo(9, 3);
    expect(highest("high-steps")).toBeCloseTo(22.5, 3);
    expect(highest("splash-run")).toBeCloseTo(0, 3);
    expect(highest("sprint-field")).toBeCloseTo(0, 3);
  });
});
