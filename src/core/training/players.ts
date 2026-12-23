/** Simulated players, used only by tests and tuning. */
import { createRng, hashSeed } from "../rng";
import type { Course, Pickup } from "./course";
import {
  CRITTER_LIMIT,
  type Obstacle,
  obstacleDepth,
  type Point,
} from "./pieces";
import { FIXED_DT, type RunState } from "./run";
import { CONE_WIDTH, LEAP_LENGTH } from "./twists";

export type PlayerKind = "idle" | "loose" | "decent" | "best";

/** Returns the steering to pass to `stepRun` for the next fixed step. */
export type Player = (state: RunState) => number;

interface Habit {
  /** Seconds between looks at the trail. */
  think: number;
  /** How far ahead the acorn aimed for is, at least. */
  ahead: number;
  /** Aiming error in metres, either way. */
  wobble: number;
  /** Chance that a look is wasted. */
  lapse: number;
  /** Sideways thumb speed in m/s. */
  speed: number;
  dodges: boolean;
}

const HABITS: Record<"loose" | "decent", Habit> = {
  loose: {
    think: 0.6,
    ahead: 3,
    wobble: 1,
    lapse: 0.2,
    speed: 4,
    dodges: false,
  },
  decent: {
    think: 0.15,
    ahead: 1.5,
    wobble: 0.5,
    lapse: 0.1,
    speed: 8,
    dodges: true,
  },
};

function casual(habit: Habit, seed: number, kind: string): Player {
  const rng = createRng(hashSeed(seed, 0, `training-${kind}`));
  let wait = 0;
  let goal = 0;
  return (state) => {
    wait -= FIXED_DT;
    if (wait <= 0) {
      wait = habit.think;
      if (rng.next() >= habit.lapse) {
        const next = nextGoal(state, habit.ahead);
        if (next) goal = next.x + (rng.next() * 2 - 1) * habit.wobble;
        if (habit.dodges) goal = dodge(state, goal);
      }
    }
    const reach = habit.speed * FIXED_DT;
    return Math.min(reach, Math.max(-reach, goal - state.targetX));
  };
}

/** The nearest thing worth going for; a pad comes just before its acorns. */
function nextGoal(state: RunState, ahead: number): Point | undefined {
  const { pickups, pads, rings } = state.course;
  const from = state.distance + ahead;
  let next: Point | undefined;
  for (const list of [pads, rings, pickups] as const) {
    const p = list.find((q) => q.distance > from);
    if (p && (!next || p.distance < next.distance)) next = p;
  }
  return next;
}

/** Lies under a leap that it is in, or is lined up for. */
function leaptOver(state: RunState, at: Point): boolean {
  return state.course.pads.some(
    (p) =>
      at.distance > p.distance &&
      at.distance < p.distance + LEAP_LENGTH &&
      (state.leapFrom === p.distance ||
        (p.distance > state.distance && Math.abs(p.x - state.x) < 1)),
  );
}

/** What is in the way close ahead: an obstacle, or a pinecone on its way. */
function inTheWay(state: RunState): { x: number; width: number } | undefined {
  // In a leap, only what lies beyond the landing counts.
  const from =
    state.leapFrom === null ? state.distance : state.leapFrom + LEAP_LENGTH;
  const coming = state.cones.findIndex(
    (c, i) =>
      (c.phase === "warning" || c.phase === "rolling") &&
      !c.past &&
      (state.course.cones[i] as Point).distance < state.distance + 14 &&
      !leaptOver(state, state.course.cones[i] as Point),
  );
  if (coming >= 0) {
    return { x: (state.course.cones[coming] as Point).x, width: CONE_WIDTH };
  }
  return state.course.obstacles.find(
    (b) =>
      b.distance + obstacleDepth(b) / 2 > from &&
      b.distance < state.distance + 6 &&
      // Leapt over, if all goes well.
      !state.course.pads.some(
        (p) =>
          p.distance > state.distance &&
          p.distance < b.distance &&
          Math.abs(p.x - state.x) < 1,
      ),
  );
}

/** Moves a goal beside anything in the way. */
function dodge(state: RunState, goal: number): number {
  const o = inTheWay(state);
  if (!o) return goal;
  const clear = o.width / 2 + 0.6;
  if (Math.abs(goal - o.x) >= clear) return goal;
  const side = goal >= o.x ? 1 : -1;
  const x = o.x + side * clear;
  return Math.abs(x) <= CRITTER_LIMIT ? x : o.x - side * clear;
}

const CELL = 0.2;
const SLICE = 0.5;
const HALF_CELLS = Math.round(CRITTER_LIMIT / CELL);
const CELLS = HALF_CELLS * 2 + 1;
/** Cells crossed per slice: 8 m/s sideways, inside the critter's 12. */
const STRIDE = 2;

/** The best x for every half metre of the course, by dynamic programming. */
function bestRoute(course: Course): Float64Array {
  const slices = Math.ceil(course.length / SLICE) + 1;
  const value = new Float64Array(slices * CELLS);
  const paint = (
    distance: number,
    x: number,
    halfWidth: number,
    worth: number,
  ) => {
    const s = Math.round(distance / SLICE);
    for (let c = 0; c < CELLS; c++) {
      if (Math.abs((c - HALF_CELLS) * CELL - x) <= halfWidth) {
        value[s * CELLS + c] = (value[s * CELLS + c] as number) + worth;
      }
    }
  };
  for (const p of course.pickups as Pickup[]) {
    paint(p.distance, p.x, 0.4, p.kind === "golden" ? 5 : 1);
  }
  // Always over the pads, for the acorns in the air.
  for (const p of course.pads) paint(p.distance, p.x, 0.6, 50);
  for (const r of course.rings) paint(r.distance, r.x, 0.7, 4);
  const leapt = (o: Point) =>
    course.pads.some(
      (p) => o.distance > p.distance && o.distance < p.distance + LEAP_LENGTH,
    );
  for (const c of course.cones) {
    if (leapt(c)) continue;
    for (let d = c.distance - 2.5; d <= c.distance + 2.5; d += SLICE) {
      paint(d, c.x, CONE_WIDTH / 2 + 0.4, -100);
    }
  }
  for (const o of course.obstacles as Obstacle[]) {
    if (leapt(o)) continue;
    const deep = obstacleDepth(o) / 2 + 0.25;
    for (let d = o.distance - deep; d <= o.distance + deep; d += SLICE) {
      paint(d, o.x, o.width / 2 + 0.4, -100);
    }
  }
  const next = new Int8Array(slices * CELLS);
  for (let s = slices - 2; s >= 0; s--) {
    for (let c = 0; c < CELLS; c++) {
      let best = Number.NEGATIVE_INFINITY;
      let move = 0;
      for (let m = -STRIDE; m <= STRIDE; m++) {
        const to = c + m;
        if (to < 0 || to >= CELLS) continue;
        // A tiny cost for moving keeps the line smooth.
        const v = (value[(s + 1) * CELLS + to] as number) - Math.abs(m) * 0.001;
        if (v > best) {
          best = v;
          move = m;
        }
      }
      value[s * CELLS + c] = (value[s * CELLS + c] as number) + best;
      next[s * CELLS + c] = move;
    }
  }
  const route = new Float64Array(slices);
  let cell = HALF_CELLS;
  for (let s = 0; s < slices; s++) {
    route[s] = (cell - HALF_CELLS) * CELL;
    cell += next[s * CELLS + cell] as number;
  }
  return route;
}

export function createPlayer(kind: PlayerKind, seed: number): Player {
  if (kind === "idle") return () => 0;
  if (kind !== "best") return casual(HABITS[kind], seed, kind);
  let route: Float64Array | null = null;
  return (state) => {
    route ??= bestRoute(state.course);
    const slice = Math.min(
      route.length - 1,
      Math.round((state.distance + 0.2) / SLICE),
    );
    return (route[slice] as number) - state.targetX;
  };
}
