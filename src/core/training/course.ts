import { createRng, hashSeed, type Rng } from "../rng";
import {
  mirrorPiece,
  type Obstacle,
  PIECE_LENGTH,
  PIECES,
  type Piece,
  type Point,
} from "./pieces";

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
}

export interface Course {
  /** The pieces used, in order. */
  pieces: { id: string; mirrored: boolean }[];
  /** Sorted by distance from the start. */
  pickups: Pickup[];
  /** Sorted by distance from the start. */
  obstacles: Obstacle[];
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

export function buildCourse(seed: number): Course {
  const rng = createRng(hashSeed(seed, 0, "training-course"));
  const open = shuffle(
    PIECES.filter((p) => p.obstacles.length === 0),
    rng,
  );
  const first = open[0] as Piece;
  const rest = shuffle(
    PIECES.filter((p) => p !== first),
    rng,
  ).slice(0, PIECE_COUNT - 1);

  // Piece numbers from 0: magnet in the 2nd to 4th, golden acorns in the 5th
  // or 6th and the 8th or 9th.
  const specials = new Map<number, PickupKind>([
    [1 + Math.floor(rng.next() * 3), "magnet"],
    [4 + Math.floor(rng.next() * 2), "golden"],
    [7 + Math.floor(rng.next() * 2), "golden"],
  ]);

  const course: Course = {
    pieces: [],
    pickups: [],
    obstacles: [],
    length: COURSE_LENGTH,
  };
  [first, ...rest].forEach((source, index) => {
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
  });
  course.pickups.sort((a, b) => a.distance - b.distance);
  course.pickups.forEach((p, i) => {
    p.id = i;
  });
  course.obstacles.sort((a, b) => a.distance - b.distance);
  return course;
}
