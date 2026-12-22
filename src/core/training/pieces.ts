/**
 * The hand-made course pieces shared by all four mini-games
 * (docs/design/05_training_mini_games.md). x is metres from the trail centre
 * (negative is left), distance is metres forward from the start of the piece.
 */

export const PIECE_LENGTH = 30;
export const TRAIL_WIDTH = 8;
export const ACORNS_PER_PIECE = 10;
export const MIN_OPEN = 3;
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

export interface Piece {
  id: string;
  acorns: Point[];
  obstacles: Obstacle[];
  /** Where a golden acorn or magnet may go; off the easy line. */
  special: Point;
}

/** Size of an obstacle along the trail. */
export function obstacleDepth(obstacle: Obstacle): number {
  return obstacle.kind === "log" ? 0.8 : BUSH_WIDTH;
}

// Acorns sit at these distances in every piece; only their x differs.
const ROWS = [2, 4.8, 7.6, 10.4, 13.2, 16, 18.8, 21.6, 24.4, 27.2];

function line(...xs: number[]): Point[] {
  return xs.map((x, i) => ({ x, distance: ROWS[i] ?? PIECE_LENGTH }));
}

function log(x: number, distance: number, width = 2.6): Obstacle {
  return { kind: "log", x, distance, width };
}

function bush(x: number, distance: number): Obstacle {
  return { kind: "bush", x, distance, width: BUSH_WIDTH };
}

function piece(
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

export function mirrorPiece(source: Piece): Piece {
  const flip = <T extends Point>(p: T): T => ({ ...p, x: 0 - p.x });
  return {
    id: source.id,
    acorns: source.acorns.map(flip),
    obstacles: source.obstacles.map(flip),
    special: flip(source.special),
  };
}

function inside(point: Point, obstacle: Obstacle, margin: number): boolean {
  return (
    Math.abs(point.x - obstacle.x) < obstacle.width / 2 + margin &&
    Math.abs(point.distance - obstacle.distance) <
      obstacleDepth(obstacle) / 2 + margin
  );
}

/** Widest free stretch of trail among obstacles that sit side by side. */
function widestOpening(at: Obstacle, all: Obstacle[]): number {
  const beside = all
    .filter(
      (o) =>
        Math.abs(o.distance - at.distance) <
        (obstacleDepth(o) + obstacleDepth(at)) / 2 + 1,
    )
    .sort((a, b) => a.x - a.width / 2 - (b.x - b.width / 2));
  let edge = -TRAIL_WIDTH / 2;
  let widest = 0;
  for (const o of beside) {
    widest = Math.max(widest, o.x - o.width / 2 - edge);
    edge = Math.max(edge, o.x + o.width / 2);
  }
  return Math.max(widest, TRAIL_WIDTH / 2 - edge);
}

/** Every rule a piece must meet; returns the problems found (empty when fine). */
export function validatePiece(p: Piece): string[] {
  const problems: string[] = [];
  const half = TRAIL_WIDTH / 2;
  if (p.acorns.length !== ACORNS_PER_PIECE) {
    problems.push(`has ${p.acorns.length} acorns, not ${ACORNS_PER_PIECE}`);
  }
  if (p.obstacles.length > 2) problems.push("has more than two obstacles");
  for (const point of [...p.acorns, p.special]) {
    if (
      Math.abs(point.x) > CRITTER_LIMIT ||
      point.distance < 0 ||
      point.distance > PIECE_LENGTH
    ) {
      problems.push(`pickup off the trail at ${point.x}, ${point.distance}`);
    }
    if (p.obstacles.some((o) => inside(point, o, 0.25))) {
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
    if (widestOpening(o, p.obstacles) < MIN_OPEN) {
      problems.push(`less than ${MIN_OPEN} m open at ${o.distance}`);
    }
  }
  const onLine = p.acorns.some(
    (a) =>
      Math.abs(a.x - p.special.x) < 1.2 &&
      Math.abs(a.distance - p.special.distance) < 3,
  );
  if (onLine) problems.push("special spot is on the easy line");
  return problems;
}
