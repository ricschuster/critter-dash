import { createRng, hashSeed, type Rng } from "../rng";
import type { Terrain } from "../types";
import {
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
export const PIECE_COUNT = 9;
export const COURSE_LENGTH = LEAD_IN + PIECE_COUNT * PIECE_LENGTH + RUN_OUT;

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
}

export interface Course {
  /** The pieces used, in order. */
  pieces: { id: string; mirrored: boolean }[];
  /** Sorted by distance from the start. */
  pickups: Pickup[];
  /** Sorted by distance from the start. */
  obstacles: Obstacle[];
  /** The twist of the terrain; the other lists stay empty. Sorted as well. */
  pads: HopPad[];
  currents: Current[];
  cones: Cone[];
  rings: Ring[];
  length: number;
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
const TWIST_SLOTS = [
  [1, 2],
  [4, 5],
  [6, 7, 8],
] as const;

/**
 * A course from a seed. In a `lesson`, for someone who has not met the twist of
 * this terrain, it comes in its simplest form first.
 */
export function buildCourse(
  seed: number,
  terrain: Terrain,
  lesson = false,
): Course {
  const rng = createRng(hashSeed(seed, 0, "training-course"));
  const pick = <T>(list: readonly T[]): T =>
    list[Math.floor(rng.next() * list.length)] as T;
  const open = shuffle(
    PIECES.filter((p) => p.obstacles.length === 0),
    rng,
  );
  const first = open[0] as Piece;
  const plain = shuffle(
    PIECES.filter((p) => p !== first),
    rng,
  );
  const twisted = shuffle([...TWIST_PIECES[terrain]], rng);
  if (lesson) {
    const simplest = TWIST_PIECES[terrain][0] as Piece;
    twisted.splice(twisted.indexOf(simplest), 1);
    twisted.unshift(simplest);
  }
  const slots = TWIST_SLOTS.map((s) => pick<number>(s));
  const sources = Array.from({ length: PIECE_COUNT }, (_, i) => {
    if (i === 0) return first;
    return (slots.includes(i) ? twisted : plain).shift() as Piece;
  });

  // Magnet in the 2nd to 4th piece, but not wasted on a twist; golden acorns
  // in the 5th or 6th and the 8th or 9th.
  const specials = new Map<number, PickupKind>([
    [pick([1, 2, 3].filter((i) => !slots.includes(i))), "magnet"],
    [pick([4, 5]), "golden"],
    [pick([7, 8]), "golden"],
  ]);

  const course: Course = {
    pieces: [],
    pickups: [],
    obstacles: [],
    pads: [],
    currents: [],
    cones: [],
    rings: [],
    length: COURSE_LENGTH,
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
    for (const a of p.acorns) {
      course.pickups.push({ ...place(a), id: 0, kind: "acorn" });
    }
    const special = specials.get(index);
    if (special) {
      course.pickups.push({ ...place(p.special), id: 0, kind: special });
    }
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
