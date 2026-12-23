/**
 * Things on the back, in the space of the torso. Capes and straps follow the
 * skin of the species; packs and wings stand on its back anchor, as gadgets do:
 * +y away from the back and -z toward the head, so upright on two-footed ones.
 */
import {
  BufferGeometry,
  type Color,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import type { BackLine } from "./measure";
import { hex } from "./palette";
import { ball, blend, both, fuse, place, skin, sweep, type V3 } from "./sculpt";
import { bead, flat, type Outline, plate, starOutline, tint } from "./wearKit";

const WHITE = hex(0xffffff);
const GOLD = hex(0xffc62e);
const RAINBOW = [
  0xff4f5e, 0xff9a2e, 0xffe14d, 0x4fd06a, 0x4aa8ff, 0xa06bff,
].map(hex);

const standing = (b: BackLine, g: BufferGeometry) =>
  g.applyMatrix4(
    new Matrix4().compose(
      new Vector3(...b.anchor.at),
      new Quaternion().setFromEuler(new Euler(b.anchor.tilt, 0, 0)),
      new Vector3().setScalar(b.anchor.scale),
    ),
  );

/** How upright the back is: 0 on four feet, 1 on two. */
const upright = (b: BackLine) =>
  Math.min(1, Math.max(0, b.anchor.tilt / (Math.PI / 2)));

interface Cut {
  /** Half the width as an angle round the body, by the way down (0 to 1). */
  half(t: number): number;
  /** How much longer than to the tail, by the place across (-1 to 1). */
  hem(u: number): number;
}

/** A place on a cape: `u` across, `t` down, `out` further from the skin. */
function draped(
  b: BackLine,
  cut: Cut,
): (u: number, t: number, out: number) => V3 {
  const top = b.nape;
  const long = Math.max(0.12, top - b.tail);
  const steps = 14;
  const known = new Map<number, number[]>();
  const at = new Vector3();
  /** The cloth never drops off faster than this: it flies a little. */
  const reach = (u: number) => {
    const key = Math.round(u * 200);
    let r = known.get(key);
    if (!r) {
      r = [];
      const end = long + cut.hem(u);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const skinAt = b.wrap.at(Math.PI + u * cut.half(t), top - end * t);
        r.push(Math.max(skinAt, (r[i - 1] ?? 0) - (0.22 * end) / steps));
      }
      known.set(key, r);
    }
    return r;
  };
  return (u, t, out) => {
    const r = reach(u);
    const x = Math.min(steps - 1e-6, t * steps);
    const i = Math.floor(x);
    const base =
      (r[i] as number) * (1 - x + i) + (r[i + 1] as number) * (x - i);
    const angle = Math.PI + u * cut.half(t);
    const d =
      base + 0.026 + 0.03 * t * t + 0.014 * t * Math.cos(u * Math.PI * 3) + out;
    at.set(
      Math.sin(angle) * d,
      top - (long + cut.hem(u)) * t,
      -Math.cos(angle) * d,
    ).applyMatrix4(b.matrix);
    return [at.x, at.y, at.z];
  };
}

/** Part of a cape in one colour. */
function cloth(
  place: (u: number, t: number, out: number) => V3,
  [u0, u1]: [number, number],
  [t0, t1]: [number, number],
  [cols, rows]: [number, number],
  c: Color,
  out = 0,
): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      pos.push(
        ...place(u0 + ((u1 - u0) * i) / cols, t0 + ((t1 - t0) * j) / rows, out),
      );
      if (i === cols || j === rows) continue;
      const a = j * (cols + 1) + i;
      const d = a + cols + 1;
      index.push(
        ...(out < 0
          ? [a, a + 1, d + 1, a, d + 1, d]
          : [a, d + 1, a + 1, a, d, d + 1]),
      );
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return tint(g, c);
}

const line = (
  place: (u: number, t: number, out: number) => V3,
  across: number,
  t: number,
  r: number,
  c: Color,
  rings = 20,
) =>
  sweep(
    Array.from({ length: 15 }, (_, i) => place(across * (i / 7 - 1), t, 0.004)),
    () => [r, r],
    c,
    { rings, segments: 6 },
  );

/** On an upright back wings sit at the shoulders, taller and more open. */
const shoulders = (b: BackLine, g: BufferGeometry, open: number) => {
  const up = upright(b);
  return g
    .scale(1, 1 - open * up, 1 + 0.25 * up)
    .translate(0, 0.02 * up, -0.15 * up);
};

const cut = (b: BackLine, wide = 1): Cut => ({
  half: (t) => (0.72 + 0.42 * t) * wide * (1 - 0.12 * upright(b)),
  // Longer beside the tail than over it.
  hem: (u) => -0.012 + 0.085 * Math.min(1, Math.abs(u) * 1.5) ** 2,
});

/** Two straps from the pack round the shoulders. */
const straps = (b: BackLine, c: Color) => {
  if (b.alone) return [];
  const spot = new Vector3(...b.anchor.at).applyMatrix4(
    b.matrix.clone().invert(),
  );
  const at = new Vector3();
  return both(
    sweep(
      [0, 0.25, 0.5, 0.75, 1].map((t): V3 => {
        const a = Math.PI - 0.35 - 1.5 * t;
        const y = spot.y + 0.075 * b.anchor.scale - 0.04 * t;
        const d = b.wrap.at(a, y) + 0.008;
        at.set(Math.sin(a) * d, y, -Math.cos(a) * d).applyMatrix4(b.matrix);
        return [at.x, at.y, at.z];
      }),
      () => [0.017, 0.017],
      c,
      { rings: 5, segments: 5 },
    ),
  );
};

const mirrorWing = (g: BufferGeometry, rise: number, at: V3) =>
  both(place(g, at, [0, 0, rise]));

/** An outline [out, back] as a wing lying in the plane of the back. */
const wing = (
  shape: Outline,
  thick: number,
  c: Color,
  puff: number,
  middle: [number, number],
  lift = 0,
) =>
  plate(shape, thick, c, puff, middle)
    .rotateX(Math.PI / 2)
    .translate(0, lift, 0);

/** Rounds the corners of an outline. */
const rounded = (shape: Outline): Outline =>
  shape.flatMap(([x, y], i): Outline => {
    const [u, v] = shape[(i + 1) % shape.length] as [number, number];
    return [
      [x * 0.75 + u * 0.25, y * 0.75 + v * 0.25],
      [x * 0.25 + u * 0.75, y * 0.25 + v * 0.75],
    ];
  });

const scaled = (
  shape: Outline,
  k: number,
  [mx, my]: [number, number],
): Outline => shape.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k]);

const BACKS: Record<string, (b: BackLine) => BufferGeometry> = {
  "red-cape": (b) => {
    const spot = draped(b, cut(b));
    const red = hex(0xee2f3c);
    return fuse(
      cloth(spot, [-1, 1], [0, 1], [18, 9], red),
      cloth(spot, [-1, 1], [0, 1], [18, 5], hex(0xffc23a), -0.007),
      line(spot, 1, 1, 0.012, hex(0xffd23f)),
      line(spot, 1, 0, 0.022, hex(0xffd23f), 14),
    );
  },
  "rainbow-cape": (b) => {
    const spot = draped(b, cut(b, 1.12));
    const at = new Vector3();
    const n = RAINBOW.length;
    const stars = (
      [
        [-0.62, 0.42, 0.028],
        [0.05, 0.3, 0.036],
        [0.6, 0.55, 0.03],
        [-0.25, 0.72, 0.034],
        [0.3, 0.84, 0.026],
      ] as const
    ).map(([u, t, r]) => {
      const p = spot(u, t, 0.006);
      const q = spot(u, t, 0.05);
      at.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
      return plate(starOutline(r), 0.01, hex(0xfff6c8), 0.008)
        .applyQuaternion(
          new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), at),
        )
        .translate(...p);
    });
    return fuse(
      // One arc under the other, as in the sky.
      ...RAINBOW.map((c, i) =>
        cloth(spot, [-1, 1], [i / n, (i + 1) / n], [14, 2], c),
      ),
      cloth(spot, [-1, 1], [0, 1], [12, 3], hex(0xfff0fa), -0.007),
      line(spot, 1, 1, 0.014, GOLD),
      ...[-1, 1].map((u) =>
        sweep(
          [0, 0.25, 0.5, 0.75, 1].map((t) => spot(u, t, 0.002)),
          () => [0.011, 0.011],
          GOLD,
          { rings: 5, segments: 5 },
        ),
      ),
      ...[-1, -0.5, 0, 0.5, 1].map((u) =>
        bead(spot(u, 0, 0.012), 0.034, WHITE, 1),
      ),
      ...stars,
    );
  },
  "bat-cape": (b) => {
    const base = cut(b, 1.1);
    const spot = draped(b, {
      half: base.half,
      // A hem of points, like the edge of a bat's wing.
      hem: (u) =>
        base.hem(u) +
        0.05 * (Math.abs((((u + 1) * 2.5) % 1) - 0.5) * 2) ** 1.5 -
        0.015,
    });
    const dark = hex(0x4a2f7a);
    const orange = hex(0xff8a1f);
    const bones = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) =>
      sweep(
        [0, 0.3, 0.65, 1].map((t) => spot(u, t, 0.002)),
        (t) => [0.012 - 0.005 * t, 0.012 - 0.005 * t],
        hex(0x7a55b8),
        { rings: 7, segments: 5 },
      ),
    );
    // A high collar that stands up behind the neck.
    const wall = (u: number, t: number): V3 =>
      spot(u * 0.95, 0.02, 0.012 + 0.085 * t + 0.045 * t * Math.abs(u));
    return fuse(
      cloth(spot, [-1, 1], [0, 1], [30, 8], dark),
      cloth(spot, [-1, 1], [0, 1], [20, 5], orange, -0.007),
      ...bones,
      cloth(wall, [-1, 1], [0, 1], [14, 2], hex(0x7a55b8)),
      sweep(
        Array.from({ length: 11 }, (_, i) => wall(i / 5 - 1, 1)),
        () => [0.01, 0.01],
        orange,
        { rings: 14, segments: 5 },
      ),
    );
  },
  backpack: (b) => {
    const blue = hex(0x2f9be8);
    const dark = hex(0x1c6fb8);
    const yellow = hex(0xffd23f);
    const bag = blend(
      0.05,
      ball([0, 0.075, 0.03], [0.125, 0.085, 0.125]),
      ball([0, 0.07, -0.04], [0.115, 0.08, 0.09]),
    );
    return fuse(
      standing(
        b,
        fuse(
          skin(bag, 4, blue, [0, 0.07, 0.01]),
          // The pocket and the flap over it.
          flat([0, 0.15, 0.065], [0.082, 0.036, 0.062], yellow, 2),
          flat([0, 0.13, -0.05], [0.112, 0.042, 0.07], dark, 2),
          bead([0, 0.172, 0.012], [0.018, 0.013, 0.026], WHITE, 0),
          ...both(bead([0.122, 0.06, 0.03], [0.032, 0.042, 0.06], dark, 1)),
          // A rolled blanket on top.
          sweep(
            [
              [-0.13, 0.085, -0.125],
              [0, 0.085, -0.125],
              [0.13, 0.085, -0.125],
            ],
            () => [0.042, 0.042],
            (t) =>
              Math.abs(t - 0.5) > 0.4 ||
              Math.abs(Math.abs(t - 0.5) - 0.2) < 0.05
                ? WHITE
                : hex(0xff6b4a),
            { rings: 18, segments: 7, crisp: true, cap: 0.3 },
          ),
        ),
      ),
      ...straps(b, yellow),
    );
  },
  "teddy-backpack": (b) => {
    const fur = hex(0xc98a4b);
    const pale = hex(0xffe3b8);
    const ink = hex(0x3a2418);
    const bear = fuse(
      bead([0, 0.075, 0.075], [0.105, 0.08, 0.1], fur, 2),
      flat([0, 0.135, 0.085], [0.066, 0.028, 0.062], pale, 1),
      bead([0, 0.115, -0.07], [0.108, 0.092, 0.092], fur, 2),
      ...both(
        fuse(
          bead([0.082, 0.12, -0.145], [0.042, 0.032, 0.042], fur, 1),
          flat([0.082, 0.146, -0.142], [0.024, 0.012, 0.024], hex(0xff9fb0), 0),
          bead([0.115, 0.09, 0.03], [0.05, 0.036, 0.034], fur, 1),
          bead([0.085, 0.085, 0.155], [0.044, 0.052, 0.044], fur, 1),
          flat([0.085, 0.13, 0.163], [0.027, 0.012, 0.027], pale, 0),
          bead([0.045, 0.197, -0.085], [0.013, 0.01, 0.016], ink, 0),
          // The bow round its neck.
          bead([0.036, 0.165, 0.008], [0.036, 0.018, 0.026], hex(0xff5f8f), 1),
        ),
      ),
      flat([0, 0.194, -0.045], [0.046, 0.026, 0.036], pale, 1),
      bead([0, 0.219, -0.055], [0.017, 0.01, 0.012], ink, 0),
      bead([0, 0.172, 0.008], 0.016, hex(0xe0386c), 1),
    );
    return fuse(standing(b, bear), ...straps(b, hex(0xff5f8f)));
  },
  "butterfly-wings": (b) => {
    const upper = rounded([
      [0.02, 0.02],
      [0.1, -0.13],
      [0.25, -0.2],
      [0.38, -0.17],
      [0.4, -0.05],
      [0.3, 0.05],
      [0.12, 0.07],
    ]);
    const lower = rounded([
      [0.02, 0.03],
      [0.16, 0.05],
      [0.29, 0.1],
      [0.3, 0.2],
      [0.2, 0.26],
      [0.1, 0.18],
    ]);
    const mu: [number, number] = [0.23, -0.05];
    const ml: [number, number] = [0.18, 0.14];
    const edge = hex(0x4b2a8c);
    const right = fuse(
      wing(upper, 0.016, edge, 0, mu),
      wing(scaled(upper, 0.82, mu), 0.026, hex(0xff8a3c), 0.002, mu),
      wing(scaled(upper, 0.5, mu), 0.036, hex(0xffd84d), 0.002, mu),
      wing(lower, 0.016, edge, 0, ml, -0.006),
      wing(scaled(lower, 0.8, ml), 0.026, hex(0xff5fa2), 0.002, ml, -0.006),
      wing(scaled(lower, 0.42, ml), 0.036, hex(0x7fe0ff), 0.002, ml, -0.006),
      ...(
        [
          [0.36, -0.13],
          [0.375, -0.055],
          [0.285, 0.15],
        ] as const
      ).map(([x, z]) => flat([x, 0, z], [0.015, 0.014, 0.015], WHITE, 0)),
    );
    return standing(
      b,
      shoulders(
        b,
        fuse(
          ...mirrorWing(right, 0.62, [0.012, 0.03, 0.04]),
          sweep(
            [
              [0, 0.03, -0.07],
              [0, 0.04, 0.03],
              [0, 0.03, 0.15],
            ],
            () => [0.026, 0.026],
            edge,
            { rings: 5, segments: 8 },
          ),
        ),
        0.5,
      ),
    );
  },
  "dragon-wings": (b) => {
    const skinOf = [hex(0xe0352f), hex(0xff6a2b)];
    // Three fingers from the wrist; the skin hangs in arcs between them.
    const root: V3 = [0.015, 0.03, 0.02];
    const wrist: V3 = [0.2, 0.17, -0.09];
    const tips: V3[] = [
      [0.46, 0.24, -0.06],
      [0.44, 0.13, 0.12],
      [0.29, 0.05, 0.24],
      [0.03, 0.03, 0.17],
    ];
    const web = (a: V3, c: V3, colour: Color) => {
      const pos: number[] = [];
      const index: number[] = [];
      const [cols, rows] = [6, 5];
      const from = new Vector3(...wrist);
      const p = new Vector3();
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const v = j / rows;
          const dip = 1 - 0.26 * Math.sin(u * Math.PI);
          p.set(...a)
            .lerp(new Vector3(...c), u)
            .sub(from)
            .multiplyScalar(v * dip)
            .add(from);
          p.y += 0.035 * Math.sin(u * Math.PI) * v;
          p.toArray(pos, pos.length);
          if (i === cols || j === rows) continue;
          const k = j * (cols + 1) + i;
          index.push(k, k + 1, k + cols + 2, k, k + cols + 2, k + cols + 1);
        }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(pos, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      return tint(g, (x) =>
        colour.clone().lerp(hex(0xffd23f), Math.max(0, (x - 0.22) * 2.4)),
      );
    };
    const bone = (a: V3, c: V3, r: number) =>
      sweep(
        [
          a,
          [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 0.018, (a[2] + c[2]) / 2],
          c,
        ],
        (t) => [r * (1 - 0.6 * t), r * (1 - 0.6 * t)],
        GOLD,
        { rings: 3, segments: 5 },
      );
    const right = fuse(
      ...tips
        .slice(1)
        .map((t, i) => web(tips[i] as V3, t, skinOf[i % 2] as Color)),
      web(tips[3] as V3, root, skinOf[1] as Color),
      sweep([root, [0.09, 0.12, -0.05], wrist], () => [0.028, 0.028], GOLD, {
        rings: 4,
        segments: 6,
      }),
      ...tips.slice(0, 3).map((t) => bone(wrist, t, 0.02)),
      // A claw on the wrist.
      sweep(
        [wrist, [0.21, 0.23, -0.12], [0.24, 0.27, -0.12]],
        (t) => [0.022 * (1 - t) + 0.003, 0.022 * (1 - t) + 0.003],
        hex(0xfff3cf),
        { rings: 2, segments: 5 },
      ),
      bead(wrist, 0.032, GOLD, 1),
      bead(
        [wrist[0], wrist[1] + 0.012, wrist[2] + 0.026],
        0.019,
        hex(0x35d0c0),
        1,
      ),
    );
    // Small plates down the middle.
    const ridge = [-0.06, 0.03, 0.12].map((z, i) =>
      place(
        plate(
          [
            [-0.045, 0],
            [0.045, 0],
            [0.02, 0.075 - i * 0.012],
          ],
          0.024,
          GOLD,
          0.006,
          [0, 0.02],
        ),
        [0, 0.012, z],
        [0, Math.PI / 2, 0],
      ),
    );
    return standing(b, shoulders(b, fuse(...both(right), ...ridge), 0.55));
  },
  "balloon-bunch": (b) => {
    const cols = [0xff4f5e, 0xffd23f, 0x4aa8ff, 0x5fd06a, 0xff8fd0].map(hex);
    const up = upright(b);
    const foot = b.anchor.at;
    // Up in the world, whichever way the back looks, and clear of the head.
    const tops: V3[] = [
      [0, 0.72, 0.03],
      [-0.18, 0.62, 0.02],
      [0.18, 0.64, 0.03],
      [-0.095, 0.56, 0.12],
      [0.1, 0.54, 0.13],
    ];
    const knot: V3 = [foot[0], foot[1] + 0.03 * (1 - up), foot[2] + 0.035 * up];
    return fuse(
      ...tops.flatMap(([x, y, z], i) => {
        const c = cols[i] as Color;
        const at: V3 = [foot[0] + x, foot[1] + y + 0.06 * up, foot[2] + z];
        return [
          bead(at, [0.086, 0.102, 0.086], c, 2),
          bead([at[0], at[1] - 0.106, at[2]], [0.018, 0.014, 0.018], c, 0),
          bead(
            [at[0] - 0.033, at[1] + 0.04, at[2] + 0.06],
            [0.02, 0.028, 0.012],
            WHITE,
            0,
          ),
          sweep(
            [
              knot,
              [
                (knot[0] + at[0]) / 2 + 0.01,
                (knot[1] + at[1]) / 2 - 0.05,
                (knot[2] + at[2]) / 2 + 0.02,
              ],
              [at[0], at[1] - 0.106, at[2]],
            ],
            () => [0.0055, 0.0055],
            WHITE,
            { rings: 2, segments: 3 },
          ),
        ];
      }),
      // A bow where the strings meet.
      ...both(
        bead(
          [knot[0] + 0.045, knot[1], knot[2]],
          [0.045, 0.032, 0.028],
          cols[0] as Color,
          0,
        ),
      ),
      bead(knot, 0.024, cols[1] as Color, 1),
      ...straps(b, cols[0] as Color),
    );
  },
};

export const BACK_IDS: readonly string[] = Object.keys(BACKS);

/** A thing on a back, in torso space; null for an unknown id. */
export function backGeometry(id: string, b: BackLine): BufferGeometry | null {
  return BACKS[id]?.(b) ?? null;
}
