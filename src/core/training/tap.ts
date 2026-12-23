/**
 * What a tap on the trail means. A small finger is never exact, so a tap near
 * acorns means those: the critter goes there and along their line for a moment.
 */
import type { Point } from "./pieces";
import type { RunState } from "./run";

/** Sideways speed a tap asks for, m/s. */
export const TAP_SPEED = 10;
/** Metres beside the place touched that acorns can be to be meant. */
const NEAR = 1.4;
/** Metres ahead that they can be. */
const AHEAD = 16;
/** Seconds the critter keeps to their line. */
const ALONG_SECONDS = 2;
/** The next of a line is no further than this, forward and sideways. */
const NEXT = 3.2;
const NEXT_SIDE = 2;
/** Nearer than this to the place asked for is there, in metres. */
const THERE = 0.05;

/** Asked before each step: metres to steer in `dt` seconds, null once done. */
export type TapSteering = (dt: number) => number | null;

/** Things worth going for that lie ahead, nearest first. */
function ahead(state: RunState, from: number, to: number): Point[] {
  const { pickups, pads, rings } = state.course;
  const within = (p: Point) => p.distance > from && p.distance < to;
  return [
    ...pickups.filter((p) => within(p) && !state.collected[p.id]),
    ...pads.filter(within),
    ...rings.filter(within),
  ].sort((a, b) => a.distance - b.distance);
}

/** The first thing near the place that the critter can still get to. */
function meant(state: RunState, x: number): Point | undefined {
  let best: Point | undefined;
  let least = Number.POSITIVE_INFINITY;
  for (const p of ahead(state, state.distance, state.distance + AHEAD)) {
    const off = Math.abs(p.x - x);
    const seconds = Math.abs(p.x - state.x) / TAP_SPEED;
    if (off > NEAR || p.distance < state.distance + seconds * state.speed)
      continue;
    // The nearer row wins, unless another one was touched more exactly.
    const cost = off + (p.distance - state.distance) * 0.1;
    if (cost < least) {
      least = cost;
      best = p;
    }
  }
  return best;
}

/** What comes next in the same line, or in the same row of rings. */
function after(state: RunState, last: Point): Point | undefined {
  const { rings } = state.course;
  const ring = (rings as readonly Point[]).indexOf(last);
  if (ring >= 0) {
    const next = rings[ring + 1];
    return next && next.place > 0 ? next : undefined;
  }
  return ahead(state, last.distance, last.distance + NEXT).find(
    (p) => Math.abs(p.x - last.x) < NEXT_SIDE,
  );
}

/** Steers to the place `x`, or along the acorns that were meant by it. */
export function tapTo(state: RunState, x: number): TapSteering {
  let mark = meant(state, x);
  let goal = mark?.x ?? x;
  let left = ALONG_SECONDS;
  return (dt) => {
    left -= dt;
    while (mark && mark.distance <= state.distance) {
      const last: Point = mark;
      mark = left > 0 ? after(state, last) : undefined;
      goal = mark?.x ?? goal;
    }
    const gap = goal - state.targetX;
    if (Math.abs(gap) < THERE) return mark ? 0 : null;
    return Math.sign(gap) * Math.min(Math.abs(gap), TAP_SPEED * dt);
  };
}
