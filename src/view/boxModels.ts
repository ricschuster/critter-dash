/**
 * The four kinds of box (docs/design/11_playtest_wishes.md, A), each a body
 * and a lid that comes off: a parcel with an acorn cap, a pink kitten, a blue
 * and gold chest, and a present with the sign of its festival on top.
 */
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { BoxKind } from "../core/boxKinds";
import type { FestivalId } from "../core/season";
import { Paint, SHAPES, type V3 } from "./paint";

/** The size of every body; a lid has its origin in the middle of the opening. */
export const BODY = { w: 2, h: 1.45 };
/** The lid sits this much over the body, so that they do not fight. */
export const LID_AT = BODY.h + 0.02;

export interface BoxPaint {
  body: Paint;
  lid: Paint;
}

type Pair = readonly [low: number, high: number];

const HALF = Math.PI / 2;
const block = new RoundedBoxGeometry(1, 1, 1, 5, 0.16);
const disc = new CylinderGeometry(1, 1, 1, 28).toNonIndexed();
const round = new SphereGeometry(1, 24, 14).toNonIndexed();
/** Half a barrel that lies along x, its flat side down. */
const barrel = new CylinderGeometry(1, 1, 1, 32, 1, false, 0, Math.PI)
  .rotateZ(HALF)
  .toNonIndexed();
const plank = new BoxGeometry(1, 1, 1).toNonIndexed();
const star = (() => {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.5 : 1;
    const a = HALF + (i / 10) * Math.PI * 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const made = new ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelSize: 0.08,
    bevelThickness: 0.12,
    bevelSegments: 2,
  });
  return made.index ? made.toNonIndexed() : made;
})();

/** A round-cornered body, open and full of light at the top. */
function parcel(wall: Pair, inside: number, ribbon?: Pair): Paint {
  const { w, h } = BODY;
  const paint = new Paint();
  paint.add(block, [0, h / 2, 0], [w, h, w], ...wall);
  if (ribbon) {
    // Ribbons round the four sides, just proud of the walls.
    const band = w + 0.07;
    paint.add(block, [0, h / 2, 0], [0.42, h + 0.01, band], ...ribbon);
    paint.add(block, [0, h / 2, 0], [band, h + 0.01, 0.42], ...ribbon);
  }
  paint.add(block, [0, h, 0], [w * 0.84, 0.05, w * 0.84], inside);
  paint.add(block, [0, h + 0.02, 0], [w * 0.74, 0.06, w * 0.74], 0xfff3b0);
  return paint;
}

/** A round seal on the front; returns where a sign on it goes. */
function seal(paint: Paint, rim: number, face: number, size = 0.46): number {
  const z = (BODY.w + 0.07) / 2;
  const flat: V3 = [HALF, 0, 0];
  const inner = size * 0.82;
  paint.add(disc, [0, 0.72, z], [size, 0.14, size], rim, rim, flat);
  paint.add(disc, [0, 0.72, z + 0.05], [inner, 0.12, inner], face, face, flat);
  return z + 0.12;
}

function bow(paint: Paint, at: V3, size: number, [low, high]: Pair): void {
  const [x, y, z] = at;
  for (const side of [-1, 1]) {
    paint.add(
      round,
      [x + side * 0.4 * size, y + 0.12 * size, z],
      [0.38 * size, 0.25 * size, 0.18 * size],
      low,
      high,
      [0, 0, side * 0.42],
    );
    paint.add(
      round,
      [x + side * 0.24 * size, y - 0.22 * size, z - 0.03],
      [0.13 * size, 0.3 * size, 0.08 * size],
      low,
      high,
      [0, 0, side * 0.55],
    );
  }
  paint.add(round, [x, y + 0.03 * size, z + 0.05], 0.17 * size, low, high);
}

function acornCap(): Paint {
  const paint = new Paint();
  const dome = new SphereGeometry(1, 36, 12, 0, 7, 0, Math.PI / 2);
  const cap = dome.toNonIndexed();
  const r = 1.42;
  const tall = 0.95;
  paint.add(cap, [0, 0, 0], [r, tall, r], 0x8a4f24, 0xb9763a);
  paint.add(SHAPES.dome, [0, 0, 0], [r, 0.2, r], 0x74401b, 0x9c5f2c);
  // Rows of scales, closer together toward the top.
  for (let row = 0; row < 5; row++) {
    const up = 0.16 + row * 0.27;
    const ring = Math.cos(up);
    const count = Math.round(20 * ring);
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) / 2) / count) * Math.PI * 2;
      paint.add(
        SHAPES.ball,
        [
          Math.cos(a) * ring * r * 0.97,
          Math.sin(up) * tall * 0.97,
          Math.sin(a) * ring * r * 0.97,
        ],
        [0.2, 0.15, 0.2],
        0x9a5a28,
        0xd08d4a,
      );
    }
  }
  paint.add(
    SHAPES.post,
    [0, 0.85, 0],
    [0.15, 0.5, 0.15],
    0x6b3c1a,
    0x9c5f2c,
    [0, 0, -0.18],
  );
  for (const side of [-1, 1])
    paint.add(
      SHAPES.ball,
      [side * 0.48, 1.06, 0.08],
      [0.46, 0.09, 0.24],
      0x4fae35,
      0x9be25a,
      [0, 0, side * 0.35],
    );
  return paint;
}

function surprise(): BoxPaint {
  const body = parcel([0x7a45d1, 0xa97af5], 0x5a2fa8, [0xffe3a3, 0xfff6da]);
  // A gold seal with an acorn, like the one on the coins.
  const front = seal(body, 0xe39a10, 0xffd64d);
  body.add(SHAPES.ball, [0, 0.66, front], [0.15, 0.2, 0.06], 0xc97a12);
  body.add(SHAPES.ball, [0, 0.8, front], [0.21, 0.1, 0.08], 0x8a4f24);
  return { body, lid: acornCap() };
}

function cute(): BoxPaint {
  const body = parcel([0xff7fb4, 0xffbdd9], 0xd9558c);
  const z = BODY.w / 2;
  for (const side of [-1, 1]) {
    body.add(round, [side * 0.42, 0.86, z], [0.13, 0.18, 0.06], 0x4a2540);
    body.add(round, [side * 0.42 - 0.04, 0.94, z + 0.05], 0.045, 0xffffff);
    body.add(round, [side * 0.68, 0.6, z], [0.16, 0.1, 0.04], 0xff5f96);
    // The mouth: two small curls under the nose.
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      body.add(
        SHAPES.bead,
        [side * 0.1 + Math.cos(a) * 0.1, 0.57 + Math.sin(a) * 0.08, z + 0.02],
        0.028,
        0x4a2540,
      );
    }
    // Little paws under it.
    body.add(
      round,
      [side * 0.5, 0.1, z],
      [0.27, 0.15, 0.2],
      0xffc4dc,
      0xfff0f6,
    );
  }
  body.add(round, [0, 0.66, z + 0.02], [0.09, 0.065, 0.06], 0xe8467f);

  const lid = new Paint();
  lid.add(block, [0, 0.16, 0], [2.24, 0.42, 2.24], 0xfff0f6, 0xffffff);
  lid.add(round, [0, 0.3, 0], [1.02, 0.34, 1.02], 0xffa9cd, 0xffd3e5);
  for (const side of [-1, 1]) {
    const lean = side * -0.3;
    lid.add(
      SHAPES.cone,
      [side * 0.66, 0.28, 0.1],
      [0.42, 0.88, 0.26],
      0xff8dbc,
      0xffb6d5,
      [0, 0, lean],
    );
    lid.add(
      SHAPES.cone,
      [side * 0.655, 0.34, 0.24],
      [0.25, 0.6, 0.16],
      0xfff0f6,
      0xffffff,
      [0, 0, lean],
    );
  }
  bow(lid, [0, 0.52, 0.92], 0.95, [0xe03372, 0xff6c9f]);
  return { body, lid };
}

const GOLD: Pair = [0xe09412, 0xffe07a];
const NIGHT: Pair = [0x141d5e, 0x3447b4];

function legendary(): BoxPaint {
  const { w, h } = BODY;
  const body = parcel(NIGHT, 0x0c1240);
  const out = w + 0.09;
  body.add(block, [0, 0.1, 0], [out, 0.24, out], ...GOLD);
  body.add(block, [0, h - 0.1, 0], [out, 0.2, out], ...GOLD);
  for (const x of [-0.72, 0.72])
    body.add(plank, [x, h / 2, 0], [0.2, h - 0.1, out - 0.02], ...GOLD);
  const front = seal(body, 0xb86f08, 0x1b2673, 0.42);
  body.add(star, [0, 0.7, front - 0.04], [0.32, 0.32, 0.4], ...GOLD);
  // Small stars on the walls, like a night sky.
  for (const [x, y] of [
    [-0.34, 1.08],
    [0.36, 0.36],
    [0.38, 1.12],
    [-0.38, 0.38],
  ] as const)
    body.add(star, [x, y, w / 2 - 0.01], [0.07, 0.07, 0.15], 0xffe9a0);

  const lid = new Paint();
  const deep = w / 2;
  lid.add(barrel, [0, 0, 0], [w, 0.86, deep], ...NIGHT);
  for (const [x, wide] of [
    [-0.93, 0.2],
    [0.93, 0.2],
    [0, 0.34],
  ] as const)
    lid.add(barrel, [x, 0, 0], [wide, 0.93, deep + 0.07], ...GOLD);
  lid.add(block, [0, 0.05, 0], [out, 0.16, out], ...GOLD);
  lid.add(star, [0, 1.32, -0.06], [0.46, 0.46, 0.8], ...GOLD);
  return { body, lid };
}

/** The sign of a festival, about 1.2 high round its middle, facing +z. */
const SIGNS: Record<FestivalId, () => Paint> = {
  winter() {
    const paint = new Paint();
    const ice: Pair = [0xbfe6ff, 0xffffff];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const at = (along: number, side = 0): V3 => [
        -Math.sin(a) * along + Math.cos(a) * side,
        Math.cos(a) * along + Math.sin(a) * side,
        0,
      ];
      paint.add(block, at(0.32), [0.13, 0.64, 0.16], ...ice, [0, 0, a]);
      for (const side of [-1, 1])
        paint.add(block, at(0.47, side * 0.1), [0.09, 0.3, 0.13], ...ice, [
          0,
          0,
          a - side * 0.85,
        ]);
    }
    paint.add(round, [0, 0, 0], [0.17, 0.17, 0.13], 0x8fd0ff, 0xffffff);
    return paint;
  },
  spring() {
    const paint = new Paint();
    const size = { r: 0.46, h: 0.62 };
    paint.add(round, [0, 0, 0], [size.r, size.h, size.r], 0xff7fb4, 0xffc0da);
    // Rows of dots round it, thinner toward the top.
    for (const [up, colour, n, dot] of [
      [-0.32, 0xffffff, 11, 0.075],
      [0, 0xffd23f, 12, 0.095],
      [0.32, 0x6fd4ff, 10, 0.07],
    ] as const) {
      const ring = Math.sqrt(1 - (up / size.h) ** 2) * size.r;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        paint.add(
          SHAPES.bead,
          [Math.sin(a) * ring, up, Math.cos(a) * ring],
          dot,
          colour,
        );
      }
    }
    return paint;
  },
  summer() {
    const paint = new Paint();
    // A scallop: ribs that fan out from the hinge.
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.32;
      const long = 0.5 - Math.abs(i) * 0.035;
      paint.add(
        round,
        [-Math.sin(a) * long, -0.42 + Math.cos(a) * long, 0],
        [0.13, long, 0.17 - Math.abs(i) * 0.012],
        i % 2 ? 0xff9a7a : 0xff6f61,
        i % 2 ? 0xfff0dc : 0xffc9a8,
        [0, 0, a],
      );
    }
    paint.add(block, [0, -0.44, 0], [0.44, 0.2, 0.2], 0xf2604f, 0xff9a7a);
    return paint;
  },
  lantern() {
    const paint = new Paint();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      paint.add(
        round,
        [Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27],
        [0.27, 0.43, 0.27],
        i % 2 ? 0xe8650f : 0xf0761a,
        i % 2 ? 0xff9a34 : 0xffab45,
      );
    }
    paint.add(
      SHAPES.post,
      [0, 0.36, 0],
      [0.09, 0.28, 0.09],
      0x3f7d2a,
      0x7cc24a,
      [0, 0, -0.25],
    );
    // It smiles, with light inside.
    const glow = 0xfff07a;
    for (const side of [-1, 1])
      paint.add(round, [side * 0.18, 0.11, 0.5], [0.075, 0.1, 0.05], glow);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI;
      paint.add(
        SHAPES.bead,
        [Math.cos(a) * 0.23, -0.06 + Math.sin(a) * 0.13, 0.5],
        0.05,
        glow,
      );
    }
    return paint;
  },
};

interface FestivalColours {
  wall: Pair;
  inside: number;
  ribbon: Pair;
  lid: Pair;
  /** The rim and the middle of the seal under the small sign. */
  seal: Pair;
}

const FESTIVE: Record<FestivalId, FestivalColours> = {
  winter: {
    wall: [0xc21f33, 0xf0485a],
    inside: 0x8a1526,
    ribbon: [0xe6f4ff, 0xffffff],
    lid: [0xd42a3e, 0xf5596a],
    seal: [0xffffff, 0x3f8fe0],
  },
  spring: {
    wall: [0x5cc96a, 0xa9ec9a],
    inside: 0x3b9a4c,
    ribbon: [0xffd23f, 0xfff0a0],
    lid: [0x6fd27a, 0xbdf2ac],
    seal: [0xffffff, 0xfff3c4],
  },
  summer: {
    wall: [0x1a9fc4, 0x5fdcea],
    inside: 0x0f7090,
    ribbon: [0xffd98a, 0xfff2cc],
    lid: [0x25add0, 0x74e4ee],
    seal: [0xffffff, 0x2f86d6],
  },
  lantern: {
    wall: [0x46248a, 0x7d4cc9],
    inside: 0x2a1458,
    ribbon: [0xf07a1a, 0xffb04a],
    lid: [0x502a99, 0x8a58d6],
    seal: [0xffb04a, 0x2f1a5e],
  },
};

function festive(id: FestivalId): BoxPaint {
  const { wall, inside, ribbon, lid: top, seal: disc } = FESTIVE[id];
  const sign = SIGNS[id]();
  const body = parcel(wall, inside, ribbon);
  const front = seal(body, ...disc, 0.52);
  body.merge(sign, [0, 0.72, front - 0.02], 0.55, 0);

  const lid = new Paint();
  const wide = 2.22;
  lid.add(block, [0, 0.18, 0], [wide, 0.46, wide], ...top);
  lid.add(block, [0, 0.18, 0], [0.44, 0.49, wide + 0.06], ...ribbon);
  lid.add(block, [0, 0.18, 0], [wide + 0.06, 0.49, 0.44], ...ribbon);
  for (const side of [-1, 1])
    lid.add(round, [side * 0.5, 0.52, 0.1], [0.42, 0.14, 0.26], ...ribbon, [
      0,
      side * 0.3,
      side * 0.32,
    ]);
  lid.merge(sign, [0, 1.1, 0], 1.15, 0);
  return { body, lid };
}

/** The colours and shapes of a box; the festival counts for its box only. */
export function boxPaint(
  kind: BoxKind,
  festival: FestivalId = "winter",
): BoxPaint {
  switch (kind) {
    case "surprise":
      return surprise();
    case "cute":
      return cute();
    case "legendary":
      return legendary();
    case "festival":
      return festive(festival);
  }
}
