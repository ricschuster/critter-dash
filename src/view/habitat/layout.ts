/** Where things are in the home meadow. The main critter stands at 0, 0. */
import type { HabitatSpot } from "../../core/habitat";

/** Radius of the round meadow (metres). */
export const MEADOW = 9;
const DOME = 0.62;

/** The meadow bends down toward its edge. */
export function groundY(x: number, z: number): number {
  const r = Math.min(1, (x * x + z * z) / MEADOW ** 2);
  return -DOME * (1 - Math.sqrt(1 - r));
}

export interface Place {
  x: number;
  z: number;
  turn: number;
  size: number;
  /** How the camera looks at the spot when an item is tried on. */
  look: {
    /** Middle height, and the width and height to fit (metres). */
    y: number;
    w: number;
    h: number;
    /** Camera angle round the spot (0 from the front) and its slope. */
    side: number;
    lift: number;
    /** Middle of what is shown, when it is not the spot itself. */
    at?: readonly [number, number];
  };
}

export const PLACES: Record<HabitatSpot, Place> = {
  house: {
    x: -1.65,
    z: -6,
    turn: 0.22,
    size: 0.78,
    look: { y: 1.05, w: 2.6, h: 2.7, side: -0.08, lift: 0.2 },
  },
  tree: {
    x: 1.4,
    z: -6.2,
    turn: -0.2,
    size: 0.78,
    look: { y: 1.4, w: 2.5, h: 2.8, side: 0.1, lift: 0.34 },
  },
  water: {
    x: -1.42,
    z: -2.3,
    turn: 0.25,
    size: 0.72,
    look: { y: 0.55, w: 2.3, h: 1.9, side: -0.5, lift: 0.36 },
  },
  play: {
    x: 1.38,
    z: -2.4,
    turn: -0.3,
    size: 0.72,
    look: { y: 0.75, w: 2.2, h: 1.9, side: 0.45, lift: 0.24 },
  },
  path: {
    x: 0,
    z: 0,
    turn: 0,
    size: 1,
    look: { y: 0.6, w: 2.9, h: 3.3, side: 0.3, lift: 0.52, at: [0.3, 1.3] },
  },
  sky: {
    x: -0.45,
    z: -9.4,
    turn: 0,
    size: 0.72,
    look: { y: 0, w: 3.6, h: 2.7, side: 0, lift: 0.02 },
  },
};

/** Middle height of the sky spot: clear of the buttons at the screen's top. */
export function skyHeight(w: number, h: number): number {
  if (w > h) return 2.9;
  return h > 2 * w ? 2.3 : 1.75;
}

export interface Circle {
  x: number;
  z: number;
  r: number;
}

/** What strolling critters keep clear of; sizes include their own girth. */
export const OBSTACLES: readonly Circle[] = [
  { x: 0, z: 0, r: 1.6 },
  { x: PLACES.house.x, z: PLACES.house.z, r: 1.65 },
  { x: PLACES.water.x, z: PLACES.water.z, r: 1.25 },
  { x: PLACES.play.x, z: PLACES.play.z, r: 1.25 },
  { x: PLACES.tree.x, z: PLACES.tree.z, r: 1.3 },
];

/** Where strolling critters stop: seen from the front beside the main one. */
export const STOPS: readonly { x: number; z: number }[] = [
  { x: -1.95, z: -3.8 },
  { x: -0.95, z: -4 },
  { x: 0.95, z: -3.8 },
  { x: 1.9, z: -4.1 },
];
