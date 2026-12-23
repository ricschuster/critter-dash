/**
 * Course pieces with a twist, four for each terrain; the first of each four is
 * the simplest and teaches it. Each is worth 10 points like any other piece.
 */
import type { Terrain } from "../types";
import {
  bush,
  line,
  log,
  type Obstacle,
  type Piece,
  piece,
  ROWS,
} from "./pieces";
import { type Current, currentX, leapHeight, RINGS_PER_ROW } from "./twists";

/** The pad lies just before the row of the first acorn in the air. */
export function hop(
  id: string,
  xs: number[],
  firstInAir: number,
  special: [number, number],
  ...obstacles: Obstacle[]
): Piece {
  const distance = (ROWS[firstInAir] as number) - 1.4;
  const acorns = line(...xs).map((a) => {
    const h = leapHeight(a.distance - distance);
    return h > 0 ? { ...a, h } : a;
  });
  return {
    ...piece(id, acorns, special, ...obstacles),
    pads: [{ x: xs[firstInAir] as number, distance }],
  };
}

/** Acorns inside a current lie along its middle, whatever `xs` says. */
export function stream(
  id: string,
  xs: number[],
  currents: Current[],
  special: [number, number],
  ...obstacles: Obstacle[]
): Piece {
  const acorns = line(...xs).map((a) => {
    const c = currents.find(
      (s) => a.distance >= s.distance && a.distance <= s.distance + s.length,
    );
    return c ? { ...a, x: currentX(c, a.distance) } : a;
  });
  return { ...piece(id, acorns, special, ...obstacles), currents };
}

export function cones(
  id: string,
  xs: number[],
  at: [number, number][],
  special: [number, number],
  ...obstacles: Obstacle[]
): Piece {
  return {
    ...piece(id, line(...xs), special, ...obstacles),
    cones: at.map(([x, distance]) => ({ x, distance })),
  };
}

const RING_ROWS = [3.5, 11, 18.5, 26];

export function rings(
  id: string,
  xs: number[],
  special: [number, number],
  ...obstacles: Obstacle[]
): Piece {
  return {
    ...piece(id, [], special, ...obstacles),
    rings: xs
      .slice(0, RINGS_PER_ROW)
      .map((x, place) => ({ x, distance: RING_ROWS[place] as number, place })),
  };
}

/** A row of rings along the middle of the currents that carry you to them. */
export function streamRings(
  id: string,
  currents: Current[],
  special: [number, number],
  ...obstacles: Obstacle[]
): Piece {
  const row = rings(id, [0, 0, 0, 0], special, ...obstacles);
  return {
    ...row,
    currents,
    rings: row.rings.map((r) => {
      const c = currents.find(
        (s) => r.distance >= s.distance && r.distance <= s.distance + s.length,
      );
      return c ? { ...r, x: currentX(c, r.distance) } : r;
    }),
  };
}

export const TWIST_PIECES: Record<Terrain, readonly Piece[]> = {
  run: [
    hop(
      "hop-straight",
      [1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2],
      3,
      [-2.6, 26],
      log(1.2, 14.2, 3),
      log(1.2, 18, 3),
    ),
    hop(
      "hop-across",
      [-0.8, -1.6, -2, -2, -1.7, -1.2, -0.7, -0.2, 0.6, 1.4],
      3,
      [2.6, 5],
      log(-1.6, 14, 2.8),
      log(-0.9, 18.4, 2.8),
    ),
    hop(
      "hop-early",
      [0.4, 1, 1.4, 1.8, 2, 2, 1.6, 0.8, -0.2, -1.2],
      1,
      [-2.2, 21],
      log(1.8, 10.4, 3),
    ),
    hop(
      "hop-late",
      [1, 0.2, -0.8, -1.4, -1.6, -1.6, -1.4, -1.2, -1, -0.8],
      4,
      [2.8, 8],
      bush(-1.5, 17.4),
      bush(-1.2, 21.6),
    ),
  ],
  swim: [
    stream(
      "stream-across",
      [1.6, 1.8, 1.8, 0, 0, 0, 0, -1.8, -1.8, -1.6],
      [{ x: 1.8, distance: 7, length: 14, shift: -3.6 }],
      [-3, 8],
    ),
    stream(
      "stream-rocks",
      [-0.4, -1.2, 0, 0, 0, 0, 0, 0, 2, 1.4],
      [{ x: -1.8, distance: 6, length: 16, shift: 3.8 }],
      [3.3, 6],
      bush(2.2, 10),
      bush(-1.8, 19),
    ),
    stream(
      "stream-bend",
      [0.6, 0, 0, 0, 0, 0.2, 0.2, 0, 0, 0],
      [
        { x: 0.6, distance: 3.6, length: 11, shift: -2.6 },
        { x: -0.2, distance: 17.4, length: 11, shift: 2.4 },
      ],
      [2.8, 14.6],
      log(-2.6, 20, 2),
    ),
    stream(
      "stream-back",
      [-1.8, -2.4, -2.2, 0, 0, 0, 0, 0, 0.6, -0.4],
      [{ x: -1.8, distance: 9, length: 14, shift: 3.2 }],
      [-2.4, 25],
      log(2, 11, 2.6),
    ),
  ],
  climb: [
    cones(
      "cone-aside",
      [-1.6, -1.6, -1.6, -1, 0.4, 1.4, 1.6, 1.6, 1, 0.2],
      [[-1.6, 18]],
      [-3.4, 27],
    ),
    cones(
      "cone-weave",
      [0, -1, -1.6, -1.6, -0.6, 0.8, 1.8, 2, 1.8, 1],
      [
        [1.6, 8],
        [-1.4, 21.5],
      ],
      [3.3, 14.6],
    ),
    cones(
      "cone-gate",
      [-1.8, -1.6, -0.6, 0, 0.2, 0.2, 0, -0.8, -1.8, -2.2],
      [[-2.4, 12]],
      [2.4, 5],
      log(2.9, 14, 2),
    ),
    cones(
      "cone-behind",
      [2, 2.2, 2, 1.8, 1.2, 0, -1.2, -1.4, -1.4, -1.2],
      [[-1.4, 9.5]],
      [-3.4, 3.4],
      bush(1.9, 22),
    ),
  ],
  fly: [
    rings("rings-straight", [1, 1, 1, 1], [-2, 14.6]),
    rings("rings-curve", [0.4, 1.8, 2.2, 1], [-0.6, 14.7], log(-1.8, 18.5)),
    rings("rings-swing", [1.4, -0.4, -1.8, -0.2], [1.6, 14.7], bush(2.2, 11)),
    rings("rings-side", [-0.6, -2, -1.6, 0.4], [1, 14.7], bush(1.4, 18.5)),
  ],
};
