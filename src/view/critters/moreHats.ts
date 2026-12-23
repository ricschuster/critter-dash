/**
 * The later hats: eight of the shop, one each of the cute and legendary sets,
 * and those of the festivals. Origin and axes as in hats.ts.
 */
import type { BufferGeometry, Color } from "three";
import { hex } from "./palette";
import { ear } from "./parts";
import { ball, blend, both, fuse, place, skin, sweep, type V3 } from "./sculpt";
import {
  bead,
  bend,
  flat,
  hoop,
  type Outline,
  outline,
  plate,
  pompom,
  starOutline,
  turned,
} from "./wearKit";

const WHITE = hex(0xffffff);
const GOLD = hex(0xffc62e);
const PALE_GOLD = hex(0xffe58a);

/** A band over the head from ear to ear, for things that stand on it. */
const headband = (c: Color, r = 0.014) =>
  sweep(
    [
      [-0.236, -0.16, 0],
      [-0.2, -0.03, 0],
      [0, 0.05, 0],
      [0.2, -0.03, 0],
      [0.236, -0.16, 0],
    ],
    () => [r, r * 1.8],
    c,
    { rings: 16, segments: 7 },
  );

/** A pointed drop standing on the origin. */
const flame = (w: number, h: number): Outline => [
  [0, 0],
  [w * 0.8, h * 0.18],
  [w, h * 0.4],
  [w * 0.62, h * 0.68],
  [w * 0.12, h],
  [-w * 0.3, h * 0.72],
  [-w * 0.95, h * 0.45],
  [-w * 0.8, h * 0.18],
];

/** Puts something made at the origin on a ring round the head, facing out. */
const around = (g: BufferGeometry, a: number, r: number, y: number) =>
  place(g, [-Math.sin(a) * r, y, -Math.cos(a) * r], [0, a, 0]);

const twist = (
  foot: V3,
  tip: V3,
  turns: number,
  wide: number,
  thick: number,
): V3[] =>
  Array.from({ length: turns * 8 + 1 }, (_, i): V3 => {
    const t = i / (turns * 8);
    const a = t * turns * Math.PI * 2;
    const r = wide * (1 - t) + thick * 0.1;
    return [
      foot[0] + (tip[0] - foot[0]) * t + Math.cos(a) * r,
      foot[1] + (tip[1] - foot[1]) * t,
      foot[2] + (tip[2] - foot[2]) * t + Math.sin(a) * r,
    ];
  });

export const MORE_HATS: Record<string, () => BufferGeometry> = {
  "sailor-cap": () => {
    const navy = hex(0x2546a8);
    return place(
      fuse(
        // The turned-up brim, then the soft top inside it.
        turned(
          [
            [0.205, -0.085],
            [0.232, -0.07],
            [0.252, 0.03],
            [0.235, 0.045],
            [0.205, 0.02],
          ],
          WHITE,
        ),
        turned(
          [
            [0.21, 0.0],
            [0.19, 0.07],
            [0.12, 0.105],
            [0, 0.115],
          ],
          hex(0xf1f4ff),
        ),
        hoop(0.245, 0.011, 0.0, navy),
        hoop(0.239, 0.011, -0.034, navy),
        bead([0, 0.125, 0], 0.036, hex(0xf0394b), 2),
        // A ribbon with two tails at the back.
        ...both(
          fuse(
            place(
              plate(
                [
                  [0, 0.012],
                  [0.07, 0.045],
                  [0.075, -0.03],
                  [0, -0.012],
                ],
                0.022,
                navy,
                0.008,
                [0.045, 0],
              ),
              [0.004, -0.03, 0.262],
            ),
            sweep(
              [
                [0.015, -0.035, 0.26],
                [0.05, -0.1, 0.3],
                [0.06, -0.18, 0.31],
              ],
              () => [0.024, 0.006],
              navy,
              { rings: 5, segments: 6 },
            ),
          ),
        ),
        bead([0, -0.03, 0.268], 0.02, hex(0x1b3480), 1),
      ),
      [0, 0, 0],
      [0.1, 0, 0.06],
    );
  },
  "cowboy-hat": () => {
    const hide = hex(0xb8733a);
    const dark = hex(0x7a4420);
    const brim = (x: number, y: number, z: number): V3 => {
      const side = (Math.abs(x) / 0.34) ** 2;
      return [
        x * (1 - 0.1 * side),
        y + 0.12 * side - 0.05 * (z / 0.34) ** 2,
        z,
      ];
    };
    return place(
      fuse(
        bend(
          fuse(
            turned(
              [
                [0.17, -0.045],
                [0.26, -0.05],
                [0.345, -0.05],
              ],
              hide,
              28,
            ),
            hoop(0.345, 0.013, -0.05, dark),
          ),
          brim,
        ),
        bend(
          turned(
            [
              [0.188, -0.06],
              [0.18, 0.05],
              [0.165, 0.13],
              [0.12, 0.17],
              [0.06, 0.176],
              [0, 0.176],
            ],
            hide,
            24,
          ),
          (x, y, z) => [
            x * (1 - 0.25 * Math.max(0, y) * 2),
            y - 0.06 * Math.exp(-((x / 0.05) ** 2)) * Math.max(0, y / 0.17),
            z * 1.04,
          ],
        ),
        hoop(0.186, 0.019, -0.012, hex(0xe8483f)),
        place(plate(starOutline(0.055), 0.014, GOLD, 0.014), [0, 0.012, -0.21]),
        place(plate(starOutline(0.04), 0.012, GOLD, 0.01), [0, 0.0, 0.212]),
      ),
      [0, 0, 0],
      [0.06, 0, 0],
    );
  },
  "chef-hat": () => {
    const puff = blend(
      0.03,
      ball([0, 0.14, 0], [0.17, 0.09, 0.17]),
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return ball([Math.sin(a) * 0.155, 0.15, Math.cos(a) * 0.155], 0.082);
      }),
      ball([0.01, 0.2, 0], [0.12, 0.08, 0.12]),
    );
    return place(
      fuse(
        turned(
          [
            [0.2, -0.085],
            [0.196, 0],
            [0.186, 0.1],
          ],
          hex(0xf3f5ff),
          24,
        ),
        hoop(0.202, 0.014, -0.08, hex(0xff8a5c)),
        skin(
          puff,
          6,
          (p) => hex(0xffffff).lerp(hex(0xd5dcf5), p.y < 0.12 ? 0.6 : 0),
          [0, 0.15, 0],
        ),
      ),
      [0, 0, 0],
      [0, 0, -0.08],
    );
  },
  "strawberry-hat": () => {
    const red = hex(0xf2334b);
    const wall = (y: number) =>
      0.236 * Math.sqrt(Math.max(0, 1 - ((y + 0.08) / 0.27) ** 2)) ** 0.85;
    const seeds = [0, 1, 2].flatMap((row) =>
      Array.from({ length: 10 - row * 2 }, (_, i) => {
        const y = -0.045 + row * 0.065;
        const a = ((i + row / 2) / (10 - row * 2)) * Math.PI * 2;
        return around(
          bead([0, 0, 0], [0.012, 0.018, 0.009], hex(0xffe27a), 0).rotateX(
            0.25 + row * 0.25,
          ),
          a,
          wall(y) + 0.002,
          y,
        );
      }),
    );
    const leaves = Array.from({ length: 6 }, (_, i) =>
      place(
        plate(flame(0.036, 0.14), 0.014, hex(0x3fae49), 0.006, [0, 0.055]),
        [0, 0.185, 0],
        [0, 0, 0],
      )
        .translate(0, -0.185, 0)
        .rotateX(-1.95)
        .rotateY((i / 6) * Math.PI * 2)
        .translate(0, 0.198, 0),
    );
    return fuse(
      turned(
        [-0.09, -0.05, 0, 0.05, 0.1, 0.14, 0.17, 0.19].map(
          (y): [number, number] => [y > 0.18 ? 0 : wall(y), y],
        ),
        red,
        24,
      ),
      hoop(0.232, 0.018, -0.088, hex(0xd61f3a)),
      ...seeds,
      ...leaves,
      sweep(
        [
          [0, 0.18, 0],
          [0, 0.22, 0],
          [0.025, 0.255, 0.01],
        ],
        (t) => [0.016 + 0.006 * t, 0.016 + 0.006 * t],
        hex(0x58c457),
        { rings: 4, segments: 7 },
      ),
    );
  },
  "frog-hood": () => {
    const green = hex(0x6cc644);
    const pale = hex(0xd8f59a);
    const dome = turned(
      Array.from({ length: 8 }, (_, i): [number, number] => {
        const a = (i / 7) * 1.62;
        return [0.272 * Math.sin(1.62 - a), -0.2 + 0.262 * Math.cos(1.62 - a)];
      }),
      green,
      26,
    );
    const eyes = both(
      fuse(
        bead([0.13, 0.055, -0.1], [0.075, 0.075, 0.066], green, 2),
        flat([0.135, 0.065, -0.152], [0.05, 0.052, 0.024], WHITE, 1),
        flat([0.133, 0.064, -0.17], [0.03, 0.034, 0.014], hex(0x20222c), 1),
        flat([0.124, 0.077, -0.183], [0.01, 0.011, 0.005], WHITE, 0),
        flat([0.17, -0.055, -0.206], [0.028, 0.017, 0.01], hex(0xff9aa8), 1),
      ),
    );
    return place(
      fuse(
        place(
          fuse(dome, hoop(0.272, 0.02, -0.21, pale)),
          [0, -0.2, 0],
          [0, 0, 0],
        )
          .translate(0, 0.4, 0)
          .rotateX(0.62)
          .translate(0, -0.2, 0),
        ...eyes,
        sweep(
          [
            [-0.085, -0.012, -0.236],
            [-0.03, -0.048, -0.258],
            [0.03, -0.048, -0.258],
            [0.085, -0.012, -0.236],
          ],
          () => [0.008, 0.008],
          hex(0x2f6b22),
          { rings: 7, segments: 5 },
        ),
      ),
      [0, 0, 0],
    );
  },
  "top-hat": () => {
    const felt = hex(0x3a2c5c);
    return place(
      fuse(
        turned(
          [
            [0.17, -0.05],
            [0.26, -0.055],
            [0.31, -0.03],
            [0.312, -0.018],
            [0.26, -0.038],
            [0.17, -0.036],
          ],
          felt,
          26,
        ),
        turned(
          [
            [0.178, -0.05],
            [0.17, 0.06],
            [0.185, 0.2],
            [0.196, 0.236],
            [0.184, 0.25],
            [0.17, 0.242],
            [0, 0.238],
          ],
          felt,
          26,
        ),
        turned(
          [
            [0.186, -0.034],
            [0.182, 0.028],
          ],
          hex(0xff4f8b),
          26,
        ),
        hoop(0.31, 0.009, -0.024, hex(0x6a55a0)),
        // A flower in the band and a bow behind.
        ...[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return bead(
            [0.09 + Math.sin(a) * 0.03, 0.004 + Math.cos(a) * 0.03, -0.174],
            [0.025, 0.025, 0.013],
            hex(0xffe14d),
            0,
          );
        }),
        bead([0.09, 0.004, -0.186], 0.016, WHITE, 1),
        ...both(
          bead([0.036, 0, 0.198], [0.036, 0.028, 0.016], hex(0xff4f8b), 1),
        ),
      ),
      [0, 0, 0],
      [0.03, 0, -0.1],
    );
  },
  "viking-helmet": () => {
    const steel = hex(0xb9c6d8);
    const bone = hex(0xfff1cf);
    const horn = sweep(
      [
        [0.2, 0.0, 0],
        [0.28, 0.02, 0],
        [0.345, 0.095, -0.01],
        [0.345, 0.205, -0.03],
        [0.31, 0.27, -0.045],
      ],
      (t) => [0.055 * (1 - t) + 0.01, 0.055 * (1 - t) + 0.01],
      (t) => (t > 0.72 ? hex(0xc99a5b) : bone),
      { rings: 7, segments: 9, crisp: true },
    );
    const rib = (turn: number) =>
      sweep(
        Array.from({ length: 7 }, (_, i): V3 => {
          const a = ((i - 3) / 3) * 1.4;
          return [0, -0.075 + 0.216 * Math.cos(a), 0.242 * Math.sin(a)];
        }),
        () => [0.024, 0.012],
        GOLD,
        { rings: 12, segments: 6 },
      ).rotateY(turn);
    return fuse(
      turned(
        [
          [0.236, -0.09],
          [0.232, -0.03],
          [0.2, 0.05],
          [0.13, 0.11],
          [0.06, 0.134],
          [0, 0.138],
        ],
        steel,
        24,
      ),
      hoop(0.237, 0.024, -0.082, GOLD),
      rib(0),
      ...Array.from({ length: 10 }, (_, i) =>
        around(
          bead([0, 0, 0], 0.012, PALE_GOLD, 0),
          ((i + 0.5) / 10) * Math.PI * 2,
          0.258,
          -0.082,
        ),
      ),
      bead([0, 0.142, 0], [0.034, 0.024, 0.034], GOLD, 1),
      ...both(
        fuse(
          horn,
          bead([0.205, 0.0, 0], [0.035, 0.066, 0.066], GOLD, 1).rotateZ(0.05),
        ),
      ),
    );
  },
  "unicorn-horn": () => {
    const hair = [hex(0xff8fc7), hex(0xb79bff), hex(0x7fd8ff), hex(0xffe27a)];
    const horn = (c: Color, phase: number) =>
      sweep(
        twist([0, 0, 0], [0, 0.31, 0], 5, 0.036, 0.03),
        (t) => [0.03 * (1 - t) + 0.006, 0.03 * (1 - t) + 0.006],
        c,
        { rings: 30, segments: 5 },
      ).rotateY(phase);
    return fuse(
      headband(hex(0xffc2dc), 0.012),
      place(horn(hex(0xffd75e), 0), [0, 0.0, -0.09], [-0.42, 0, 0]),
      place(
        turned(
          [
            [0.05, 0],
            [0, 0.29],
          ],
          hex(0xfff4c4),
          10,
        ),
        [0, 0.0, -0.09],
        [-0.42, 0, 0],
      ),
      // A mane that runs over the crown and down behind.
      ...[0, 1, 2, 3, 4, 5].map((i) => {
        const a = -0.1 + i * 0.36;
        const s = i % 2 ? 1 : -1;
        return sweep(
          [
            [0, -0.2 + 0.26 * Math.cos(a), 0.26 * Math.sin(a)],
            [
              s * 0.055,
              -0.2 + 0.315 * Math.cos(a + 0.12),
              0.315 * Math.sin(a + 0.12),
            ],
            [
              s * 0.085,
              -0.2 + 0.285 * Math.cos(a + 0.42),
              0.285 * Math.sin(a + 0.42),
            ],
          ],
          (t) => [0.042 * (1 - 0.7 * t), 0.036 * (1 - 0.7 * t)],
          hair[i % 4] as Color,
          { rings: 5, segments: 7 },
        );
      }),
      ...both(
        fuse(
          bead([0.075, 0.03, -0.085], 0.026, hex(0xff8fc7), 1),
          bead([0.115, 0.012, -0.07], 0.02, hex(0x7fd8ff), 1),
        ),
      ),
    );
  },
  "kitten-ears": () => {
    const fur = hex(0xffc2dc);
    const pink = hex(0xff6fa8);
    return fuse(
      headband(pink),
      ...both(
        place(
          ear(0.17, 0.085, fur, WHITE, { out: 0.3, inset: 0.6 }),
          [0.115, 0.012, 0],
        ),
      ),
      // A bow beside one ear.
      place(
        fuse(
          ...both(bead([0.036, 0, 0], [0.036, 0.028, 0.018], pink, 1)),
          bead([0, 0, -0.008], 0.018, hex(0xffe14d), 1),
        ),
        [0.03, 0.058, -0.012],
        [0, 0, -0.15],
      ),
    );
  },
  "phoenix-crown": () => {
    const reds = [hex(0xf0332d), hex(0xff7a1f), hex(0xffc22e), hex(0xfff0a0)];
    const feather = (a: number, h: number, lean: number) =>
      around(
        fuse(
          plate(flame(0.05, h), 0.016, reds[0] as Color, 0.008, [0, h * 0.4]),
          place(
            plate(flame(0.036, h * 0.74), 0.034, reds[1] as Color, 0.004, [
              0,
              h * 0.3,
            ]),
            [0, 0.005, 0],
          ),
          place(
            plate(flame(0.021, h * 0.46), 0.05, reds[2] as Color, 0.004, [
              0,
              h * 0.18,
            ]),
            [0, 0.01, 0],
          ),
        ).rotateX(-lean),
        a,
        0.178,
        -0.03,
      );
    const crest = [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2;
      const front = 0.5 + 0.5 * Math.cos(a);
      return feather(a, 0.17 + 0.13 * front, 0.35);
    });
    // Long tail feathers that trail down behind.
    const tails = [-1, 0, 1].flatMap((i) => {
      const end: V3 = [i * 0.16, -0.2 + Math.abs(i) * 0.04, 0.4];
      return [
        sweep(
          [
            [i * 0.05, -0.02, 0.18],
            [i * 0.1, 0.03, 0.27],
            [i * 0.14, -0.08, 0.36],
            end,
          ],
          (t) => [0.016 + 0.02 * t, 0.01],
          (t) => (t > 0.6 ? (reds[2] as Color) : (reds[0] as Color)),
          { rings: 7, segments: 6, crisp: true },
        ),
        bead(end, [0.036, 0.042, 0.018], hex(0x2fd0c8), 0),
      ];
    });
    return fuse(
      turned(
        [
          [0.182, -0.075],
          [0.2, -0.045],
          [0.186, -0.012],
        ],
        GOLD,
        28,
      ),
      hoop(0.186, 0.014, -0.075, PALE_GOLD),
      ...crest,
      ...tails,
      bead([0, -0.035, -0.205], [0.036, 0.042, 0.02], hex(0x2fd0c8), 1),
      ...both(bead([0.09, -0.04, -0.185], 0.018, hex(0xff4f6d), 1)),
    );
  },
  "santa-hat": () => {
    const red = hex(0xe5303a);
    return fuse(
      sweep(
        [
          [0, -0.09, 0],
          [0, 0.03, 0],
          [0.02, 0.13, 0.02],
          [0.1, 0.18, 0.09],
          [0.21, 0.11, 0.17],
          [0.25, 0.0, 0.21],
        ],
        (t) => {
          const r = 0.215 * (1 - t) ** 0.72 * (1 - 0.05 * t) + 0.022;
          return [r, r];
        },
        red,
        { rings: 14, segments: 18, cap: 0.2 },
      ),
      skin(
        blend(
          0.02,
          ...Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return ball(
              [Math.sin(a) * 0.2, -0.075, Math.cos(a) * 0.2],
              [0.07, 0.05, 0.07],
            );
          }),
        ),
        4,
        WHITE,
        [0, -0.075, 0],
        [1, 0.32, 1],
      ),
      pompom([0.255, -0.04, 0.215], 0.058, WHITE),
    );
  },
  "antler-band": () => {
    const horn = hex(0xa9713c);
    const branch = (points: V3[], r: number) =>
      sweep(points, (t) => [r * (1 - 0.45 * t), r * (1 - 0.45 * t)], horn, {
        rings: 4,
        segments: 6,
      });
    const leaf = hex(0x2f9e4f);
    return fuse(
      headband(hex(0xe5303a), 0.016),
      ...both(
        fuse(
          branch(
            [
              [0.105, 0.0, 0],
              [0.15, 0.1, 0.005],
              [0.235, 0.18, 0.0],
              [0.25, 0.29, -0.02],
            ],
            0.029,
          ),
          branch(
            [
              [0.14, 0.09, 0],
              [0.115, 0.15, -0.02],
              [0.12, 0.215, -0.035],
            ],
            0.024,
          ),
          branch(
            [
              [0.225, 0.17, 0],
              [0.29, 0.185, -0.01],
              [0.335, 0.235, -0.025],
            ],
            0.021,
          ),
          bead([0.088, 0.045, -0.012], 0.033, GOLD, 1),
          // Holly between the bells.
          place(
            plate(flame(0.026, 0.085), 0.014, leaf, 0.006, [0, 0.035]),
            [0.008, 0.055, -0.018],
            [0, 0, -1.15],
          ),
        ),
      ),
      ...[-0.02, 0.02].map((x) =>
        bead([x, 0.066, -0.032], 0.018, hex(0xff3b46), 1),
      ),
      bead([0, 0.09, -0.028], 0.018, hex(0xff3b46), 1),
    );
  },
  "bunny-ears": () => {
    const long = (bent: boolean) => {
      const path: V3[] = bent
        ? [
            [0, 0, 0],
            [0.015, 0.13, 0.01],
            [0.055, 0.215, -0.01],
            [0.13, 0.215, -0.045],
            [0.17, 0.14, -0.07],
          ]
        : [
            [0, 0, 0],
            [0.005, 0.12, 0.012],
            [0.02, 0.24, 0.012],
            [0.045, 0.36, 0.0],
          ];
      const wide = (t: number) =>
        0.05 * Math.sqrt(Math.max(0.05, 1 - (1.4 * t - 0.55) ** 2 * 1.3));
      const inner = path.map((p): V3 => [p[0], p[1], p[2] - 0.016]);
      return fuse(
        sweep(path, (t) => [wide(t), wide(t) * 0.5], WHITE, {
          rings: 10,
          segments: 10,
        }),
        sweep(inner, (t) => [wide(t) * 0.6, wide(t) * 0.36], hex(0xff9fc4), {
          rings: 9,
          segments: 7,
          span: [0.1, 0.9],
        }),
      );
    };
    return fuse(
      headband(hex(0x8fd3ff), 0.015),
      place(long(false), [-0.085, 0.02, 0], [0, 0, 0.14]),
      place(long(true), [0.085, 0.02, 0], [0, 0, -0.05]),
      ...[-1, 0, 1].map((i) =>
        bead(
          [i * 0.042, 0.062 - Math.abs(i) * 0.006, -0.02],
          0.022,
          i ? hex(0xffe14d) : hex(0xb79bff),
          1,
        ),
      ),
    );
  },
  "egg-hat": () => {
    // Bands of a painted egg, with a cracked edge below.
    const wall = (y: number) =>
      0.24 * Math.sqrt(Math.max(0, 1 - ((y + 0.05) / 0.33) ** 2)) ** 0.9;
    const cols = [
      hex(0xfff3d6),
      hex(0x7fd8ff),
      hex(0xffe14d),
      hex(0xff8fc7),
      hex(0xb79bff),
    ];
    const edges = [-0.045, 0.02, 0.085, 0.15, 0.21];
    const bands = edges.map((y, i) => {
      const top = edges[i + 1] ?? 0.28;
      return turned(
        [0, 1, 2].map((k): [number, number] => {
          const h = y + ((top - y) * k) / 2;
          return [i === 4 && k === 2 ? 0 : wall(h), h];
        }),
        cols[i] as Color,
        24,
      );
    });
    const crack = turned(
      [
        [0.243, -1],
        [0.24, -0.045],
      ],
      cols[0] as Color,
      24,
    );
    const p = crack.getAttribute("position");
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) < -0.5) {
        const a = Math.atan2(p.getX(i), p.getZ(i));
        const k = Math.round((a / (Math.PI * 2)) * 24);
        p.setY(i, k % 2 === 0 ? -0.125 : -0.068);
      }
    crack.computeVertexNormals();
    const dots = Array.from({ length: 10 }, (_, i) =>
      around(
        bead([0, 0, 0], [0.02, 0.02, 0.01], hex(0xff6fa8), 0).rotateX(0.2),
        (i / 10) * Math.PI * 2,
        wall(0.052) + 0.001,
        0.052,
      ),
    );
    return place(fuse(...bands, crack, ...dots), [0, 0, 0], [0.05, 0, -0.1]);
  },
  "ice-cream-hat": () => {
    const pink = hex(0xff9ecb);
    const scoop = blend(
      0.025,
      ball([0, -0.02, 0], [0.225, 0.13, 0.225]),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const low = i % 3 === 0 ? 0.115 : 0.08;
        return ball(
          [Math.sin(a) * 0.205, -low + 0.02, Math.cos(a) * 0.205],
          [0.056, 0.05 + low * 0.3, 0.056],
        );
      }),
    );
    const cone = (t: number) => 0.145 * (1 - t);
    const lines = [-1, 1].flatMap((way) =>
      [0, 1, 2, 3].map((i) =>
        sweep(
          Array.from({ length: 6 }, (_, k): V3 => {
            const t = (k / 5) * 0.9;
            const a = (i / 4) * Math.PI * 2 + way * t * 2.2;
            const r = cone(t) + 0.002;
            return [Math.sin(a) * r, 0.07 + t * 0.3, Math.cos(a) * r];
          }),
          () => [0.007, 0.007],
          hex(0xb8742e),
          { rings: 5, segments: 3 },
        ),
      ),
    );
    const dots = [hex(0xffe14d), hex(0x5ac8f5), hex(0x7be07f), WHITE];
    return place(
      fuse(
        skin(scoop, 4, pink, [0, -0.03, 0]),
        turned(
          [
            [0.15, 0.062],
            [0.145, 0.08],
            [0.07, 0.225],
            [0, 0.37],
          ],
          hex(0xeeb060),
          18,
        ),
        hoop(0.149, 0.016, 0.07, hex(0xd9934a)),
        ...lines,
        ...Array.from({ length: 12 }, (_, i) =>
          around(
            bead([0, 0, 0], [0.024, 0.009, 0.009], dots[i % 4] as Color, 0)
              .rotateZ(i * 1.3)
              .rotateX(0.5),
            (i / 12) * Math.PI * 2 + 0.2,
            0.214 - (i % 2) * 0.02,
            0.03 + (i % 2) * 0.024,
          ),
        ),
      ),
      [0, 0, 0],
      [0, 0, -0.16],
    );
  },
  "witch-hat": () => {
    const cloth = hex(0x3b2a55);
    const band = hex(0xff8a1f);
    return fuse(
      bend(
        fuse(
          turned(
            [
              [0.15, -0.035],
              [0.27, -0.055],
              [0.365, -0.05],
            ],
            cloth,
            28,
          ),
          hoop(0.363, 0.012, -0.05, hex(0x6b4aa0)),
        ),
        (x, y, z) => [x, y + 0.03 * Math.sin(Math.atan2(x, z) * 3), z],
      ),
      sweep(
        [
          [0, 0.03, 0],
          [0, 0.13, 0.0],
          [-0.015, 0.24, 0.03],
          [-0.07, 0.31, 0.09],
          [-0.15, 0.29, 0.14],
        ],
        (t) => [0.165 * (1 - t) ** 0.9 + 0.012, 0.165 * (1 - t) ** 0.9 + 0.012],
        cloth,
        { rings: 14, segments: 18 },
      ),
      turned(
        [
          [0.182, -0.045],
          [0.17, 0.035],
        ],
        band,
        24,
      ),
      // A square buckle, and a little moon behind.
      place(
        plate(
          [
            [-0.05, -0.044],
            [0.05, -0.044],
            [0.05, 0.044],
            [-0.05, 0.044],
          ],
          0.02,
          GOLD,
          0.004,
        ),
        [0, -0.002, -0.184],
        [0.1, 0, 0],
      ),
      place(
        plate(
          [
            [-0.026, -0.022],
            [0.026, -0.022],
            [0.026, 0.022],
            [-0.026, 0.022],
          ],
          0.034,
          cloth,
          0.003,
        ),
        [0, -0.002, -0.186],
        [0.1, 0, 0],
      ),
      place(
        plate(starOutline(0.044), 0.014, hex(0xffe14d), 0.012),
        [0, 0.0, 0.188],
      ),
      bead([-0.158, 0.285, 0.146], 0.024, hex(0xffe14d), 1),
    );
  },
  "pumpkin-hat": () => {
    const orange = hex(0xff8b1f);
    const deep = hex(0xe0650f);
    const body = bend(
      turned(
        [
          [0.215, -0.095],
          [0.248, -0.04],
          [0.25, 0.03],
          [0.215, 0.095],
          [0.13, 0.13],
          [0.05, 0.12],
          [0, 0.115],
        ],
        (x, _, z) =>
          orange
            .clone()
            .lerp(deep, 0.5 - 0.5 * Math.cos(Math.atan2(x, z) * 8 + Math.PI)),
        48,
      ),
      (x, y, z) => {
        const k = 1 - 0.075 * (0.5 - 0.5 * Math.cos(Math.atan2(x, z) * 8));
        return [x * k, y, z * k];
      },
    );
    const ink = hex(0x4a2410);
    const eye = outline(3, () => 0.038);
    return fuse(
      body,
      sweep(
        [
          [0, 0.11, 0],
          [0, 0.17, 0],
          [0.04, 0.215, 0.02],
        ],
        (t) => [0.034 - 0.01 * t, 0.034 - 0.01 * t],
        hex(0x4c9a3c),
        { rings: 5, segments: 8 },
      ),
      place(
        plate(
          outline(8, (a) => 0.055 + 0.018 * Math.cos(a * 4)),
          0.014,
          hex(0x5cb848),
          0.008,
        ),
        [-0.075, 0.142, -0.03],
        [1.35, 0, 0.3],
      ),
      ...both(place(plate(eye, 0.02, ink, 0.006), [0.085, 0.035, -0.236])),
      sweep(
        [
          [-0.085, -0.028, -0.236],
          [-0.03, -0.056, -0.25],
          [0.03, -0.056, -0.25],
          [0.085, -0.028, -0.236],
        ],
        () => [0.013, 0.012],
        ink,
        { rings: 8, segments: 6 },
      ),
    );
  },
};
