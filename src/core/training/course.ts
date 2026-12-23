import { createRng, hashSeed, type Rng } from "../rng";
import type { Terrain } from "../types";
import {
  type CourseOptions,
  type Growth,
  growthAt,
  type Lesson,
  type SpecialRun,
} from "./growth";
import { GOLD_PIECES, LATER_TWISTS } from "./laterPieces";
import {
  LATER_PIECES,
  mirrorPiece,
  type Obstacle,
  PIECE_LENGTH,
  PIECES,
  type Piece,
  type Point,
} from "./pieces";
import { TWIST_PIECES } from "./twistPieces";
import type { Cone, Current, HopPad, Ring } from "./twists";

export const LEAD_IN = 20;
export const RUN_OUT = 10;
/** Metres a second in the first cup. */
export const RUN_SPEED = 10;

export type PickupKind = "acorn" | "golden" | "magnet";

export const PICKUP_POINTS: Record<PickupKind, number> = {
  acorn: 1,
  golden: 5,
  magnet: 0,
};

export interface Pickup extends Point {
  /** Index in `Course.pickups`. */
  id: number;
  kind: PickupKind;
  /** Metres above the usual height, for an acorn in the arc of a leap. */
  h?: number;
  /** Off the easy line: a loose golden acorn or the magnet. */
  loose?: true;
}

export interface Course {
  /** The pieces used, in order. */
  pieces: { id: string; mirrored: boolean }[];
  /** Sorted by distance from the start. */
  pickups: Pickup[];
  /** Sorted by distance from the start. */
  obstacles: Obstacle[];
  /** The twists: in the first cup only the terrain's own. Sorted as well. */
  pads: HopPad[];
  currents: Current[];
  cones: Cone[];
  rings: Ring[];
  length: number;
  /** Metres a second of a critter that nothing slows or carries. */
  speed: number;
  /** Seconds a magnet lasts. */
  magnet: number;
  special: SpecialRun | null;
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const left = [...items];
  const out: T[] = [];
  while (left.length > 0) {
    out.push(...left.splice(Math.floor(rng.next() * left.length), 1));
  }
  return out;
}

/** Piece numbers from 0 that get a twist, one from each: early, middle, late. */
const FIRST_SLOTS: readonly (readonly number[])[] = [
  [1, 2],
  [4, 5],
  [6, 7, 8],
];
/** Pieces with 10 points in every course; the golden ones come on top. */
const FULL_PIECES = 9;
/** Acorn pieces of a Golden Rush in which a golden acorn takes five places. */
const RUSH_PIECES = 5;
/** The rows that keep their acorn there, and the row of the golden one. */
const RUSH_KEEPS = [0, 1, 2, 8, 9];
const RUSH_ROW = 5;

/** Where the golden pieces, the twists and the loose specials go. */
interface Plan {
  count: number;
  gold: readonly number[];
  twists: readonly number[];
  specials: ReadonlyMap<number, PickupKind>;
  /** The piece with a second magnet, right at the start of its line. */
  gift: number | null;
}

function planCourse(
  { gold, twists, magnets }: Growth,
  pick: <T>(list: readonly T[]) => T,
): Plan {
  // Golden acorns in the 5th or 6th piece and near the end. In later cups the
  // last one, then both, become the prize of a piece of their own.
  const count = FULL_PIECES + gold;
  const prizes =
    gold === 0
      ? []
      : gold === 1
        ? [pick([7, 8])]
        : [pick([4, 5]), pick([8, 9])];
  const free = Array.from({ length: count - 1 }, (_, i) => i + 1).filter(
    (i) => !prizes.includes(i),
  );
  const slots =
    gold === 0
      ? FIRST_SLOTS
      : Array.from({ length: twists }, (_, i) =>
          free.slice(
            Math.round((i * free.length) / twists),
            Math.round(((i + 1) * free.length) / twists),
          ),
        );
  const chosen = slots.map((s) => pick(s));
  // The magnet lies early, but is not wasted on a twist.
  const early = free.filter((i) => i <= (gold === 0 ? 3 : 5));
  const specials = new Map<number, PickupKind>([
    [pick(early.filter((i) => !chosen.includes(i))), "magnet"],
  ]);
  const loose = [
    [4, 5],
    [7, 8],
  ].slice(0, 2 - gold);
  for (const list of loose)
    specials.set(
      pick(list.filter((i) => free.includes(i) && !specials.has(i))),
      "golden",
    );
  let gift: number | null = null;
  if (magnets > 1) {
    const late = free.filter(
      (i) => i >= count - 4 && !chosen.includes(i) && !specials.has(i),
    );
    if (late.length > 0) gift = pick(late);
  }
  return { gift, count, gold: prizes, twists: chosen, specials };
}

/** The twist pieces of a course, in order. */
function chooseTwists(
  terrain: Terrain,
  level: number,
  count: number,
  lesson: Lesson | null,
  rng: Rng,
): Piece[] {
  const later = LATER_TWISTS[terrain].filter((p) => (p.from ?? 0) <= level);
  const chosen = shuffle([...TWIST_PIECES[terrain], ...later], rng);
  const toFront = (p: Piece | undefined) => {
    if (!p) return;
    chosen.splice(chosen.indexOf(p), 1);
    chosen.unshift(p);
  };
  // What is new in this cup turns up in every course of it, but not first.
  const newest = later[later.length - 1];
  if (newest) {
    toFront(newest);
    const list = shuffle(chosen.splice(0, count), rng);
    chosen.unshift(...list);
  }
  if (lesson === "own") toFront(TWIST_PIECES[terrain][0]);
  if (lesson === "borrowed") toFront(later[0]);
  return chosen;
}

/** Five acorns and a golden one, for the ten acorns of a piece. */
function gild(p: Piece): Piece {
  const { x, distance } = p.acorns[RUSH_ROW] as Point;
  return {
    ...p,
    acorns: p.acorns.filter((_, i) => RUSH_KEEPS.includes(i)),
    golden: [{ x, distance }],
  };
}

/**
 * A course from a seed, for the highest open cup (`level`). In a `lesson`, for
 * someone who has not met a twist of this terrain, it comes in its simplest
 * form first.
 */
export function buildCourse(
  seed: number,
  terrain: Terrain,
  { level = 0, special = null, lesson = null }: CourseOptions = {},
): Course {
  const rng = createRng(hashSeed(seed, 0, "training-course"));
  const pick = <T>(list: readonly T[]): T =>
    list[Math.floor(rng.next() * list.length)] as T;
  const growth = growthAt(level);
  const open = shuffle(
    PIECES.filter((p) => p.obstacles.length === 0),
    rng,
  );
  const first = open[0] as Piece;
  const plain = shuffle(
    PIECES.filter((p) => p !== first),
    rng,
  );
  const twisted = chooseTwists(terrain, level, growth.twists, lesson, rng);
  const golds = shuffle(
    GOLD_PIECES[terrain].filter((p) => (p.from ?? 0) <= level),
    rng,
  );
  const plan = planCourse(growth, pick);
  // The dark and the friend are enough to look at without the busiest pieces.
  const dense = Math.max(0, growth.dense - (special ? 1 : 0));
  const busy = shuffle(
    LATER_PIECES.filter((p) => (p.from ?? 0) <= level),
    rng,
  ).slice(0, dense);
  const others = shuffle(
    [
      ...busy,
      ...plain.splice(0, FULL_PIECES - 1 - plan.twists.length - busy.length),
    ],
    rng,
  );
  const sources = Array.from({ length: plan.count }, (_, i) => {
    if (i === 0) return first;
    if (plan.gold.includes(i)) return golds.shift() as Piece;
    return (plan.twists.includes(i) ? twisted : others).shift() as Piece;
  });
  if (special === "rush") {
    const flat = sources.flatMap((p, i) =>
      p.acorns.length > 0 && p.acorns.every((a) => !a.h) ? [i] : [],
    );
    for (const i of shuffle(flat, rng).slice(0, RUSH_PIECES))
      sources[i] = gild(sources[i] as Piece);
  }

  const course: Course = {
    pieces: [],
    pickups: [],
    obstacles: [],
    pads: [],
    currents: [],
    cones: [],
    rings: [],
    length: LEAD_IN + plan.count * PIECE_LENGTH + RUN_OUT,
    speed: RUN_SPEED * growth.speed,
    magnet: growth.magnet + (level > 0 && terrain === "climb" ? 1 : 0),
    special,
  };
  sources.forEach((source, index) => {
    const mirrored = rng.next() < 0.5;
    const p = mirrored ? mirrorPiece(source) : source;
    const start = LEAD_IN + index * PIECE_LENGTH;
    const place = <T extends Point>(point: T): T => ({
      ...point,
      distance: start + point.distance,
    });
    course.pieces.push({ id: p.id, mirrored });
    const add = (point: Point, kind: PickupKind) =>
      course.pickups.push({ ...place(point), id: 0, kind });
    for (const a of p.acorns) add(a, "acorn");
    for (const g of p.golden ?? []) add(g, "golden");
    const [begin] = p.acorns;
    if (index === plan.gift && begin)
      add({ x: begin.x, distance: begin.distance - 1.5 }, "magnet");
    const extra = plan.specials.get(index);
    if (extra) add({ ...p.special, loose: true } as Point, extra);
    course.obstacles.push(...p.obstacles.map(place));
    course.pads.push(...p.pads.map(place));
    course.currents.push(...p.currents.map(place));
    course.cones.push(...p.cones.map(place));
    course.rings.push(...p.rings.map(place));
  });
  course.pickups.sort((a, b) => a.distance - b.distance);
  course.pickups.forEach((p, i) => {
    p.id = i;
  });
  course.obstacles.sort((a, b) => a.distance - b.distance);
  return course;
}
