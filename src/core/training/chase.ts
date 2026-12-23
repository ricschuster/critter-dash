/**
 * Chase: a friend runs ahead on the line of the acorns and drops them. It is
 * never caught, but every acorn brings you nearer; a miss never pushes it away.
 */
import type { Course } from "./course";
import { CRITTER_LIMIT, type Point } from "./pieces";
import type { RunState } from "./run";
import { STAR_MARKS } from "./stars";
import { leapHeight } from "./twists";

/** Metres ahead at the start, and once the points for three stars are in. */
export const CHASE_FAR = 17;
export const CHASE_NEAR = 12;

export function chaseGap(points: number): number {
  const near = Math.min(1, points / STAR_MARKS[2]);
  return CHASE_FAR - (CHASE_FAR - CHASE_NEAR) * near;
}

/** Where the friend runs at a distance on the course: across, and how high. */
export function chasePath(
  course: Course,
): (distance: number) => { x: number; h: number } {
  const line: Point[] = [
    ...course.pickups.filter((p) => !p.loose),
    ...course.rings,
    ...course.pads,
  ].sort((a, b) => a.distance - b.distance);
  const high = (distance: number) => {
    const pad = course.pads.find((p) => leapHeight(distance - p.distance) > 0);
    return pad ? leapHeight(distance - pad.distance) : 0;
  };
  const across = lineAcross(line);
  // Round whatever is in the way where no acorn shows it.
  for (const o of course.obstacles) {
    const x = across(o.distance);
    const clear = o.width / 2 + 0.5;
    if (high(o.distance) > 0 || Math.abs(x - o.x) >= clear) continue;
    const side = x >= o.x ? 1 : -1;
    const to = o.x + side * clear;
    line.push({
      x: Math.abs(to) <= CRITTER_LIMIT ? to : o.x - side * clear,
      distance: o.distance,
    });
  }
  line.sort((a, b) => a.distance - b.distance);
  return (distance) => ({ x: across(distance), h: high(distance) });
}

/** The smooth way through points sorted by distance; it follows changes. */
function lineAcross(line: readonly Point[]): (distance: number) => number {
  return (distance) => {
    const next = line.findIndex((p) => p.distance > distance);
    const b = line[next];
    const a = line[next - 1];
    if (!b) return line[line.length - 1]?.x ?? 0;
    if (!a) return b.x;
    const t = (distance - a.distance) / (b.distance - a.distance || 1);
    return a.x + (b.x - a.x) * t * t * (3 - 2 * t);
  };
}

/** Whether a pickup lies there yet, for a friend at that distance. */
export function dropped(
  state: Pick<RunState, "course">,
  pickup: Point,
  friend: number,
): boolean {
  return state.course.special !== "chase" || pickup.distance <= friend;
}
