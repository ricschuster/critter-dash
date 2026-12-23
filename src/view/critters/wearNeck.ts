/**
 * Things round the neck, made for an even neck of radius NECK with +y to the
 * head and -z to the front. `neckGeometry` bends them onto a critter: what is
 * at a distance from that neck keeps the same distance from the skin, so tails
 * and corners that hang down lie on the chest and the back.
 *
 * Races are seen from behind, so each has something to see at the nape.
 */
import type { BufferGeometry, Color } from "three";
import type { NeckLine } from "./measure";
import { hex } from "./palette";
import { both, fuse, place, sweep, type V3 } from "./sculpt";
import {
  bead,
  bend,
  circle,
  loop,
  plate,
  starOutline,
  turned,
} from "./wearKit";

export const NECK = 0.2;
const WHITE = hex(0xffffff);
const GOLD = hex(0xffc62e);
const RAINBOW = [
  0xff4f5e, 0xff9a2e, 0xffe14d, 0x4fd06a, 0x4aa8ff, 0xa06bff,
].map(hex);

/** Something stiff on the neck: it is moved and turned, never bent. */
interface Charm {
  g: BufferGeometry;
  angle: number;
  y: number;
  out: number;
  /** Part of an end that hangs down the back; left out under a cape. */
  hangs?: boolean;
}
/** Cloth is bent to the neck, charms are put on it. */
type Pieces = (BufferGeometry | Charm)[];

/** Something made at the origin, facing -z. Angle 0 is the front. */
const at = (
  g: BufferGeometry,
  angle: number,
  y: number,
  out: number,
): Charm => ({
  g,
  angle,
  y,
  out,
});

const band = (
  c: Color | ((t: number, a: number) => Color),
  tall: number,
  thick = 0.014,
  crisp = false,
) =>
  loop(circle(NECK + thick * 0.8, 0, 28), [0, 1, 0], thick, tall, c, {
    crisp,
    segments: 5,
  });

/** An end of cloth that hangs from the neck, with a fringe. */
const hanging = (
  angle: number,
  drift: number,
  length: number,
  wide: number,
  paint: Color | ((t: number) => Color),
  fringe: Color,
): Pieces => {
  const spot = (t: number): V3 => {
    const a = angle + drift * t;
    const r = NECK + 0.042 - 0.024 * t + 0.008 * Math.sin(t * Math.PI);
    return [Math.sin(a) * r, -0.01 - length * t, -Math.cos(a) * r];
  };
  const [x, y, z] = spot(1);
  const out = Math.hypot(x, z) - NECK;
  const hangs = Math.abs(angle) > Math.PI / 2;
  const cloth = sweep(
    [0, 0.3, 0.65, 1].map(spot),
    (t) => [wide * (0.75 + 0.35 * t), 0.012],
    paint,
    { rings: 10, segments: 6, crisp: typeof paint === "function" },
  );
  cloth.userData.hangs = hangs;
  return [
    cloth,
    ...[-1, 0, 1].map((i) => ({
      ...at(
        bead([i * wide * 0.7, 0, 0], [wide * 0.32, 0.02, 0.013], fringe, 0),
        angle + drift,
        y - 0.012,
        out,
      ),
      hangs,
    })),
  ];
};

/** A chunky scarf: a thick roll, a knot beside the nape and three ends. */
const scarf = (
  roll: Color | ((t: number) => Color),
  ends: Color | ((t: number) => Color),
  knot: Color,
  fringe: Color,
): Pieces => [
  loop(circle(NECK + 0.026, 0.006, 32), [0, 1, 0], 0.034, 0.046, roll, {
    crisp: typeof roll === "function",
    segments: 6,
  }),
  at(bead([0, 0, 0], [0.042, 0.042, 0.03], knot, 1), Math.PI - 0.3, 0, 0.058),
  ...hanging(Math.PI - 0.38, -0.12, 0.13, 0.036, ends, fringe),
  ...hanging(Math.PI - 0.16, 0.3, 0.165, 0.036, ends, fringe),
  ...hanging(-0.62, 0.1, 0.12, 0.034, ends, fringe),
  at(bead([0, 0, 0], [0.036, 0.038, 0.024], knot, 1), -0.62, 0, 0.056),
];

/** A bow facing -z. */
const bow = (size: number, c: Color, knot: Color, dots?: Color) =>
  fuse(
    ...both(
      fuse(
        plate(
          [
            [0, 0.2],
            [0.55, 0.52],
            [0.95, 0.5],
            [1.05, 0],
            [0.95, -0.5],
            [0.55, -0.52],
            [0, -0.2],
          ].map(([x, y]) => [(x as number) * size, (y as number) * size]),
          size * 0.3,
          c,
          size * 0.16,
          [0.6 * size, 0],
        ),
        ...(dots
          ? [
              [0.55, 0.22],
              [0.82, -0.02],
              [0.5, -0.22],
            ].map(([x, y]) =>
              bead(
                [
                  (x as number) * size,
                  (y as number) * size,
                  -size * (0.29 - 0.06 * Math.abs((x as number) - 0.6)),
                ],
                [size * 0.1, size * 0.1, size * 0.05],
                dots,
                0,
              ),
            )
          : []),
      ),
    ),
    bead([0, 0, -size * 0.1], [size * 0.24, size * 0.28, size * 0.24], knot, 1),
  );

/** A corner of cloth on the skin, `half` wide (radians) at the top. */
const corner = (
  angle: number,
  half: number,
  depth: number,
  c: Color,
  edge: Color,
) => {
  const g = turned(
    Array.from({ length: 8 }, (_, i): [number, number] => [
      NECK + 0.022,
      i / 7,
    ]),
    (_, y) => (y > 0.84 ? edge : c),
    20,
  );
  // The turned wall, folded to a triangle; a second one inside gives it body.
  const fold = (out: number) =>
    bend(g.clone(), (x, y, z) => {
      const a =
        ((Math.atan2(x, z) + Math.PI * 2) % (Math.PI * 2)) / Math.PI - 1;
      const at = angle + a * half * (1 - 0.94 * y);
      const r = NECK + out + 0.012 * y;
      return [Math.sin(at) * r, 0.01 - y * depth, -Math.cos(at) * r];
    });
  const cloth = fold(0.022);
  g.dispose();
  return cloth;
};

const flower = (c: Color, heart: Color, r: number) =>
  fuse(
    ...[0, 1, 2, 3].map((j) => {
      const b = (j / 4 + 0.125) * Math.PI * 2;
      return bead(
        [Math.sin(b) * r * 0.62, Math.cos(b) * r * 0.62, 0],
        [r * 0.62, r * 0.62, r * 0.34],
        c,
        0,
      );
    }),
    bead([0, 0, -r * 0.3], r * 0.36, heart, 0),
  );

const bell = (r: number, detail = 1) =>
  fuse(
    bead([0, 0, 0], r, GOLD, detail),
    turned(
      [
        [r * 1.02, -r * 0.18],
        [r * 1.12, 0],
        [r * 1.02, r * 0.18],
      ],
      hex(0xffe27a),
      12,
    ),
    bead([0, -r * 0.55, -r * 0.72], r * 0.22, hex(0x6b3d10), 0),
    bead([0, r * 1.02, 0], r * 0.28, hex(0xe0a010), 0),
  );

const carrot = (size: number) =>
  fuse(
    sweep(
      [
        [0, 0, 0],
        [0, -0.5 * size, 0],
        [0, -size, 0],
      ],
      (t) => [size * (0.27 - 0.22 * t), size * (0.2 - 0.15 * t)],
      hex(0xff8a24),
      { rings: 4, segments: 8 },
    ),
    ...[0.25, 0.48, 0.7].map((t, i) =>
      bead(
        [(i % 2 ? 0.05 : -0.05) * size, -t * size, -size * (0.17 - 0.12 * t)],
        [size * 0.13, size * 0.022, size * 0.05],
        hex(0xd9640c),
        0,
      ),
    ),
    ...[-1, 0, 1].map((i) =>
      place(
        bead(
          [0, 0.2 * size, 0],
          [0.08 * size, 0.24 * size, 0.06 * size],
          hex(0x4db84a),
          0,
        ),
        [0, 0, 0],
        [0, 0, -i * 0.75],
      ),
    ),
  );

const scallop = (r: number, c: Color, line: Color) =>
  fuse(
    plate(
      [
        [-0.3, -0.75],
        [0.3, -0.75],
        [0.95, 0.05],
        [0.82, 0.5],
        [0.45, 0.82],
        [0, 0.95],
        [-0.45, 0.82],
        [-0.82, 0.5],
        [-0.95, 0.05],
      ].map(([x, y]) => [(x as number) * r, (y as number) * r]),
      r * 0.4,
      c,
      r * 0.2,
    ),
    ...[-1, 0, 1].map((i) =>
      sweep(
        [
          [i * 0.1 * r, -0.6 * r, -0.22 * r],
          [i * 0.32 * r, 0.05 * r, -0.4 * r],
          [i * 0.56 * r, (0.72 - Math.abs(i) * 0.12) * r, -0.24 * r],
        ],
        () => [0.06 * r, 0.06 * r],
        line,
        { rings: 2, segments: 3 },
      ),
    ),
  );

const NECKS: Record<string, () => Pieces> = {
  "red-scarf": () => {
    const red = hex(0xf03a3f);
    return scarf(red, red, hex(0xd8262f), hex(0xffd9a0));
  },
  "striped-scarf": () => {
    const [a, b] = [hex(0x2f7de0), hex(0xfff4dc)];
    return scarf(
      (t) => (Math.floor(t * 16) % 2 ? a : b),
      (t) => (Math.floor(t * 5) % 2 ? b : a),
      a,
      b,
    );
  },
  "candy-scarf": () => {
    const [a, b] = [hex(0xee2f42), WHITE];
    const stripes = (n: number) => (t: number) =>
      Math.floor(t * n) % 2 ? a : b;
    return [
      ...scarf(stripes(16), stripes(6), hex(0x2fa84f), hex(0x2fa84f)),
      at(bell(0.028), Math.PI - 0.3, -0.035, 0.09),
      at(bell(0.026), -0.62, -0.035, 0.085),
    ];
  },
  "rainbow-scarf": () => {
    const rolls = RAINBOW.map((c, i) => {
      const a = ((i - 2.5) / 5) * 2.5;
      return loop(
        circle(NECK + 0.016 + 0.034 * Math.cos(a), -0.046 * Math.sin(a), 20),
        [0, 1, 0],
        0.015,
        0.014,
        c,
        { segments: 4 },
      );
    });
    const cols = (t: number) =>
      RAINBOW[Math.min(5, Math.floor(t * 6))] as Color;
    return [
      ...rolls,
      at(bead([0, 0, 0], 0.042, WHITE, 1), Math.PI - 0.3, 0, 0.056),
      ...hanging(Math.PI - 0.38, -0.12, 0.14, 0.038, cols, WHITE),
      ...hanging(Math.PI - 0.16, 0.3, 0.17, 0.038, cols, WHITE),
    ];
  },
  "cloud-scarf": () => {
    const cols = [WHITE, hex(0xdff1ff), WHITE, hex(0xffe6f3)];
    const puff = (a: number, y: number, r: number, i: number, out = 0.03) =>
      at(bead([0, 0, 0], r, cols[i % 4] as Color, 1), a, y, out);
    return [
      ...Array.from({ length: 13 }, (_, i) =>
        puff(
          (i / 13) * Math.PI * 2,
          i % 2 ? 0.012 : -0.01,
          i % 2 ? 0.066 : 0.056,
          i,
        ),
      ),
      // A little trail of cloud down the back.
      puff(Math.PI - 0.22, -0.06, 0.046, 0),
      puff(Math.PI + 0.12, -0.1, 0.038, 1),
      puff(Math.PI - 0.12, -0.14, 0.028, 3),
      at(
        plate(starOutline(0.034), 0.012, hex(0xffe14d), 0.01),
        Math.PI + 0.1,
        0.012,
        0.1,
      ),
      at(plate(starOutline(0.034), 0.012, hex(0xffe14d), 0.01), 0, -0.02, 0.1),
    ];
  },
  "bow-tie": () => {
    const red = hex(0xf0394b);
    return [
      band(WHITE, 0.02),
      at(bow(0.085, red, hex(0xc92338), WHITE), 0, -0.012, 0.045),
      at(bow(0.125, red, hex(0xc92338), WHITE), Math.PI, 0.0, 0.05),
    ];
  },
  bandana: () => {
    const c = hex(0x2f6fe0);
    const spots = (angle: number, list: [number, number][]) =>
      list.map(([a, y]) =>
        at(
          bead([0, 0, 0], [0.013, 0.013, 0.006], WHITE, 0),
          angle + a,
          y,
          0.027,
        ),
      );
    return [
      band(c, 0.026, 0.02),
      corner(Math.PI, 0.85, 0.15, c, WHITE),
      corner(0, 0.75, 0.13, c, WHITE),
      ...spots(Math.PI, [
        [-0.45, -0.028],
        [0, -0.032],
        [0.45, -0.028],
        [-0.22, -0.065],
        [0.22, -0.065],
        [0, -0.1],
      ]),
      ...spots(0, [
        [-0.3, -0.035],
        [0.3, -0.035],
        [0, -0.07],
      ]),
    ];
  },
  "bell-collar": () => [
    band(hex(0xe8323f), 0.026, 0.018),
    ...[0.35, 0.65].map((t) =>
      loop(
        circle(NECK + 0.033, (t - 0.5) * 0.09, 20),
        [0, 1, 0],
        0.005,
        0.005,
        GOLD,
        { segments: 4 },
      ),
    ),
    at(bell(0.062, 2), 0, -0.055, 0.05),
    ...[-1, 0, 1].map((i) =>
      at(bell(i ? 0.044 : 0.06), Math.PI + i * 0.62, -0.022, 0.05),
    ),
  ],
  "flower-lei": () => {
    const cols = [0xff6fa8, 0xffe14d, 0xffffff, 0xff9a3c].map(hex);
    return [
      band(hex(0x46b04e), 0.012, 0.012),
      ...Array.from({ length: 13 }, (_, i) =>
        at(
          flower(
            cols[i % 4] as Color,
            i % 4 === 1 ? hex(0xff7a3c) : hex(0xffb52e),
            0.064,
          ).rotateZ(i),
          (i / 13) * Math.PI * 2,
          i % 2 ? 0.01 : -0.012,
          0.03,
        ),
      ),
    ];
  },
  "star-necklace": () => {
    const pale = hex(0xfff0a8);
    const star = (r: number, gem: Color) =>
      fuse(
        plate(starOutline(r, 0.52), r * 0.3, GOLD, r * 0.24),
        place(plate(starOutline(r * 0.62, 0.52), r * 0.3, pale, r * 0.26), [
          0,
          0,
          -r * 0.14,
        ]),
        bead([0, 0, -r * 0.5], r * 0.24, gem, 0),
      );
    const blue = hex(0x35c4ff);
    const pink = hex(0xff4fa0);
    return [
      band(hex(0xe8a814), 0.01, 0.01),
      ...Array.from({ length: 16 }, (_, i) =>
        at(
          bead([0, 0, 0], i % 2 ? 0.015 : 0.02, i % 2 ? pale : GOLD, 0),
          ((i + 0.5) / 16) * Math.PI * 2,
          0,
          0.016,
        ),
      ),
      at(star(0.085, blue), 0, -0.055, 0.04),
      at(star(0.115, pink), Math.PI, -0.04, 0.045),
      ...[-1, 1].flatMap((s) => [
        at(star(0.048, pink), s * 0.62, -0.03, 0.035),
        at(star(0.07, blue), Math.PI + s * 0.75, -0.022, 0.035),
      ]),
    ];
  },
  "carrot-tie": () => [
    band(hex(0x4db84a), 0.02),
    at(carrot(0.15), 0, -0.02, 0.045),
    at(carrot(0.18).rotateZ(0.3), Math.PI - 0.2, -0.01, 0.045),
    at(carrot(0.16).rotateZ(-0.35), Math.PI + 0.22, -0.01, 0.045),
  ],
  "shell-necklace": () => {
    const pink = hex(0xffa8b8);
    const cream = hex(0xffe9c9);
    const sea = hex(0x6fd3d0);
    const deep = hex(0xe8718c);
    return [
      band(hex(0xc99a5b), 0.009, 0.009),
      ...Array.from({ length: 12 }, (_, i) =>
        at(
          bead([0, 0, 0], 0.017, WHITE, 0),
          ((i + 0.5) / 12) * Math.PI * 2,
          0,
          0.014,
        ),
      ),
      ...(
        [
          [0, 0.068, pink, deep],
          [0.55, 0.048, sea, WHITE],
          [-0.55, 0.048, cream, hex(0xe0a860)],
          [Math.PI, 0.088, pink, deep],
          [Math.PI + 0.72, 0.066, cream, hex(0xe0a860)],
          [Math.PI - 0.72, 0.066, sea, WHITE],
        ] as [number, number, Color, Color][]
      ).map(([a, r, c, line]) => at(scallop(r, c, line), a, -0.03, 0.03)),
    ];
  },
};

export const NECK_IDS: readonly string[] = Object.keys(NECKS);

/** A thing on a neck, in torso space; null for an unknown id. */
export function neckGeometry(
  id: string,
  { matrix, wrap }: NeckLine,
  caped = false,
): BufferGeometry | null {
  const pieces = NECKS[id]?.().filter(
    (p) => !(caped && ("g" in p ? p.hangs : p.userData.hangs)),
  );
  if (!pieces) return null;
  /** The skin at a place, to hang on; what stands up follows the head less. */
  const reach = (a: number, y: number) => {
    const base = wrap.at(a, 0);
    const skin = wrap.at(a, y) || base;
    return y > 0
      ? base + 0.5 * (skin - base)
      : Math.min(base + Math.abs(y) * 2, skin);
  };
  const bent = pieces.map((piece) => {
    if (!("g" in piece))
      return bend(piece, (x, y, z) => {
        const a = Math.atan2(x, -z);
        const r = reach(a, y) + Math.hypot(x, z) - NECK;
        return [Math.sin(a) * r, y, -Math.cos(a) * r];
      });
    const { g, angle, y, out } = piece;
    const slope = Math.atan(
      (reach(angle, y - 0.03) - reach(angle, y + 0.01)) / 0.04,
    );
    const r = reach(angle, y) + out * Math.cos(slope);
    // Lies along the skin, so that it faces up from a level back.
    return place(
      g.rotateX(Math.max(-0.2, Math.min(1.1, slope))),
      [Math.sin(angle) * r, y + out * Math.sin(slope), -Math.cos(angle) * r],
      [0, -angle, 0],
    );
  });
  return fuse(...bent).applyMatrix4(matrix);
}
