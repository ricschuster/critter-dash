/**
 * Track path maths (docs/design/04_race_slice.md, "Path shapes"). Pure: no
 * three, no DOM. The track runs from z = 0 toward negative z, y is up, and
 * every lane has the same profile (x is not part of the path).
 */
import { sectionLength, sectionType } from "../core/sections";
import type { SectionKind, Terrain, Track } from "../core/types";

export type Phase = "run" | "swim" | "climbUp" | "lip" | "glide" | "fly";

/** Indexed read that throws instead of returning undefined. */
export function at<T>(a: readonly T[], i: number): T {
  const v = a[i];
  if (v === undefined) throw new Error(`index ${i} out of range`);
  return v;
}

export const LANE_COUNT = 6;
export const LANE_WIDTH = 1.6;

/** Lane 0 is on the left as seen from the start looking down the track. */
export function laneX(lane: number): number {
  return (lane - (LANE_COUNT - 1) / 2) * LANE_WIDTH;
}

export interface PathPoint {
  y: number;
  z: number;
  /** Slope angle in radians, positive going up (pi/2 on a vertical face). */
  pitch: number;
  sectionIndex: number;
  kind: SectionKind;
  terrain: Terrain;
  phase: Phase;
}

export interface PathVertex {
  z: number;
  y: number;
}

export interface PathSection {
  index: number;
  kind: SectionKind;
  /** Section length in metres along the path (equals the simulation length). */
  length: number;
  startDist: number;
  endDist: number;
  zStart: number;
  zEnd: number;
  /** Baseline height at the section start and end (they differ on climbs and glides). */
  yStart: number;
  yEnd: number;
  points: PathVertex[];
}

export interface TrackPath {
  length: number;
  sectionStarts: number[];
  sections: PathSection[];
  /** Dense polyline of the whole path. */
  points: PathVertex[];
  pointAt(dist: number): PathPoint;
  /** Baseline (ground) height at a track z; z beyond the ends is clamped. */
  baselineAt(z: number): number;
}

interface Prof {
  u: number;
  y: number;
  /** Phase of the segment that starts at this point. */
  phase: Phase;
}

const STEP = 0.4;

function arcOf(pts: Prof[]): number {
  let a = 0;
  for (let i = 1; i < pts.length; i++) {
    a += Math.hypot(
      at(pts, i).u - at(pts, i - 1).u,
      at(pts, i).y - at(pts, i - 1).y,
    );
  }
  return a;
}

/** Scales the horizontal extent X so the polyline's arc length equals L. */
function stretch(make: (x: number) => Prof[], length: number): Prof[] {
  let lo = 0;
  let hi = length;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (arcOf(make(mid)) < length) lo = mid;
    else hi = mid;
  }
  return make((lo + hi) / 2);
}

function curve(
  n: number,
  x: number,
  phase: Phase,
  f: (t: number) => number,
): Prof[] {
  const out: Prof[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push({ u: x * t, y: f(t), phase });
  }
  return out;
}

/** `base` is the baseline height above the start ground (sizes a glide). */
function profile(kind: SectionKind, L: number, base: number): Prof[] {
  const n = Math.max(16, Math.ceil(L / STEP));
  switch (kind) {
    case "flat":
      return [
        { u: 0, y: 0, phase: "run" },
        { u: L, y: 0, phase: "run" },
      ];
    case "hill":
      return stretch(
        (x) =>
          curve(
            n,
            x,
            "run",
            (t) => 0.12 * L * 0.5 * (1 - Math.cos(2 * Math.PI * t)),
          ),
        L,
      );
    case "mud":
      return stretch(
        (x) =>
          curve(n, x, "run", (t) => -0.15 * (1 - Math.cos(4 * Math.PI * t))),
        L,
      );
    case "pool":
    case "river": {
      // 1 m ramps (arc length) down 0.6 m: horizontal sqrt(1 - 0.36) = 0.8.
      const lw = L - 2;
      return [
        { u: 0, y: 0, phase: "swim" },
        { u: 0.8, y: -0.6, phase: "swim" },
        { u: 0.8 + lw, y: -0.6, phase: "swim" },
        { u: 1.6 + lw, y: 0, phase: "swim" },
      ];
    }
    case "wall":
    case "tree":
    case "cliff": {
      // A vertical face of 0.9 L, then a level lip of 0.1 L; it stays up.
      const h = 0.9 * L;
      return [
        { u: 0, y: 0, phase: "climbUp" },
        { u: 0, y: h, phase: "lip" },
        { u: 0.1 * L, y: h, phase: "lip" },
      ];
    }
    case "gap":
      return stretch(
        (x) => curve(n, x, "fly", (t) => 4 * 0.15 * L * t * (1 - t)),
        L,
      );
    case "updraft": {
      const peak = 0.2 * L;
      const rise = 0.4;
      return stretch((x) => {
        const m = Math.max(8, Math.ceil(n * rise));
        const pts: Prof[] = [];
        for (let i = 0; i <= m; i++) {
          const t = i / m;
          pts.push({
            u: x * rise * t,
            y: peak * 0.5 * (1 - Math.cos(Math.PI * t)),
            phase: "fly",
          });
        }
        pts.push({ u: x, y: 0, phase: "fly" });
        return pts;
      }, L);
    }
    case "glide": {
      // Leaves the edge steeply and eases out level at the bottom.
      const drop = Math.min(Math.max(base, 0.15 * L), 0.5 * L);
      return stretch(
        (x) => curve(n, x, "glide", (t) => -drop * (1 - (1 - t) * (1 - t))),
        L,
      );
    }
  }
}

export function buildTrackPath(track: Track): TrackPath {
  const sections: PathSection[] = [];
  const points: PathVertex[] = [];
  const dist: number[] = [];
  const segPhase: Phase[] = [];
  const segSection: number[] = [];
  const sectionStarts: number[] = [];

  let start = 0;
  let z0 = 0;
  let y0 = 0;
  track.sections.forEach((sec, index) => {
    const L = sectionLength(sec);
    const prof = profile(sec.kind, L, y0);
    const arc = arcOf(prof);
    const scale = L / arc;
    const verts: PathVertex[] = prof.map((p) => ({ z: z0 - p.u, y: y0 + p.y }));
    let local = 0;
    for (let i = 0; i < prof.length; i++) {
      if (i > 0) {
        local += Math.hypot(
          at(prof, i).u - at(prof, i - 1).u,
          at(prof, i).y - at(prof, i - 1).y,
        );
      }
      if (index === 0 || i > 0) {
        points.push(at(verts, i));
        dist.push(start + local * scale);
      }
      if (i < prof.length - 1) {
        segPhase.push(at(prof, i).phase);
        segSection.push(index);
      }
    }
    const last = at(prof, prof.length - 1);
    sectionStarts.push(start);
    sections.push({
      index,
      kind: sec.kind,
      length: L,
      startDist: start,
      endDist: start + L,
      zStart: z0,
      zEnd: z0 - last.u,
      yStart: y0,
      yEnd: y0 + last.y,
      points: verts,
    });
    start += L;
    z0 -= last.u;
    // Climbs raise and glides lower the baseline for the rest of the track.
    y0 += last.y;
  });
  // Snap the final distance so total length is exact.
  dist[dist.length - 1] = start;

  const pointAt = (d: number): PathPoint => {
    const x = Math.min(Math.max(d, 0), start);
    let lo = 0;
    let hi = points.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (at(dist, mid) <= x) lo = mid;
      else hi = mid - 1;
    }
    const a = at(points, lo);
    const b = at(points, lo + 1);
    const span = at(dist, lo + 1) - at(dist, lo);
    const t = span > 0 ? (x - at(dist, lo)) / span : 0;
    const sectionIndex = at(segSection, lo);
    const kind = at(sections, sectionIndex).kind;
    return {
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
      pitch: Math.atan2(b.y - a.y, a.z - b.z),
      sectionIndex,
      kind,
      terrain: sectionType(kind).terrain,
      phase: at(segPhase, lo),
    };
  };

  const baselineAt = (z: number): number => {
    if (z >= 0) return 0;
    for (const s of sections) {
      if (z >= s.zEnd) {
        if (s.kind === "wall" || s.kind === "tree" || s.kind === "cliff") {
          return z < s.zStart ? s.yEnd : s.yStart;
        }
        if (s.kind !== "glide") return s.yStart;
        for (let i = 1; i < s.points.length; i++) {
          const a = at(s.points, i - 1);
          const b = at(s.points, i);
          if (z <= a.z && z >= b.z) {
            const t = a.z === b.z ? 1 : (a.z - z) / (a.z - b.z);
            return a.y + (b.y - a.y) * t;
          }
        }
        return s.yEnd;
      }
    }
    return y0;
  };

  return {
    length: start,
    sectionStarts,
    sections,
    points,
    pointAt,
    baselineAt,
  };
}
