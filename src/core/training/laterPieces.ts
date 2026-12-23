/**
 * What the later cups add (docs/design/10_release_quality.md, R2): each
 * terrain borrows a second twist from another one, in its own dress, then
 * chains and combines them. `from` is the cup, from 0, where a piece first
 * turns up; the ones from cup 1 show the borrowed twist at its simplest.
 */
import type { Terrain } from "../types";
import { bush, line, log, type Piece, piece, ROWS } from "./pieces";
import { cones, hop, rings, stream, streamRings } from "./twistPieces";
import { leapHeight } from "./twists";

/** Two leaps in a row, off the second pad the moment the first ends. */
function hopTwice(
  id: string,
  from: number,
  xs: number[],
  special: [number, number],
  parts: Partial<Piece>,
): Piece {
  const pads = [1, 6].map((row) => ({
    x: xs[row] as number,
    distance: (ROWS[row] as number) - 1.4,
  }));
  const acorns = line(...xs).map((a) => {
    const h = Math.max(...pads.map((p) => leapHeight(a.distance - p.distance)));
    return h > 0 ? { ...a, h } : a;
  });
  return { ...piece(id, acorns, special), pads, from, ...parts };
}

/** A golden acorn at the top of a leap that is hard to miss. */
function goldHop(id: string, x: number, parts: Partial<Piece>): Piece {
  const pad = { x, distance: 9 };
  return {
    ...piece(id, [], [-x || 2.6, 25]),
    pads: [pad],
    golden: [{ x, distance: 16, h: leapHeight(7) }],
    from: 1,
    ...parts,
  };
}

const later = (from: number, p: Piece): Piece => ({ ...p, from });

/** The one golden acorn of a piece, instead of what it had. */
const prize = (from: number, x: number, distance: number, p: Piece): Piece => ({
  ...p,
  from,
  acorns: [],
  golden: [{ x, distance }],
});

const NONE: number[] = [];

export const LATER_TWISTS: Record<Terrain, readonly Piece[]> = {
  run: [
    // Balls that roll at you, and leaps over them.
    later(
      1,
      cones(
        "ball-aside",
        [0.8, 2.6, 2.2, 0, -2.2, -1.6, -0.6, -2.4, -2, 0.2],
        [[1.6, 18]],
        [3.4, 27],
      ),
    ),
    hopTwice(
      "hop-twice",
      2,
      [0.4, 0.8, 2.4, 0.4, -1.8, -2.2, -0.6, 1.6, 2.4, 0.2],
      [-3, 2],
      { obstacles: [log(0.9, 10.4, 3), log(-0.9, 24, 3)] },
    ),
    later(
      3,
      {
        ...hop(
          "hop-ball",
          [0.4, -1.2, -1.4, -1.4, 0.2, 1.8, 2.2, 0.4, -1.4, -2.2],
          3,
          [2.4, 8],
        ),
        cones: [{ x: -1.4, distance: 16 }],
      },
    ),
    later(
      4,
      cones(
        "ball-weave",
        [-1.8, 0.4, 1, 2.6, 0.4, -1.8, -2.4, -0.6, -2.4, -0.2],
        [
          [-1.6, 8],
          [1.6, 21.6],
        ],
        [3.4, 28.6],
        bush(3, 9),
      ),
    ),
    hopTwice(
      "hop-parade",
      5,
      [1, 1.4, -0.4, -2, -0.6, 1.2, 0.2, -1.6, -2.2, -0.4],
      [-2.8, 2],
      {
        obstacles: [log(1.3, 8.4, 3), bush(-1.1, 26)],
        cones: [{ x: 0.9, distance: 13 }],
      },
    ),
  ],
  swim: [
    // Fountains that throw a swimmer up in the air.
    later(
      1,
      hop(
        "fountain",
        [0.6, -1, -1.4, -1.2, -1.2, -1.2, -1.2, -1, 1.2, 2.4],
        3,
        [3, 5],
        log(-1.2, 14.4, 3),
        bush(-1.2, 18.6),
      ),
    ),
    later(
      2,
      stream(
        "stream-long",
        [1.4, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [
          { x: 1.6, distance: 3, length: 8.6, shift: -3 },
          { x: -1.4, distance: 11.6, length: 8.6, shift: 3 },
          { x: 1.6, distance: 20.2, length: 8.6, shift: -3 },
        ],
        [3, 10.4],
        bush(3, 19),
      ),
    ),
    later(3, {
      ...hop(
        "stream-fountain",
        [1.8, 1.5, 0.2, -1.1, -1.5, 0.2, 2, 0.8, -1, -2.4],
        4,
        [2.8, 5],
        bush(-1.5, 16.6),
        log(-1.3, 21, 3),
      ),
      currents: [{ x: 1.8, distance: 2, length: 8.4, shift: -3.3 }],
    }),
    later(
      4,
      stream(
        "stream-gates",
        [0.4, 1.2, 0, 0, 0, 0, 0, 0, 0, -0.6],
        [
          { x: 1.8, distance: 6, length: 10, shift: -3.6 },
          { x: -1.8, distance: 16, length: 9, shift: 3 },
        ],
        [-3, 4],
        bush(-1.6, 7.6),
        bush(1.8, 15.6),
        bush(-2.4, 22.4),
      ),
    ),
    hopTwice(
      "fountain-twice",
      5,
      [0.4, -1, -2.4, -0.8, 1, 2, 0.4, -1.4, -2.2, -0.4],
      [3, 2],
      {
        obstacles: [bush(-1, 9), log(-0.9, 13, 3), log(1, 22, 3), bush(1, 26)],
      },
    ),
  ],
  climb: [
    // Springy mushrooms that bounce a climber up over what is in the way.
    later(
      1,
      hop(
        "spring",
        [-0.6, 1, 1.4, 1.2, 1.2, 1.2, 1.2, 1, -1.2, -2.4],
        3,
        [-3, 5],
        log(1.2, 14.4, 3),
        log(1.2, 18.6, 3),
      ),
    ),
    later(
      2,
      cones(
        "cone-three",
        [0, 1.6, 2.2, 1, -0.8, -2.2, -1, 0.8, 1.4, 0],
        [
          [-2.6, 7],
          [2.4, 13],
          [-2.6, 20.6],
        ],
        [3, 26],
      ),
    ),
    later(3, {
      ...hop(
        "spring-cone",
        [-0.4, 1.2, 1.4, 1.4, -0.4, -2, -0.6, 1.2, 2.2, 0.4],
        3,
        [-2.4, 8],
      ),
      cones: [{ x: 1.4, distance: 16 }],
    }),
    later(
      4,
      cones(
        "cone-alley",
        [2.2, 0.6, 0, 0, 0, -1.8, -2.6, -1, -0.4, 1.6],
        [
          [-2.6, 9],
          [2.6, 9],
          [1.2, 22.5],
        ],
        [3.4, 15.4],
      ),
    ),
    hopTwice(
      "spring-twice",
      5,
      [0.4, -1.2, -2.2, -0.6, 1, 2.2, 0.6, -1, -2.2, -0.6],
      [2.8, 2],
      {
        obstacles: [log(-1.2, 9, 3), bush(1.3, 26)],
        cones: [{ x: -0.7, distance: 13 }],
      },
    ),
  ],
  fly: [
    // Winds that carry a flyer along.
    later(
      1,
      stream(
        "wind-across",
        [0.8, -1.2, -1.8, 0, 0, 0, 0, 1.8, -0.4, -2.2],
        [{ x: -1.8, distance: 7, length: 14, shift: 3.6 }],
        [3, 8],
      ),
    ),
    later(
      2,
      rings(
        "rings-slalom",
        [-1.2, 1.6, -1.6, 1.6],
        [-3, 7.4],
        bush(1.6, 4),
        bush(-1.2, 11),
        bush(1.2, 18.5),
      ),
    ),
    later(
      3,
      streamRings(
        "wind-rings",
        [{ x: -1.8, distance: 10, length: 18, shift: 3.6 }],
        [3, 6],
        bush(-1.2, 7),
      ),
    ),
    later(
      4,
      stream(
        "wind-bend",
        [0.4, 0, 0, 0, 0, 0.4, 0, 0, 0, 0],
        [
          { x: 2, distance: 3.6, length: 9.8, shift: -4 },
          { x: 2, distance: 18, length: 10.4, shift: -4 },
        ],
        [-3, 6],
        log(2.2, 13.4, 2.4),
        bush(-2.2, 20),
      ),
    ),
    later(
      5,
      streamRings(
        "wind-dance",
        [
          { x: 1.8, distance: 9, length: 9, shift: -3.6 },
          { x: 1.8, distance: 21, length: 8, shift: -3.6 },
        ],
        [3, 5],
        bush(2.4, 17.4),
        log(-2.4, 23.4, 2.4),
      ),
    ),
  ],
};

/** The ones with a golden acorn as their prize, worth 5 points each. */
export const GOLD_PIECES: Record<Terrain, readonly Piece[]> = {
  run: [
    goldHop("gold-hop", 1, { obstacles: [log(1, 14, 3), log(1, 18.6, 3)] }),
    prize(
      3,
      1.4,
      15.4,
      cones(
        "gold-balls",
        NONE,
        [
          [-1.8, 9],
          [-0.8, 22.5],
        ],
        [-3, 16],
        bush(3, 9),
      ),
    ),
  ],
  swim: [
    goldHop("gold-fountain", 1, {
      obstacles: [bush(1.4, 14), bush(0.6, 18.6)],
    }),
    prize(
      3,
      -1.6,
      22,
      stream(
        "gold-stream",
        NONE,
        [{ x: 1.6, distance: 5, length: 17, shift: -3.2 }],
        [2.8, 24],
        bush(-1.8, 9),
        bush(1.6, 17.6),
      ),
    ),
  ],
  climb: [
    goldHop("gold-spring", 1, { obstacles: [log(1, 14, 3), log(1, 18.6, 3)] }),
    prize(
      3,
      -1.4,
      15.4,
      cones(
        "gold-cones",
        NONE,
        [
          [1.8, 9],
          [0.8, 22.5],
        ],
        [3, 16],
        bush(-3, 9),
      ),
    ),
  ],
  fly: [
    prize(
      1,
      1.4,
      18.4,
      stream(
        "gold-wind",
        NONE,
        [{ x: -1.4, distance: 5, length: 13, shift: 2.8 }],
        [-2.8, 22],
        log(-1.6, 18.4),
      ),
    ),
    prize(
      3,
      0,
      16,
      piece(
        "gold-gap",
        [],
        [-3, 8],
        bush(-2.5, 16),
        bush(2.5, 16),
        log(0, 7, 2),
      ),
    ),
  ],
};
