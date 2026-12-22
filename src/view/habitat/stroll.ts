/**
 * How the other critters stroll about: from stop to stop in straight lines
 * that keep clear of items, the main critter and each other. No Three.js here.
 */
import { type Circle, OBSTACLES, STOPS } from "./layout";

interface Point {
  x: number;
  z: number;
}

/** Friends keep this far apart, middle to middle (metres). */
export const APART = 0.95;
const SPEED = 0.62;
/** Radians a second. */
const TURN = 3.2;

/** Distance from `p` to the line between `a` and `b`. */
export function distanceToWay(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const long = dx * dx + dz * dz;
  const t = long
    ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / long))
    : 0;
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
}

export function clearWay(
  a: Point,
  b: Point,
  obstacles: readonly Circle[] = OBSTACLES,
): boolean {
  return obstacles.every((o) => distanceToWay(o, a, b) >= o.r);
}

/** Do two walks come closer than `gap`? Checked along both of them. */
function meet(a: Point, b: Point, c: Point, d: Point, gap: number): boolean {
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    if (distanceToWay(p, c, d) < gap) return true;
  }
  return false;
}

const turnTo = (from: number, to: number) => {
  const d = (to - from) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
};

export interface Stroller extends Point {
  /** Heading: 0 looks to -z, as critters do. */
  yaw: number;
  /** Metres a second right now, 0 when standing. */
  speed: number;
  /** Where it goes, or where it stands. */
  goal: Point;
  update(dt: number, others: readonly Stroller[]): void;
}

export function createStroller(
  others: readonly Stroller[],
  random: () => number = Math.random,
): Stroller {
  const free = STOPS.filter((s) =>
    others.every((o) => distanceToWay(s, o, o.goal) >= APART),
  );
  const start = free[Math.floor(random() * free.length)] ?? (STOPS[0] as Point);
  let rest = 1 + random() * 4;
  /** Which way to look while standing: mostly to the viewer. */
  let look = Math.PI + (random() - 0.5) * 1.6;

  return {
    x: start.x,
    z: start.z,
    yaw: look,
    speed: 0,
    goal: start,
    update(dt, all) {
      const dx = this.goal.x - this.x;
      const dz = this.goal.z - this.z;
      const left = Math.hypot(dx, dz);
      const walking = left > 0.02;
      const off = turnTo(this.yaw, walking ? Math.atan2(-dx, -dz) : look);
      this.yaw += Math.sign(off) * Math.min(Math.abs(off), TURN * dt);
      if (walking) {
        // Turn on the spot first, so the way stays straight.
        this.speed = Math.abs(off) < 0.3 ? SPEED : 0;
        const step = Math.min(left, this.speed * dt);
        this.x += (dx / left) * step;
        this.z += (dz / left) * step;
        if (left - step > 0.02) return;
        this.speed = 0;
        rest = 2.5 + random() * 5;
        look = Math.PI + (random() - 0.5) * 1.6;
        return;
      }
      this.speed = 0;
      rest -= dt;
      if (rest > 0) return;
      const ways = STOPS.filter(
        (s) =>
          Math.hypot(s.x - this.x, s.z - this.z) > 0.3 &&
          clearWay(this, s) &&
          all.every((o) => o === this || !meet(this, s, o, o.goal, APART)),
      );
      const next = ways[Math.floor(random() * ways.length)];
      if (next) this.goal = next;
      else {
        rest = 1 + random() * 2;
        look = Math.PI + (random() - 0.5) * 1.6;
      }
    },
  };
}
