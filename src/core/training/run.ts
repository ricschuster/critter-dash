import { buildCourse, type Course, PICKUP_POINTS, type Pickup } from "./course";
import { CRITTER_LIMIT, type ObstacleKind, obstacleDepth } from "./pieces";
import { STAR_MARKS, type Stars, starsFor } from "./stars";

export const FIXED_DT = 1 / 60;
export const RUN_SPEED = 10;
export const SIDE_SPEED = 12;
export const BUMP_SECONDS = 0.8;
/** Time after a bump starts during which the critter cannot bump again. */
export const BUMP_IMMUNE_SECONDS = 1.5;
export const MAGNET_SECONDS = 5;
export const MAGNET_RADIUS = 4;
/** Sideways reach of the critter for picking things up. */
export const COLLECT_REACH = 0.7;
/** Sideways size of the critter for bumping, smaller so near misses pass. */
export const BUMP_REACH = 0.3;
const PULL_SPEED = 24;
/** Within reach of the edge the critter slows: speed is at most gap times this. */
const EDGE_EASE = 10;

export interface PulledPickup {
  id: number;
  x: number;
  distance: number;
}

export interface RunState {
  readonly course: Course;
  /** Sideways position, metres from the trail centre. */
  x: number;
  /** Where the steering wants the critter; x follows at a capped speed. */
  targetX: number;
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
  finished: boolean;
  /** Simulated seconds. */
  time: number;
  /** Time not yet simulated (less than one fixed step). */
  pending: number;
  /** First pickup not yet left behind. */
  cursor: number;
}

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
  | { type: "bump"; kind: ObstacleKind; x: number; distance: number }
  | { type: "starReached"; star: Stars }
  | { type: "finish"; points: number; stars: Stars };

export function createRun(seed: number): RunState {
  const course = buildCourse(seed);
  return {
    course,
    x: 0,
    targetX: 0,
    distance: 0,
    speed: RUN_SPEED,
    points: 0,
    streak: 0,
    magnetLeft: 0,
    bumpLeft: 0,
    immuneLeft: 0,
    collected: course.pickups.map(() => false),
    pulled: [],
    finished: false,
    time: 0,
    pending: 0,
    cursor: 0,
  };
}

const clamp = (v: number, limit: number) =>
  Math.min(limit, Math.max(-limit, v));

function aim(state: RunState, steer: number): void {
  const gain = state.bumpLeft > 0 ? 0.5 : 1;
  state.targetX = clamp(state.targetX + steer * gain, CRITTER_LIMIT);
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
    state.magnetLeft = MAGNET_SECONDS;
    events.push({ type: "magnetStart" });
    return;
  }
  if (pickup.kind === "acorn") {
    state.streak += 1;
    events.push({ type: "acorn", streak: state.streak, ...at });
  } else {
    events.push({ type: "golden", ...at });
  }
  const before = state.points;
  state.points += PICKUP_POINTS[pickup.kind];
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
      const crossed = p.distance > previous && p.distance <= state.distance;
      if (crossed && Math.abs(p.x - state.x) <= COLLECT_REACH) {
        collect(state, p, events);
      } else if (
        state.magnetLeft > 0 &&
        p.kind !== "magnet" &&
        Math.hypot(p.x - state.x, p.distance - state.distance) <= MAGNET_RADIUS
      ) {
        state.pulled.push({ id: p.id, x: p.x, distance: p.distance });
      } else if (crossed && p.kind === "acorn") {
        state.streak = 0;
      }
    }
    if (i === state.cursor && p.distance < behind) state.cursor += 1;
  }
}

function checkBump(state: RunState, events: RunEvent[]): void {
  if (state.immuneLeft > 0) return;
  for (const o of state.course.obstacles) {
    if (
      Math.abs(o.distance - state.distance) < obstacleDepth(o) / 2 &&
      Math.abs(o.x - state.x) < o.width / 2 + BUMP_REACH
    ) {
      state.bumpLeft = BUMP_SECONDS;
      state.immuneLeft = BUMP_IMMUNE_SECONDS;
      state.streak = 0;
      events.push({
        type: "bump",
        kind: o.kind,
        x: o.x,
        distance: o.distance,
      });
      return;
    }
  }
}

function tick(state: RunState, events: RunEvent[]): void {
  state.time += FIXED_DT;
  state.immuneLeft = Math.max(0, state.immuneLeft - FIXED_DT);
  state.bumpLeft = Math.max(0, state.bumpLeft - FIXED_DT);
  state.speed = state.bumpLeft > 0 ? RUN_SPEED / 2 : RUN_SPEED;
  moveSideways(state);
  const previous = state.distance;
  state.distance = Math.min(
    state.course.length,
    previous + state.speed * FIXED_DT,
  );
  if (state.magnetLeft > 0) {
    state.magnetLeft = Math.max(0, state.magnetLeft - FIXED_DT);
    // Snap the last float crumb so the magnet lasts exactly 300 steps.
    if (state.magnetLeft < 1e-9) {
      state.magnetLeft = 0;
      events.push({ type: "magnetEnd" });
    }
  }
  takePickups(state, previous, events);
  movePulled(state, events);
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
  aim(state, steer);
  advance(state, dt, () => tick(state, events));
  return events;
}

/** Steering without moving forward, for the countdown. */
export function steerRun(state: RunState, steer: number, dt: number): void {
  if (state.finished) return;
  aim(state, steer);
  advance(state, dt, () => moveSideways(state));
}
