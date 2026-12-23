/**
 * The one thing of its own each mini-game has on top of the shared pieces
 * (docs/design/10_release_quality.md, section B): hop pads to run over,
 * currents to swim in, pinecones that roll down the trunk, rings to fly
 * through. Shapes and sizes only; run.ts plays them.
 */
import type { Point } from "./pieces";

/** Run: a springy pad throws the critter over what lies ahead. */
export interface HopPad extends Point {}

export const PAD_WIDTH = 2;
/** Metres from the pad to the landing: 1.4 s in the air. */
export const LEAP_LENGTH = 14;
export const LEAP_HEIGHT = 2.6;

/** Height of a leap this many metres after the pad; 0 on the ground. */
export function leapHeight(metres: number): number {
  const t = metres / LEAP_LENGTH;
  return t <= 0 || t >= 1 ? 0 : 4 * LEAP_HEIGHT * t * (1 - t);
}

/** Swim: a stream that starts at x and has moved by `shift` where it ends. */
export interface Current extends Point {
  length: number;
  shift: number;
}

export const CURRENT_WIDTH = 2.8;
/** Extra speed forward in a current, as a share of the usual speed. */
export const CURRENT_BOOST = 0.4;

/** Middle of a current at a distance on the course. */
export function currentX(c: Current, distance: number): number {
  const t = Math.min(1, Math.max(0, (distance - c.distance) / c.length));
  return c.x + c.shift * t * t * (3 - 2 * t);
}

export function inCurrent(c: Current, x: number, distance: number): boolean {
  return (
    distance >= c.distance &&
    distance <= c.distance + c.length &&
    Math.abs(x - currentX(c, distance)) <= CURRENT_WIDTH / 2
  );
}

/**
 * Climb: a pinecone that rolls down a marked lane. `distance` is where a
 * critter that never bumped meets it.
 */
export interface Cone extends Point {}

export const CONE_WIDTH = 1.6;
export const CONE_DEPTH = 1.4;
export const CONE_SPEED = 6;
/** Seconds it shakes, with its lane lit up, before it rolls. */
export const CONE_WARN_SECONDS = 1;
/** Seconds it rolls until it meets the critter. */
const CONE_ROLL_SECONDS = 1.25;
/** The lane, above and below the meeting place. */
export const LANE_ABOVE = CONE_SPEED * CONE_ROLL_SECONDS;
export const LANE_BELOW = 5;
/** The warning starts when the critter is this far below the meeting place. */
export const coneTrigger = (runSpeed: number): number =>
  runSpeed * (CONE_WARN_SECONDS + CONE_ROLL_SECONDS);

/** Fly: a ring to glide through. */
export interface Ring extends Point {
  /** Place in its row, from 0; a new row counts from the start again. */
  place: number;
}

export const RINGS_PER_ROW = 4;
/** The most one ring is worth. */
export const RING_CAP = 4;
/** How far off its middle still counts. */
export const RING_REACH = 1;

/** Points for the nth ring in a row: 1, 2, 3, 4, so a whole row is 10. */
export const ringWorth = (chain: number): number => Math.min(RING_CAP, chain);
