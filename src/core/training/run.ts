import type { Terrain } from "../types";
import {
  buildCourse,
  type Course,
  PICKUP_POINTS,
  type Pickup,
  type PickupKind,
} from "./course";
import type { CourseOptions } from "./growth";
import { CRITTER_LIMIT, type ObstacleKind, obstacleDepth } from "./pieces";
import { STAR_MARKS, STEER_FOR_STARS, type Stars, starsFor } from "./stars";
import {
  CONE_DEPTH,
  CONE_SPEED,
  CONE_WARN_SECONDS,
  CONE_WIDTH,
  CURRENT_BOOST,
  coneTrigger,
  currentX,
  inCurrent,
  LANE_ABOVE,
  LANE_BELOW,
  LEAP_LENGTH,
  leapHeight,
  PAD_WIDTH,
  RING_REACH,
  RINGS_PER_ROW,
  ringWorth,
} from "./twists";

export const FIXED_DT = 1 / 60;
export const SIDE_SPEED = 12;
export const BUMP_SECONDS = 0.8;
/** Time after a bump starts during which the critter cannot bump again. */
export const BUMP_IMMUNE_SECONDS = 1.5;
export const MAGNET_RADIUS = 4;
/**
 * What touches is taken (docs/design/11_playtest_wishes.md, G): how far from
 * the critter's middle a pickup's middle can be, in metres, while the two are
 * still drawn overlapping. The critter is about 1.3 m wide and, without a long
 * tail, 2 m from nose to tail; golden acorns and magnets are drawn larger.
 */
export const PICKUP_REACH: Record<
  PickupKind,
  { side: number; along: number; height: number }
> = {
  acorn: { side: 1, along: 1.3, height: 1.2 },
  golden: { side: 1.25, along: 1.5, height: 1.4 },
  magnet: { side: 1.15, along: 1.4, height: 1.3 },
};
/** Sideways size of the critter for bumping, smaller so near misses pass. */
export const BUMP_REACH = 0.3;
/** Acorns in an unbroken line that are called out; for show only. */
export const LINE_MARKS = [10, 20, 30] as const;
/** Share of a current's extra speed gained or lost each second. */
const FLOW_RATE = 5;
const PULL_SPEED = 24;
/** Within reach of the edge the critter slows: speed is at most gap times this. */
const EDGE_EASE = 10;

export interface PulledPickup {
  id: number;
  x: number;
  distance: number;
}

export interface ConeState {
  phase: "waiting" | "warning" | "rolling" | "gone";
  /** Where it is now; the top of its lane until it rolls. */
  distance: number;
  /** Seconds in this phase. */
  time: number;
  /** It has gone by the critter. */
  past: boolean;
}

export interface RunState {
  readonly course: Course;
  /** Sideways position, metres from the trail centre. */
  x: number;
  /** Where the steering wants the critter; x follows at a capped speed. */
  targetX: number;
  /** Metres that steering moved its goal while running, either way. */
  steered: number;
  distance: number;
  /** Forward speed in m/s: halved while bumped, 0 once finished. */
  speed: number;
  points: number;
  /** Acorns picked up in a row; a missed acorn or a bump resets it. */
  streak: number;
  /** Seconds of magnet left, 0 when off. */
  magnetLeft: number;
  /** Seconds of wobble left, 0 when not bumped. */
  bumpLeft: number;
  immuneLeft: number;
  /** One flag per `course.pickups` entry. */
  collected: boolean[];
  /** Pickups flying to the critter; draw them here instead of on the course. */
  pulled: PulledPickup[];
  /** Distance of the pad the critter leapt from, or null on the ground. */
  leapFrom: number | null;
  /** Index of the current it swims in, or -1. */
  current: number;
  /** How much of a current's extra speed it has, 0 to 1. */
  flow: number;
  /** One for each of `course.cones`. */
  cones: ConeState[];
  /** Rings flown through in a row; a miss or a new row starts again. */
  ringChain: number;
  finished: boolean;
  /** Simulated seconds. */
  time: number;
  /** Time not yet simulated (less than one fixed step). */
  pending: number;
  /** First pickup not yet left behind. */
  cursor: number;
}

export type BumpKind = ObstacleKind | "cone";

export type RunEvent =
  | {
      type: "acorn";
      id: number;
      streak: number;
      x: number;
      distance: number;
    }
  | { type: "golden"; id: number; x: number; distance: number }
  | { type: "magnetStart" }
  | { type: "magnetEnd" }
  /** 10, 20 or 30 acorns in an unbroken line. */
  | { type: "line"; count: number }
  /** Off a hop pad (index in `course.pads`), and down again. */
  | { type: "leap"; id: number }
  | { type: "land" }
  /** Into a current. */
  | { type: "current"; id: number }
  | { type: "coneWarning"; id: number }
  | { type: "coneRolls"; id: number }
  /** It has gone by, bumped or not. */
  | { type: "conePast"; id: number }
  | {
      type: "ring";
      id: number;
      /** Rings in a row, this one included. */
      chain: number;
      worth: number;
      /** The whole row was flown through. */
      full: boolean;
      x: number;
      distance: number;
    }
  | { type: "bump"; kind: BumpKind; x: number; distance: number }
  | { type: "starReached"; star: Stars }
  | { type: "finish"; points: number; stars: Stars };

export function createRun(
  seed: number,
  terrain: Terrain,
  options: CourseOptions = {},
): RunState {
  const course = buildCourse(seed, terrain, options);
  return {
    course,
    x: 0,
    targetX: 0,
    steered: 0,
    distance: 0,
    speed: course.speed,
    points: 0,
    streak: 0,
    magnetLeft: 0,
    bumpLeft: 0,
    immuneLeft: 0,
    collected: course.pickups.map(() => false),
    pulled: [],
    leapFrom: null,
    current: -1,
    flow: 0,
    cones: course.cones.map((c) => ({
      phase: "waiting",
      distance: c.distance + LANE_ABOVE,
      time: 0,
      past: false,
    })),
    ringChain: 0,
    finished: false,
    time: 0,
    pending: 0,
    cursor: 0,
  };
}

const clamp = (v: number, limit: number) =>
  Math.min(limit, Math.max(-limit, v));

/** Height of the critter at a distance, for one it has not quite reached yet. */
export function heightAt(state: RunState, distance: number): number {
  return state.leapFrom === null ? 0 : leapHeight(distance - state.leapFrom);
}

function aim(state: RunState, steer: number, counts: boolean): void {
  const gain = state.bumpLeft > 0 ? 0.5 : 1;
  const before = state.targetX;
  state.targetX = clamp(before + steer * gain, CRITTER_LIMIT);
  // Only what moves the critter: pushing on at the edge is not steering.
  if (counts) state.steered += Math.abs(state.targetX - before);
}

function moveSideways(state: RunState): void {
  const cap = state.bumpLeft > 0 ? SIDE_SPEED / 2 : SIDE_SPEED;
  const want = state.targetX - state.x;
  let speed = cap;
  if (want * state.x > 0) {
    const gap = CRITTER_LIMIT - Math.abs(state.x);
    speed = Math.min(cap, Math.max(0.5, gap * EDGE_EASE));
  }
  state.x = clamp(state.x + clamp(want, speed * FIXED_DT), CRITTER_LIMIT);
}

function collect(state: RunState, pickup: Pickup, events: RunEvent[]): void {
  state.collected[pickup.id] = true;
  const at = { id: pickup.id, x: pickup.x, distance: pickup.distance };
  if (pickup.kind === "magnet") {
    state.magnetLeft = state.course.magnet;
    events.push({ type: "magnetStart" });
    return;
  }
  if (pickup.kind === "acorn") {
    state.streak += 1;
    events.push({ type: "acorn", streak: state.streak, ...at });
    if (LINE_MARKS.some((mark) => mark === state.streak)) {
      events.push({ type: "line", count: state.streak });
    }
  } else {
    events.push({ type: "golden", ...at });
  }
  score(state, PICKUP_POINTS[pickup.kind], events);
}

function score(state: RunState, points: number, events: RunEvent[]): void {
  const before = state.points;
  const most =
    state.steered < STEER_FOR_STARS
      ? STAR_MARKS[1] - 1
      : Number.POSITIVE_INFINITY;
  state.points = Math.min(before + points, Math.max(before, most));
  STAR_MARKS.forEach((mark, i) => {
    if (before < mark && state.points >= mark) {
      events.push({ type: "starReached", star: (i + 1) as Stars });
    }
  });
}

function movePulled(state: RunState, events: RunEvent[]): void {
  const reach = PULL_SPEED * FIXED_DT;
  state.pulled = state.pulled.filter((p) => {
    const dx = state.x - p.x;
    const dd = state.distance - p.distance;
    const gap = Math.hypot(dx, dd);
    if (gap > reach + 0.3) {
      p.x += (dx / gap) * reach;
      p.distance += (dd / gap) * reach;
      return true;
    }
    collect(state, state.course.pickups[p.id] as Pickup, events);
    return false;
  });
}

function takePickups(
  state: RunState,
  previous: number,
  events: RunEvent[],
): void {
  const { pickups } = state.course;
  const behind = state.distance - MAGNET_RADIUS;
  for (let i = state.cursor; i < pickups.length; i++) {
    const p = pickups[i] as Pickup;
    if (p.distance > state.distance + MAGNET_RADIUS) break;
    const flying =
      state.pulled.length > 0 && state.pulled.some((q) => q.id === p.id);
    if (!state.collected[p.id] && !flying) {
      const reach = PICKUP_REACH[p.kind];
      const ahead = p.distance - state.distance;
      // Every step from nose to tail counts, so one can swipe into it.
      const touching =
        Math.abs(ahead) <= reach.along &&
        Math.abs(p.x - state.x) <= reach.side &&
        Math.abs((p.h ?? 0) - heightAt(state, state.distance)) <= reach.height;
      if (touching) {
        collect(state, p, events);
      } else if (
        state.magnetLeft > 0 &&
        p.kind !== "magnet" &&
        Math.hypot(p.x - state.x, ahead) <= MAGNET_RADIUS
      ) {
        state.pulled.push({ id: p.id, x: p.x, distance: p.distance });
      } else if (
        p.kind === "acorn" &&
        ahead < -reach.along &&
        p.distance + reach.along >= previous
      ) {
        // Missed only now that it has wholly passed.
        state.streak = 0;
      }
    }
    if (i === state.cursor && p.distance < behind) state.cursor += 1;
  }
}

function bump(
  state: RunState,
  kind: BumpKind,
  x: number,
  distance: number,
  events: RunEvent[],
): void {
  state.bumpLeft = BUMP_SECONDS;
  state.immuneLeft = BUMP_IMMUNE_SECONDS;
  state.streak = 0;
  events.push({ type: "bump", kind, x, distance });
}

function checkBump(state: RunState, events: RunEvent[]): void {
  // Nothing is in the way up in the air.
  if (state.immuneLeft > 0 || state.leapFrom !== null) return;
  const hit = (x: number, distance: number, width: number, depth: number) =>
    Math.abs(distance - state.distance) < depth / 2 &&
    Math.abs(x - state.x) < width / 2 + BUMP_REACH;
  for (const o of state.course.obstacles) {
    if (hit(o.x, o.distance, o.width, obstacleDepth(o))) {
      bump(state, o.kind, o.x, o.distance, events);
      return;
    }
  }
  state.cones.forEach((c, i) => {
    const { x } = state.course.cones[i] as { x: number };
    if (
      c.phase === "rolling" &&
      state.immuneLeft <= 0 &&
      hit(x, c.distance, CONE_WIDTH, CONE_DEPTH)
    ) {
      bump(state, "cone", x, c.distance, events);
    }
  });
}

/** Swept along: the current moves the critter and its goal, not the thumb. */
function ride(state: RunState, events: RunEvent[]): void {
  const { currents } = state.course;
  const now = currents.findIndex((c) => inCurrent(c, state.x, state.distance));
  if (now >= 0 && now !== state.current)
    events.push({ type: "current", id: now });
  state.current = now;
  const change = FLOW_RATE * FIXED_DT;
  state.flow = Math.min(
    1,
    Math.max(0, state.flow + (now >= 0 ? change : -change)),
  );
  const c = currents[now];
  if (!c) return;
  const ahead = state.distance + state.speed * FIXED_DT;
  const drift = currentX(c, ahead) - currentX(c, state.distance);
  state.x = clamp(state.x + drift, CRITTER_LIMIT);
  state.targetX = clamp(state.targetX + drift, CRITTER_LIMIT);
}

function leap(state: RunState, previous: number, events: RunEvent[]): void {
  if (
    state.leapFrom !== null &&
    state.distance >= state.leapFrom + LEAP_LENGTH
  ) {
    state.leapFrom = null;
    events.push({ type: "land" });
  }
  if (state.leapFrom !== null) return;
  state.course.pads.forEach((p, id) => {
    const crossed = p.distance > previous && p.distance <= state.distance;
    if (!crossed || Math.abs(p.x - state.x) > PAD_WIDTH / 2 + BUMP_REACH)
      return;
    state.leapFrom = p.distance;
    // A spring throws a wobbling critter just as well.
    state.bumpLeft = 0;
    events.push({ type: "leap", id });
  });
}

function rollCones(state: RunState, events: RunEvent[]): void {
  state.cones.forEach((c, id) => {
    const meet = (state.course.cones[id] as { distance: number }).distance;
    c.time += FIXED_DT;
    if (
      c.phase === "waiting" &&
      state.distance >= meet - coneTrigger(state.course.speed)
    ) {
      c.phase = "warning";
      c.time = 0;
      events.push({ type: "coneWarning", id });
    } else if (c.phase === "warning" && c.time >= CONE_WARN_SECONDS - 1e-9) {
      c.phase = "rolling";
      c.time = 0;
      events.push({ type: "coneRolls", id });
    } else if (c.phase === "rolling") {
      c.distance -= CONE_SPEED * FIXED_DT;
      if (!c.past && c.distance < state.distance) {
        c.past = true;
        events.push({ type: "conePast", id });
      }
      if (c.distance <= meet - LANE_BELOW) {
        c.phase = "gone";
        c.time = 0;
      }
    }
  });
}

function flyRings(state: RunState, previous: number, events: RunEvent[]): void {
  state.course.rings.forEach((r, id) => {
    if (r.distance <= previous || r.distance > state.distance) return;
    if (r.place === 0) state.ringChain = 0;
    if (Math.abs(r.x - state.x) > RING_REACH) {
      state.ringChain = 0;
      return;
    }
    state.ringChain += 1;
    const chain = state.ringChain;
    const worth = ringWorth(chain);
    events.push({
      type: "ring",
      id,
      chain,
      worth,
      full: chain === RINGS_PER_ROW,
      x: r.x,
      distance: r.distance,
    });
    score(state, worth, events);
  });
}

function tick(state: RunState, events: RunEvent[]): void {
  state.time += FIXED_DT;
  state.immuneLeft = Math.max(0, state.immuneLeft - FIXED_DT);
  state.bumpLeft = Math.max(0, state.bumpLeft - FIXED_DT);
  state.speed =
    (state.bumpLeft > 0 ? 0.5 : 1) *
    state.course.speed *
    (1 + CURRENT_BOOST * state.flow);
  moveSideways(state);
  ride(state, events);
  const previous = state.distance;
  state.distance = Math.min(
    state.course.length,
    previous + state.speed * FIXED_DT,
  );
  if (state.magnetLeft > 0) {
    state.magnetLeft = Math.max(0, state.magnetLeft - FIXED_DT);
    // Snap the last float crumb so the magnet lasts a whole number of steps.
    if (state.magnetLeft < 1e-9) {
      state.magnetLeft = 0;
      events.push({ type: "magnetEnd" });
    }
  }
  // Pads first, so the first acorn of an arc finds the critter in the air.
  leap(state, previous, events);
  takePickups(state, previous, events);
  movePulled(state, events);
  flyRings(state, previous, events);
  rollCones(state, events);
  checkBump(state, events);
  if (state.distance >= state.course.length) {
    state.finished = true;
    state.speed = 0;
    const stars = starsFor(state.points);
    if (state.points < STAR_MARKS[0]) {
      events.push({ type: "starReached", star: 1 });
    }
    events.push({ type: "finish", points: state.points, stars });
  }
}

function advance(state: RunState, dt: number, step: () => void): void {
  state.pending += Math.max(0, dt);
  while (state.pending > FIXED_DT - 1e-9 && !state.finished) {
    state.pending = Math.max(0, state.pending - FIXED_DT);
    step();
  }
}

/**
 * Advances the run by dt seconds in fixed 60 Hz steps, changing `state` in
 * place. `steer` is the wanted sideways movement in metres since the last call.
 */
export function stepRun(
  state: RunState,
  steer: number,
  dt: number,
): RunEvent[] {
  const events: RunEvent[] = [];
  if (state.finished) return events;
  aim(state, steer, true);
  advance(state, dt, () => tick(state, events));
  return events;
}

/** Steering without moving forward, for the countdown. */
export function steerRun(state: RunState, steer: number, dt: number): void {
  if (state.finished) return;
  aim(state, steer, false);
  advance(state, dt, () => moveSideways(state));
}
