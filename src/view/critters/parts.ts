/** What a species is made of, and the building blocks several species share. */
import type { BufferGeometry, Color } from "three";
import { hex, type Palette } from "./palette";
import {
  ball,
  blend,
  fuse,
  on,
  type Paint,
  patch,
  place,
  rod,
  type Shape,
  skin,
  stroke,
  sweep,
  type V3,
} from "./sculpt";

/** A geometry and the pivot it turns about, in its parent's space. */
export interface Part {
  geo: BufferGeometry;
  at: V3;
}

/** Where things fit on this species. See the header of critterModels.ts. */
export interface Fit {
  /** Hats and head gadgets, in head space. */
  head: { at: V3; tilt: number; scale: number };
  /** Middle of the back, in torso space, with the turn about x. */
  back: { at: V3; tilt: number; scale: number };
  /** Headphones, which wrap the whole skull; the head fit when left out. */
  phones?: { at: V3; scale: number };
  /** Hats that need a place of their own; what is left out is as `head`. */
  hats?: Readonly<Record<string, { at?: V3; tilt?: number; scale?: number }>>;
  /**
   * Things round the neck. Left out, the ring goes where the way round between
   * head and body is shortest (measure.ts). `at` is its middle in torso space,
   * `tilt` how far it leans to the front, `grow` widens it.
   */
  neck?: { at?: V3; tilt?: number; grow?: number };
  /**
   * Glasses and the like. Left out, they sit on the eyes. `at` moves them from
   * there, `scale` is their size, `turn` how far each lens turns outward, and
   * `lip` moves the moustache from its place under the nose.
   */
  face?: { at?: V3; scale?: number; turn?: number; lip?: V3 };
  /** Things on the back that need a place of their own, as `hats`. */
  backs?: Readonly<Record<string, { at?: V3; tilt?: number; scale?: number }>>;
  /** Paw centres, in leg space, with a size factor. */
  hand: { at: V3; scale: number };
  foot: { at: V3; scale: number };
  /** A second limb on the same bone (octopus, spider): it wears a copy. */
  hand2?: { at: V3; scale: number };
  foot2?: { at: V3; scale: number };
}

export interface Traits {
  /** Walks on two feet; the front limbs are wings. */
  biped?: boolean;
  /** Extra forward lean (radians, negative tips forward) by phase. */
  lean?: { run?: number; swim?: number; climb?: number; glide?: number };
  /** Height in the water, 0 is the usual depth. */
  float?: number;
  /** Resting tail lift and how freely it sways (1 is usual). */
  tailRest?: number;
  tailSway?: number;
  /** How far ears swing back at speed (1 is usual). */
  earSwing?: number;
  /** Bounds higher (above 1) or lower than usual when running. */
  bounce?: number;
  /** Steps faster (above 1) or slower than usual. */
  cadence?: number;
  /** Swings and spreads its limbs less (below 1), for flippers and arms. */
  limbs?: number;
  /** 1 gallops, 0 moves its limbs in diagonal pairs (1 is usual). */
  gallop?: number;
  /** Squashes on landing and stretches in the air when running. */
  jelly?: number;
}

export interface CritterParts {
  torso: Part;
  head: Part;
  /** In head space. */
  eyes: Part;
  /** Right-hand parts; the left ones are mirror images. */
  ear?: Part;
  /** A left ear unlike the right one, built on the right like the rest. */
  leftEar?: Part;
  front: Part;
  /** Wing skin on the front limb, in its space: small folded, wide in flight. */
  sail?: Part;
  hind: Part;
  /**
   * Lower half of a folded jumping leg, in hind space. With it the hind limb
   * rests knee forward and unfolds backwards to kick; feet hang on this part.
   */
  shin?: Part;
  tail?: Part;
  /** In tail space. */
  tip?: Part;
  /** Gliding skin, in torso space. */
  flap?: Part;
  fit: Fit;
  traits: Traits;
}

interface EyeLook {
  /** Direction of the right eye from the head centre. */
  dir: V3;
  size: [number, number];
  iris: Color;
  /** Outward turn (radians). */
  turn?: number;
  /** Upward turn (radians). */
  tilt?: number;
  /** Ring round the eye (puffin). */
  ring?: Color;
}

/** Two big glossy eyes with the light on the same side in both. */
export function eyes(head: Shape, look: EyeLook): Part {
  const [w, h] = look.size;
  const deep = w * 0.55;
  const mid = on(head, look.dir, -deep * 0.35);
  const out: BufferGeometry[] = [];
  const eye = ball([0, 0, 0], [w, h, deep]);
  const disc = (f: number) => (a: number) =>
    Math.atan2(
      (f * w * h) / Math.hypot(h * Math.cos(a), w * Math.sin(a)),
      Math.sqrt(1 - f * f) * deep,
    );
  const spot = (x: number, y: number): V3 => [
    x * w,
    y * h,
    -Math.sqrt(1 - x * x - y * y) * deep,
  ];
  const lit = hex(0xffffff).multiplyScalar(1.5);
  for (const s of [-1, 1]) {
    const turn: V3 = [look.tilt ?? 0, -s * (look.turn ?? 0.3), 0];
    const at: V3 = [s * mid[0], 0, mid[2]];
    const layer = (g: BufferGeometry) => out.push(place(g, at, turn));
    layer(
      patch(eye, [0, 0, -1], [1.6, 1.6], look.ring ?? hex(0xffffff), {
        lift: 0,
        rings: 4,
        segments: 16,
      }),
    );
    if (look.ring)
      layer(
        patch(eye, [0, 0, -1], disc(0.9), hex(0xffffff), {
          lift: 0.0015,
          segments: 20,
        }),
      );
    layer(
      patch(eye, [0, 0, -1], disc(look.ring ? 0.8 : 0.88), look.iris, {
        lift: 0.003,
        rings: 3,
        segments: 16,
      }),
    );
    layer(
      patch(eye, [0, 0, -1], disc(0.7), hex(0x140c12), {
        lift: 0.005,
        rings: 3,
        segments: 16,
      }),
    );
    layer(
      patch(eye, spot(-0.28, 0.36), [0.42, 0.36], lit, {
        lift: 0.008,
        rings: 2,
        segments: 10,
      }),
    );
    layer(
      patch(eye, spot(0.3, -0.36), [0.2, 0.18], lit, {
        lift: 0.008,
        rings: 2,
        segments: 6,
      }),
    );
  }
  return { geo: fuse(...out), at: [0, mid[1], 0] };
}

/** An ear standing up from its pivot, open to the front. */
export function ear(
  height: number,
  width: number,
  outer: Paint,
  inner: Color,
  opt: {
    round?: boolean;
    lean?: number;
    out?: number;
    bend?: number;
    tip?: Color;
    tipFrom?: number;
    inset?: number;
  } = {},
): BufferGeometry {
  const { lean = 0, bend = 0, tipFrom = 0.68, inset = 0.66 } = opt;
  const body = (t: number) =>
    opt.round
      ? Math.sqrt(Math.max(0.02, 1 - (1.5 * t - 0.5) ** 2))
      : 0.12 + 0.88 * (1 - t) ** 0.8 * (0.86 + 0.6 * t);
  const path = (k: number, z: number): V3[] =>
    [0, 0.35, 0.7, 1].map((t) => [
      0,
      height * (0.5 + (t - 0.5) * k),
      z + bend * t * t,
    ]);
  const main = typeof outer === "function" ? hex(0xffffff) : outer;
  const shell = sweep(
    path(1, 0),
    (t) => [width * body(t), width * 0.42 * body(t)],
    (t) => (opt.tip && t > tipFrom ? opt.tip : main),
    { rings: 6, segments: 10, crisp: !!opt.tip, cap: 0.7 },
  );
  const cup = sweep(
    path(inset + 0.06, -width * 0.24),
    (t) => [width * inset * body(t), width * 0.26 * body(t)],
    inner,
    { rings: 4, segments: 6, cap: 0.7 },
  );
  return place(fuse(shell, cup), [0, 0, 0], [lean, 0, -(opt.out ?? 0)]);
}

/** A short leg with a big soft paw and toes. Hangs down from its pivot. */
export function leg(
  length: number,
  fur: Paint,
  paw: Paint,
  opt: { r?: number; pawSize?: V3; toes?: boolean } = {},
): BufferGeometry {
  const { r = 0.068, pawSize = [0.075, 0.048, 0.092] } = opt;
  const y = -length + pawSize[1];
  const foot = blend(
    0.03,
    ball([0, y, -0.02], pawSize),
    ...(opt.toes === false
      ? []
      : [-1, 0, 1].map((i) =>
          ball(
            [
              i * pawSize[0] * 0.58,
              y - 0.006,
              -0.02 - pawSize[2] * (0.82 - Math.abs(i) * 0.14),
            ],
            pawSize[0] * 0.38,
          ),
        )),
  );
  return fuse(
    skin(
      blend(0.02, rod([0, 0.015, 0], [0, y + 0.034, 0], r * 1.12, r * 0.78)),
      1,
      fur,
      [0, -length * 0.4, 0],
      [0.6, 1, 0.6],
    ),
    skin(foot, 2, paw, [0, y, -0.03]),
  );
}

/** A nose with a small shine. */
export function nose(at: V3, size: V3, colour: Color): BufferGeometry {
  const s = blend(
    0.03,
    ball(at, size),
    ball(
      [at[0], at[1] - size[1] * 0.5, at[2]],
      [size[0] * 0.55, size[1] * 0.8, size[2] * 0.8],
    ),
  );
  return fuse(
    skin(s, 2, colour, at),
    patch(s, [-0.35, 0.75, -0.8], [0.32, 0.2], hex(0xffffff), {
      from: at,
      lift: 0.003,
      rings: 2,
      segments: 10,
    }),
  );
}

/** A small happy "w" mouth on a shape. `y` and `z` are directions. */
export function smile(
  head: Shape,
  colour: Color,
  y = -0.36,
  w = 0.24,
  from: V3 = [0, 0, 0],
): BufferGeometry {
  const half = (s: number) =>
    stroke(
      head,
      [
        [0, y + 0.05, -1],
        [s * w * 0.22, y - 0.045, -1],
        [s * w * 0.62, y - 0.05, -1],
        [s * w, y + 0.03, -1],
      ],
      0.0075,
      colour,
      from,
    );
  return fuse(half(-1), half(1));
}

/** Rosy cheek on the right; mirror it for the left. */
export function cheek(head: Shape, dir: V3, p: Palette, size = 0.2) {
  return patch(head, dir, [size, size * 0.72], p.blush, {
    lift: 0.0075,
    rings: 3,
    segments: 12,
  });
}
