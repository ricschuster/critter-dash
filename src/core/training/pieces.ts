/**
 * The hand-made course pieces shared by all four mini-games
 * (docs/design/05_training_mini_games.md). x is metres from the trail centre
 * (negative is left), distance is metres forward from the start of the piece.
 */

import {
  CONE_WIDTH,
  type Cone,
  type Current,
  currentX,
  type HopPad,
  inCurrent,
  LANE_ABOVE,
  LANE_BELOW,
  LEAP_LENGTH,
  PAD_WIDTH,
  RING_REACH,
  RINGS_PER_ROW,
  type Ring,
} from "./twists";

export const PIECE_LENGTH = 30;
export const TRAIL_WIDTH = 8;
export const ACORNS_PER_PIECE = 10;
export const MIN_OPEN = 3;
/** Obstacles in a piece: at the start, and in one from a later cup. */
export const MAX_OBSTACLES = 2;
export const MAX_LATER_OBSTACLES = 4;
/** How far past the end of its piece a leap may land, before anything there. */
export const LANDING_OVER = 2;
export const LOG_MAX_WIDTH = 3;
export const BUSH_WIDTH = 1.5;
/** How far the critter's centre can go from the trail centre. */
export const CRITTER_LIMIT = 3.6;

export type ObstacleKind = "log" | "bush";

export interface Point {
  x: number;
  distance: number;
}

export interface Obstacle extends Point {
  kind: ObstacleKind;
  /** Size across the trail. */
  width: number;
}

export interface Acorn extends Point {
  /** Metres above the usual height, for one in the arc of a leap. */
  h?: number;
}

export interface Piece {
  id: string;
  /** Cup number from 0 in which it first turns up; none means from the start. */
  from?: number;
  acorns: Acorn[];
  /** Golden acorns on the easy line; a piece with one has nothing else to get. */
  golden?: Acorn[];
  obstacles: Obstacle[];
  /** Where a golden acorn or magnet may go; off the easy line. */
  special: Point;
  /** The twists of twistPieces.ts; the shared pieces have none. */
  pads: HopPad[];
  currents: Current[];
  cones: Cone[];
  rings: Ring[];
}

/** Size of an obstacle along the trail. */
export function obstacleDepth(obstacle: Obstacle): number {
  return obstacle.kind === "log" ? 0.8 : BUSH_WIDTH;
}

// Acorns sit at these distances in every piece; only their x differs.
export const ROWS = [2, 4.8, 7.6, 10.4, 13.2, 16, 18.8, 21.6, 24.4, 27.2];

export function line(...xs: number[]): Point[] {
  return xs.map((x, i) => ({ x, distance: ROWS[i] ?? PIECE_LENGTH }));
}

export function log(x: number, distance: number, width = 2.6): Obstacle {
  return { kind: "log", x, distance, width };
}

export function bush(x: number, distance: number): Obstacle {
  return { kind: "bush", x, distance, width: BUSH_WIDTH };
}

export function piece(
  id: string,
  acorns: Point[],
  special: [number, number],
  ...obstacles: Obstacle[]
): Piece {
  return {
    id,
    acorns,
    obstacles,
    special: { x: special[0], distance: special[1] },
    pads: [],
    currents: [],
    cones: [],
    rings: [],
  };
}

export const PIECES: readonly Piece[] = [
  // Obstacle-free.
  piece(
    "straight",
    line(-1.6, -1.6, -1.6, -1.6, -1.6, -1.6, -1.6, -1.6, -1.6, -1.6),
    [-3.3, 14.6],
  ),
  piece(
    "gentle-s",
    line(0.4, 1.2, 1.9, 2.2, 1.7, 0.6, -0.8, -1.8, -2.2, -1.8),
    [3.5, 9],
  ),
  piece(
    "wide-arc",
    line(-0.6, -1.5, -2.2, -2.7, -2.9, -2.9, -2.7, -2.2, -1.5, -0.6),
    [-1.1, 14.6],
  ),
  // With obstacles.
  piece(
    "zigzag",
    line(-1.2, -2.1, -1.2, 0, 1.2, 2.1, 1.2, 0, -1.2, -2.1),
    [-3.4, 25.8],
    bush(1.4, 7),
    bush(-2, 19),
  ),
  piece(
    "swap-sides",
    line(2.2, 2.2, 2.2, 1.5, 0.4, -0.8, -1.8, -2.2, -2.2, -2.2),
    [1.7, 14.6],
    log(-2.5, 7),
    log(1.6, 22),
  ),
  piece(
    "two-lines",
    line(-2, -2, -2, -1.4, -0.4, 0.8, 1.8, 2, 2, 2),
    [-3.5, 6.2],
    log(0, 9, 2),
  ),
  piece(
    "curl-left",
    line(1, 0, -1.2, -2.2, -2.6, -2.6, -2.2, -1.2, 0, 1),
    [1, 9],
    log(0.2, 14.6, 1.8),
  ),
  piece(
    "bush-gap",
    line(2.4, 1.7, 0.9, 0.3, 0, -0.3, -0.9, -1.7, -2.3, -2.5),
    [-3.5, 23],
    bush(-2.3, 13.5),
    bush(2.3, 13.5),
  ),
  piece(
    "scatter",
    line(1.4, 2.4, 2.8, 1.8, 0.6, -0.9, -2, -2.6, -1.6, -0.8),
    [1.9, 14.6],
    bush(-0.6, 4.8),
    bush(1.5, 21.6),
  ),
  piece(
    "hook",
    line(-2.6, -2.4, -1.8, -0.9, 0.3, 1.4, 2.2, 2.6, 2.6, 2.4),
    [0.8, 20.2],
    log(2, 6),
  ),
  piece(
    "wiggle",
    line(1.6, 2.4, 1.6, 0.8, 1.6, 2.4, 1.6, 0.4, -1, -1.8),
    [-0.9, 11.8],
    bush(-0.4, 10.4),
  ),
  piece(
    "side-step",
    line(-1, -1.8, -2.4, -2.4, -1.4, 0.2, 1.6, 2.4, 2, 1.2),
    [3, 17.4],
    log(0.9, 10.4, 2.4),
    bush(-2, 23),
  ),
];

const later = (from: number, p: Piece): Piece => ({ ...p, from });

/**
 * Shared pieces of later cups: more in the way and wider swings, never less
 * than 3 m open.
 */
export const LATER_PIECES: readonly Piece[] = [
  later(
    1,
    piece(
      "slalom",
      line(0, 2.2, 2.4, 0.2, -2.2, -2.4, 0, 2.2, 2.4, 0.2),
      [-3, 6.6],
      bush(0, 6.6),
      bush(0.4, 16),
      bush(-0.2, 24.4),
    ),
  ),
  later(
    1,
    piece(
      "log-swing",
      line(0.6, 2.6, 2, -0.6, -2.6, -2, 0.4, 2.6, 2, -0.6),
      [-3.4, 9.8],
      log(-2.4, 6, 3),
      log(2.4, 14.6, 3),
      log(-2.4, 23, 3),
    ),
  ),
  later(
    1,
    piece(
      "bush-gates",
      line(-0.8, -2.8, -2.2, 0.4, 2.4, 0, -2.2, 0.4, 2.6, 2),
      [-3, 13.2],
      bush(0.4, 6),
      bush(3, 6),
      bush(-0.4, 25),
      bush(-3, 25),
    ),
  ),
  later(
    2,
    piece(
      "log-weave",
      line(0.4, 2.6, 0.4, -2, -2.2, 0.2, 2.4, 1.6, -0.8, -2.6),
      [-3.4, 9],
      log(-2.5, 5),
      log(2.5, 12),
      log(-2.5, 19),
      log(2.5, 26),
    ),
  ),
];

export function mirrorPiece(source: Piece): Piece {
  const flip = <T extends Point>(p: T): T => ({ ...p, x: 0 - p.x });
  return {
    ...source,
    ...(source.golden && { golden: source.golden.map(flip) }),
    acorns: source.acorns.map(flip),
    obstacles: source.obstacles.map(flip),
    special: flip(source.special),
    pads: source.pads.map(flip),
    currents: source.currents.map((c) => ({ ...flip(c), shift: 0 - c.shift })),
    cones: source.cones.map(flip),
    rings: source.rings.map(flip),
  };
}

function inside(point: Point, obstacle: Obstacle, margin: number): boolean {
  return (
    Math.abs(point.x - obstacle.x) < obstacle.width / 2 + margin &&
    Math.abs(point.distance - obstacle.distance) <
      obstacleDepth(obstacle) / 2 + margin
  );
}

/** Something that blocks part of the trail between two distances. */
interface Block {
  x: number;
  width: number;
  from: number;
  to: number;
}

/** Obstacles, and the lanes of pinecones as if a cone were all along them. */
function blocksOf(p: Piece): Block[] {
  return [
    ...p.obstacles.map((o) => ({
      x: o.x,
      width: o.width,
      from: o.distance - obstacleDepth(o) / 2,
      to: o.distance + obstacleDepth(o) / 2,
    })),
    ...p.cones.map((c) => ({
      x: c.x,
      width: CONE_WIDTH,
      from: c.distance - LANE_BELOW,
      to: c.distance + LANE_ABOVE,
    })),
  ];
}

/** Widest free stretch of trail among blocks that lie side by side. */
function widestOpening(at: Block, all: Block[]): number {
  const beside = all
    .filter((o) => o.from < at.to + 1 && o.to > at.from - 1)
    .sort((a, b) => a.x - a.width / 2 - (b.x - b.width / 2));
  let edge = -TRAIL_WIDTH / 2;
  let widest = 0;
  for (const o of beside) {
    widest = Math.max(widest, o.x - o.width / 2 - edge);
    edge = Math.max(edge, o.x + o.width / 2);
  }
  return Math.max(widest, TRAIL_WIDTH / 2 - edge);
}

/** The rules of the twists. */
function validateTwists(p: Piece): string[] {
  const problems: string[] = [];
  const off = (from: number, to: number) => from < 0 || to > PIECE_LENGTH;
  const wide = (x: number, width: number) =>
    Math.abs(x) + width / 2 > TRAIL_WIDTH / 2;
  for (const pad of p.pads) {
    const landing = pad.distance + LEAP_LENGTH;
    if (off(pad.distance, landing - LANDING_OVER) || wide(pad.x, PAD_WIDTH)) {
      problems.push("leap off the piece");
    }
    if (p.special.distance > pad.distance && p.special.distance < landing) {
      problems.push("special spot under a leap");
    }
    if (p.obstacles.some((o) => inside(pad, o, 1))) {
      problems.push("hop pad at an obstacle");
    }
    const under = [...p.obstacles, ...p.cones, ...p.pads];
    if (!under.some((o) => o.distance > pad.distance)) {
      problems.push("nothing to leap over");
    }
  }
  for (const c of p.currents) {
    const end = c.distance + c.length;
    // The foam at its sides may touch the bank, its middle may not.
    if (
      off(c.distance, end) ||
      Math.max(Math.abs(c.x), Math.abs(c.x + c.shift)) > CRITTER_LIMIT - 0.9
    ) {
      problems.push("current off the piece");
    }
    // It never carries a critter into an obstacle, nor drops it before one.
    for (const o of p.obstacles) {
      for (let d = c.distance; d <= end + 4; d += 0.25) {
        if (
          Math.abs(d - o.distance) < obstacleDepth(o) / 2 &&
          Math.abs(currentX(c, d) - o.x) < o.width / 2 + 0.6
        ) {
          problems.push(`current into an obstacle at ${d}`);
        }
      }
      if (inCurrent(c, o.x, o.distance)) problems.push("obstacle in a current");
    }
  }
  for (const c of p.cones) {
    if (
      off(c.distance - LANE_BELOW, c.distance + LANE_ABOVE) ||
      wide(c.x, CONE_WIDTH)
    ) {
      problems.push("pinecone lane off the piece");
    }
    const meets = [...p.acorns, ...(p.golden ?? [])].some(
      (a) =>
        (a.h ?? 0) < 1.2 &&
        Math.abs(a.distance - c.distance) < 3 &&
        Math.abs(a.x - c.x) < CONE_WIDTH / 2 + 0.4,
    );
    if (meets) problems.push("acorn where the pinecone comes by");
  }
  for (const r of p.rings) {
    if (off(r.distance, r.distance) || Math.abs(r.x) > CRITTER_LIMIT - 1) {
      problems.push("ring off the piece");
    }
    if (p.obstacles.some((o) => inside(r, o, RING_REACH))) {
      problems.push("ring at an obstacle");
    }
  }
  return problems;
}

/** Every rule a piece must meet; returns the problems found (empty when fine). */
export function validatePiece(p: Piece): string[] {
  const problems: string[] = [];
  const half = TRAIL_WIDTH / 2;
  // A whole row of rings is worth as much as ten acorns, and a golden acorn
  // is all there is in its piece.
  const golden = p.golden ?? [];
  const acorns = p.rings.length + golden.length > 0 ? 0 : ACORNS_PER_PIECE;
  if (p.acorns.length !== acorns) {
    problems.push(`has ${p.acorns.length} acorns, not ${acorns}`);
  }
  if (p.rings.length > 0 && p.rings.length !== RINGS_PER_ROW) {
    problems.push(`has ${p.rings.length} rings, not ${RINGS_PER_ROW}`);
  }
  if (golden.length > 1) problems.push("has more than one golden acorn");
  if (p.obstacles.length > (p.from ? MAX_LATER_OBSTACLES : MAX_OBSTACLES))
    problems.push("has too many obstacles");
  for (const point of [...p.acorns, ...golden, p.special] as Acorn[]) {
    if (
      Math.abs(point.x) > CRITTER_LIMIT ||
      point.distance < 0 ||
      point.distance > PIECE_LENGTH
    ) {
      problems.push(`pickup off the trail at ${point.x}, ${point.distance}`);
    }
    const high = (point.h ?? 0) > 1.2;
    if (!high && p.obstacles.some((o) => inside(point, o, 0.25))) {
      problems.push(`pickup in an obstacle at ${point.x}, ${point.distance}`);
    }
  }
  for (const o of p.obstacles) {
    if (o.kind === "log" && o.width > LOG_MAX_WIDTH) {
      problems.push("log too wide");
    }
    if (o.kind === "bush" && o.width !== BUSH_WIDTH) {
      problems.push("bush is the wrong size");
    }
    const deep = obstacleDepth(o) / 2;
    if (
      Math.abs(o.x) + o.width / 2 > half ||
      o.distance - deep < 0 ||
      o.distance + deep > PIECE_LENGTH
    ) {
      problems.push(`obstacle off the piece at ${o.x}, ${o.distance}`);
    }
  }
  const blocks = blocksOf(p);
  for (const b of blocks) {
    if (widestOpening(b, blocks) < MIN_OPEN) {
      problems.push(`less than ${MIN_OPEN} m open at ${b.from}`);
    }
  }
  const onLine = [...p.acorns, ...golden, ...p.rings].some(
    (a) =>
      Math.abs(a.x - p.special.x) < 1.2 &&
      Math.abs(a.distance - p.special.distance) < 3,
  );
  if (onLine) problems.push("special spot is on the easy line");
  problems.push(...validateTwists(p));
  return problems;
}
