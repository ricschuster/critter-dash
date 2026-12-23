/**
 * How training grows with the highest open cup (docs/design/
 * 10_release_quality.md, R2): faster and longer courses, so a run stays about
 * 30 s, with more in the way and more twists. A course is worth 100 points in
 * every cup.
 */
import type { Terrain } from "../types";

export interface Growth {
  /** Times the speed of the first cup. */
  speed: number;
  /** Extra pieces, each with one of the golden acorns as its prize. */
  gold: number;
  /** Pieces with a twist. */
  twists: number;
  /** Shared pieces with more in the way. */
  dense: number;
  /** A second one, late, makes up for the wider swings. */
  magnets: number;
  /** Seconds a magnet lasts. */
  magnet: number;
}

export const GROWTH: readonly Growth[] = [
  { speed: 1, gold: 0, twists: 3, dense: 0, magnets: 1, magnet: 5 },
  { speed: 1.08, gold: 1, twists: 3, dense: 3, magnets: 2, magnet: 6 },
  { speed: 1.17, gold: 1, twists: 4, dense: 3, magnets: 2, magnet: 6 },
  { speed: 1.26, gold: 2, twists: 4, dense: 4, magnets: 2, magnet: 6 },
  { speed: 1.3, gold: 2, twists: 4, dense: 4, magnets: 2, magnet: 6 },
  { speed: 1.3, gold: 2, twists: 4, dense: 4, magnets: 2, magnet: 6 },
];

export function growthAt(level: number): Growth {
  const i = Math.min(GROWTH.length - 1, Math.max(0, Math.floor(level) || 0));
  return GROWTH[i] as Growth;
}

/**
 * Special runs: golden acorns everywhere, a friend ahead who drops the acorns,
 * and a run in the dark with glowing acorns.
 */
export const SPECIAL_RUNS = ["rush", "chase", "night"] as const;
export type SpecialRun = (typeof SPECIAL_RUNS)[number];

/** A twist to show at its simplest: the terrain's own, or the borrowed one. */
export type Lesson = "own" | "borrowed";

export type TwistKind = "pads" | "currents" | "cones" | "rings";

export const TWIST_KINDS: Record<Terrain, Record<Lesson, TwistKind>> = {
  run: { own: "pads", borrowed: "cones" },
  swim: { own: "currents", borrowed: "pads" },
  climb: { own: "cones", borrowed: "pads" },
  fly: { own: "rings", borrowed: "currents" },
};

export interface CourseOptions {
  /** The highest open cup, from 0. */
  level?: number;
  special?: SpecialRun | null;
  lesson?: Lesson | null;
}
