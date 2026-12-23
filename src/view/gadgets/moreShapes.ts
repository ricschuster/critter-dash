/**
 * Shapes of the nine gadgets of docs/design/11_playtest_wishes.md, section C.
 * Same units and rules as shapes.ts. Faces look back (+z), where the race
 * camera is, unless the joke is on the front.
 */
import { BufferAttribute, BufferGeometry, type Color } from "three";
import { hex, mix } from "../critters/palette";
import {
  ball,
  blend,
  both,
  fuse,
  place,
  skin,
  smooth,
  sweep,
  type V3,
} from "../critters/sculpt";
import { bead, hoop, turned } from "../critters/wearKit";
import { coil, halo, shapeStore, sheet, stick } from "./shapes";

const WHITE = hex(0xffffff);
const INK = hex(0x24161a);
const YELLOW = hex(0xffd02e);
const GOLD = hex(0xffc021);
const PINK = hex(0xff7ab8);

/** A round tube through points, `r` thick. */
const cord = (path: V3[], r: number, c: Color, rings = path.length * 2) =>
  sweep(path, () => [r, r], c, { rings, segments: 6 });

/** Two shiny eyes and a smile that look back, round a middle. */
const face = ([x, y, z]: V3, s: number, cheeks: Color) =>
  fuse(
    ...[-1, 1].flatMap((e) => [
      bead([x + e * 0.085 * s, y, z], [0.036 * s, 0.05 * s, 0.026 * s], INK, 1),
      bead(
        [x + (e * 0.085 + 0.012) * s, y + 0.02 * s, z + 0.022 * s],
        0.013 * s,
        WHITE,
        0,
      ),
      bead(
        [x + e * 0.15 * s, y - 0.05 * s, z - 0.022 * s],
        [0.032 * s, 0.022 * s, 0.02 * s],
        cheeks,
        1,
      ),
    ]),
    cord(
      [
        [x - 0.045 * s, y - 0.045 * s, z + 0.004 * s],
        [x, y - 0.075 * s, z + 0.006 * s],
        [x + 0.045 * s, y - 0.045 * s, z + 0.004 * s],
      ],
      0.011 * s,
      INK,
    ),
  );

/** A ball of flat square mirrors in party colours. */
function mirrorBall(r: number): BufferGeometry {
  const cols = [0xf4f8ff, 0xc9d4ee, 0xff8ad8, 0x7fe9ff, 0xffe66b, 0xb79bff];
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const rows = 6;
  const at = (a: number, b: number): V3 => [
    Math.cos(b) * r,
    Math.sin(b) * Math.cos(a) * r,
    Math.sin(b) * Math.sin(a) * r,
  ];
  for (let j = 0; j < rows; j++) {
    const n = Math.max(5, Math.round(11 * Math.sin((Math.PI * (j + 0.5)) / 6)));
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const b0 = (j / rows) * Math.PI;
      const b1 = ((j + 1) / rows) * Math.PI;
      const mid = at((a0 + a1) / 2, (b0 + b1) / 2);
      const c = hex(cols[(i * 5 + j * 2 + ((i * j) % 3)) % cols.length] ?? 0);
      const k = pos.length / 3;
      for (const p of [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]) {
        pos.push(...p);
        nor.push(mid[0] / r, mid[1] / r, mid[2] / r);
        col.push(c.r, c.g, c.b);
      }
      index.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  return g;
}

/** A five-pointed star with a fat middle, facing +z. */
const star = (at: V3, r: number, c: Color) =>
  fuse(
    ...Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2;
      const tip: V3 = [at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r, at[2]];
      return stick(at, tip, r * 0.42, r * 0.12, c, 5);
    }),
  );

const SHAPES = {
  /** A fat banana to sit on, nose up in front; the ground is y = 0. */
  banana: () => {
    const peel = hex(0xffd83a);
    const shade = hex(0xf2ae18);
    const brown = hex(0x6a4320);
    return fuse(
      sweep(
        [
          [0, 0.13, 0.62],
          [0, 0.09, 0.3],
          [0, 0.09, -0.2],
          [0, 0.2, -0.62],
          [0, 0.42, -0.86],
        ],
        (t) => {
          const r = 0.21 * Math.sin(Math.PI * (0.16 + 0.76 * t)) ** 0.7;
          return [r, r * 0.62];
        },
        (t, a) => mix(peel, shade, 0.5 + 0.5 * Math.cos(a * 5) * (1 - t)),
        { rings: 14, segments: 15 },
      ),
      stick([0, 0.4, -0.84], [0, 0.54, -0.93], 0.052, 0.04, hex(0xb9a02a)),
      bead([0, 0.55, -0.935], [0.045, 0.03, 0.045], brown),
      // The sticker every banana has.
      ...both(bead([0.165, 0.15, -0.38], [0.02, 0.05, 0.06], hex(0x3f8cff), 1)),
    );
  },
  /** One strip of peel along +x, cream inside, hinged at the origin. */
  bananaFlap: () => {
    const strip = (lift: number, wide: number, c: Color) =>
      sweep(
        [
          [-0.04, 0.02 + lift, 0],
          [0.12, 0.055 + lift, 0],
          [0.28, -0.03 + lift, 0],
          [0.42, -0.105 + lift, 0],
        ],
        (t) => [0.018, wide * (1 - 0.72 * t ** 1.6)],
        c,
        { rings: 8, segments: 8 },
      );
    return fuse(
      strip(0, 0.115, hex(0xffd02e)),
      strip(0.018, 0.088, hex(0xfff3c4)),
      bead([0.42, -0.1, 0], [0.035, 0.022, 0.03], hex(0x6a4320), 1),
    );
  },

  /** The folded keel and nose of a paper plane; the ground is y = 0. */
  paperPlane: () => {
    const keel = sheet(
      2,
      8,
      (u, v) => [
        (u * 2 - 1) * 0.055 * v,
        u === 0.5 ? 0.2 - 0.17 * smooth(0, 0.75, v) : 0.2,
        -0.98 + v * 1.62,
      ],
      (u) => (u === 0.5 ? hex(0xc9d6ea) : hex(0xc4daf5)),
    );
    return fuse(
      keel,
      bead([0, 0.2, -0.97], [0.022, 0.02, 0.05], hex(0xff5a5a), 1),
    );
  },
  /** The right wing, hinged on the keel, with half of a crayon face. */
  paperWing: () => {
    const paper = hex(0xe2f0ff);
    const edge = (v: number) => 0.05 * v + 0.47 * v ** 1.15;
    const z = (v: number) => -0.98 + v * 1.62;
    const line = hex(0x86bdf0);
    const crayon = hex(0x3b62e0);
    const y = 0.012;
    return fuse(
      sheet(
        4,
        8,
        (u, v) => [u * edge(v), 0, z(v)],
        (u) => (u > 0.9 ? hex(0x8fbcf0) : paper),
      ),
      ...[0.42, 0.56, 0.7].map((v) =>
        stick(
          [0.02, y, z(v)],
          [edge(v) * 0.94, y, z(v)],
          0.007,
          0.007,
          line,
          4,
        ),
      ),
      stick([0.05, y, z(0.2)], [0.13, y, z(0.95)], 0.007, 0.007, PINK, 4),
      // An eye with lashes, a scribbled cheek and half a grin.
      bead([0.29, y, 0.36], [0.062, 0.014, 0.08], crayon, 2),
      bead([0.305, y + 0.01, 0.33], [0.02, 0.012, 0.024], WHITE, 1),
      stick([0.34, y, 0.29], [0.38, y, 0.24], 0.011, 0.009, crayon, 4),
      cord(
        [
          [0.36, y, 0.5],
          [0.43, y, 0.47],
          [0.37, y, 0.54],
          [0.45, y, 0.51],
          [0.4, y, 0.57],
        ],
        0.011,
        hex(0xff6f8e),
        12,
      ),
      cord(
        [
          [0, y, 0.595],
          [0.1, y, 0.58],
          [0.2, y, 0.53],
          [0.25, y, 0.47],
        ],
        0.016,
        hex(0xf0503c),
      ),
    );
  },
  /** The dashes that a drawn plane leaves behind, with a loop in them. */
  crayonLoop: () => {
    const at = (t: number): V3 => {
      const a = smooth(0.2, 0.8, t) * Math.PI * 2;
      return [
        0.12 * Math.sin(a * 0.5),
        0.17 * (1 - Math.cos(a)),
        t * 0.6 + 0.17 * Math.sin(a),
      ];
    };
    return fuse(
      ...Array.from({ length: 11 }, (_, i) =>
        stick(at(i / 11), at((i + 0.55) / 11), 0.019, 0.019, hex(0x4f7bff), 5),
      ),
    );
  },

  /** The finger loop of a yo-yo, on a paw. */
  yoyoRing: () =>
    fuse(
      hoop(0.084, 0.024, 0.055, hex(0x36c26e)),
      bead([0, 0.04, -0.09], 0.03, hex(0x9bf0a8), 1),
    ),
  /** One unit of string along -z. */
  yoyoString: () => stick([0, 0, 0], [0, 0, -1], 0.012, 0.012, WHITE, 5),
  /** Two halves on an axle along x, with a star on each. */
  yoyo: () => {
    const half = turned(
      [
        [0.02, 0.012],
        [0.1, 0.016],
        [0.132, 0.034],
        [0.128, 0.064],
        [0.085, 0.084],
        [0.001, 0.088],
      ],
      (x, _y, z) => (Math.hypot(x, z) > 0.1 ? hex(0xff3f5e) : hex(0xff7a4a)),
      18,
    ).rotateZ(-Math.PI / 2);
    return fuse(
      ...both(
        fuse(
          half,
          place(
            star([0, 0, 0], 0.07, YELLOW),
            [0.09, 0, 0],
            [0, Math.PI / 2, 0],
          ),
        ),
      ),
      stick([-0.03, 0, 0], [0.03, 0, 0], 0.024, 0.024, WHITE, 8),
    );
  },

  /** The bell of a jellyfish on a back, its happy face to the camera. */
  jellyBell: () => {
    const a = hex(0xff9be0);
    const b = hex(0xa86bff);
    const dome = blend(
      0.05,
      ball([0, 0.27, 0.02], [0.25, 0.23, 0.24]),
      ball([0, 0.17, 0.02], [0.275, 0.07, 0.265]),
    );
    const frill = Array.from({ length: 12 }, (_, i) => {
      const t = (i / 12) * Math.PI * 2;
      return bead(
        [Math.sin(t) * 0.25, 0.125, 0.02 + Math.cos(t) * 0.24],
        [0.066, 0.045, 0.066],
        i % 2 ? WHITE : hex(0xffd0f2),
        1,
      );
    });
    return fuse(
      skin(dome, 5, (p) => mix(b, a, smooth(0.14, 0.42, p.y)), [0, 0.24, 0.02]),
      ...frill,
      place(
        face([0, 0, 0], 1.3, hex(0xff5fa8)),
        [0, 0.355, 0.24],
        [-0.5, 0, 0],
      ),
      bead([-0.1, 0.43, 0.07], [0.05, 0.025, 0.04], WHITE, 1),
      bead([0.09, 0.45, -0.03], [0.026, 0.016, 0.026], WHITE, 1),
    );
  },
  /** Its wavy arms, which hold on to the rider. */
  jellyArms: () =>
    fuse(
      ...[-0.9, -0.45, 0, 0.45, 0.9].map((a, i) => {
        const x = Math.sin(a);
        const z = Math.cos(a);
        return sweep(
          [0, 0.3, 0.6, 1].map((t): V3 => {
            const w = 0.04 * Math.sin(t * 7 + i * 1.7);
            return [
              x * (0.17 + 0.12 * t) + w,
              0.13 - 0.3 * t,
              0.02 + z * (0.16 + 0.24 * t),
            ];
          }),
          (t) => [0.036 - 0.018 * t, 0.036 - 0.018 * t],
          (t) => mix(hex(0xc58bff), hex(0xffc1ee), t),
          { rings: 9, segments: 6 },
        );
      }),
    ),
  /** A splash of water drops round the origin. */
  squirt: () =>
    fuse(
      ...(
        [
          [0, 0, 0, 0.075],
          [0.1, 0.05, 0.06, 0.05],
          [-0.09, 0.06, 0.03, 0.055],
          [0.02, -0.09, 0.07, 0.045],
          [-0.05, -0.05, -0.08, 0.04],
        ] as const
      ).map(([x, y, z, r], i) =>
        bead([x, y, z], r, i % 2 ? WHITE : hex(0x7fdcff), 1),
      ),
    ),

  /** A red cap to sit on, a face at its back; its underside is the origin. */
  mushroomCap: () => {
    const cap = blend(
      0.04,
      ball([0, 0.03, 0], [0.37, 0.12, 0.42]),
      ball([0, 0.05, 0], [0.28, 0.12, 0.32]),
    );
    const dots: [number, number, number][] = [
      [0.85, 1.2, 0.062],
      [-0.85, 1.2, 0.062],
      [1.7, 1.12, 0.07],
      [-1.7, 1.12, 0.07],
      [2.6, 1.18, 0.066],
      [-2.6, 1.18, 0.066],
    ];
    return fuse(
      skin(
        cap,
        5,
        (p) =>
          p.y < 0 ? hex(0xffe9cf) : mix(hex(0xe5273e), hex(0xff5555), p.y * 6),
        [0, 0.03, 0],
        [1, 0.6, 1.1],
      ),
      place(face([0, 0, 0], 1.35, WHITE), [0, 0.1, 0.395], [-0.75, 0, 0]),
      ...dots.map(([a, tilt, r]) => {
        const s = Math.sin(tilt);
        return place(
          bead([0, 0, 0], [r, 0.02, r], WHITE, 2),
          [
            Math.sin(a) * 0.345 * s,
            0.03 + 0.125 * Math.cos(tilt) + 0.05,
            Math.cos(a) * 0.39 * s,
          ],
          [Math.cos(a) * 0.75, 0, -Math.sin(a) * 0.75],
        );
      }),
    );
  },
  /** A stout stem; it hangs under the cap. */
  mushroomStem: () =>
    fuse(
      skin(
        blend(
          0.05,
          ball([0, 0.09, 0.02], [0.2, 0.13, 0.24]),
          ball([0, 0.02, 0.02], [0.22, 0.06, 0.26]),
        ),
        4,
        (p) => mix(hex(0xf3d7b2), hex(0xfff3e0), smooth(0, 0.14, p.y)),
        [0, 0.07, 0.02],
      ),
    ),
  /** The spring under the stem, 0.1 tall. */
  pogoSpring: () =>
    fuse(
      coil(0.15, 0.1, 2, 0.02, hex(0x8b97b8)),
      hoop(0.17, 0.022, 0.012, hex(0x46c46a)),
    ),
  pogoRing: () => {
    const c = hex(0xfff2b0);
    const g = halo(c);
    const p = g.getAttribute("position");
    const col = g.getAttribute("color");
    // Only a ring of dust: clear in the middle too.
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      col.setW(i, r > 0.6 && r < 0.9 ? 0.9 : 0);
    }
    return g;
  },

  /** A string from the back up to the balloon. */
  beeString: () =>
    fuse(
      cord(
        [
          [0, 0, 0],
          [0.02, 0.14, 0.03],
          [-0.015, 0.28, 0.05],
          [0, 0.42, 0.06],
        ],
        0.013,
        hex(0xff7a7a),
      ),
      hoop(0.06, 0.02, 0.015, hex(0xff5a5a)),
    ),
  /** A round bee in a flying cap and goggles; its middle is the origin. */
  bee: () => {
    const r = 0.255;
    const cap = hex(0x9a5a2e);
    const dark = hex(0x4a2f2a);
    const edges = [0.045, 0.105, 0.165, 0.225];
    const stripe = (y: number) =>
      (y > 0.045 && y < 0.105) || (y > 0.165 && y < 0.225);
    const long = r * 1.08;
    const rings = [
      ...Array.from({ length: 13 }, (_, i) => -Math.cos((i / 12) * Math.PI)),
      ...edges.flatMap((e) => [(e - 0.001) / long, (e + 0.001) / long]),
    ]
      .sort((a, b) => a - b)
      .map((u): [number, number] => [
        Math.max(0.001, Math.sqrt(Math.max(0, 1 - u * u)) * r),
        u * long,
      ]);
    const goggle = (s: number) =>
      fuse(
        place(
          hoop(0.066, 0.02, 0, GOLD),
          [s * 0.082, 0.07, -0.232],
          [1.35, 0, 0],
        ),
        bead([s * 0.082, 0.07, -0.228], [0.06, 0.06, 0.02], WHITE, 1),
        bead([s * 0.07, 0.06, -0.25], [0.028, 0.034, 0.014], INK, 1),
        // Frowning: flying is no joke.
        stick(
          [s * 0.03, 0.125, -0.26],
          [s * 0.135, 0.17, -0.225],
          0.018,
          0.014,
          dark,
          5,
        ),
      );
    return fuse(
      // Turned, as that keeps the edges of the stripes sharp.
      turned(rings, (_x, y) => (stripe(y) ? dark : YELLOW), 24).rotateX(
        Math.PI / 2,
      ),
      // The leather cap, with its strap round the back of the head.
      skin(
        ball([0, 0.055, -0.1], [0.225, 0.216, 0.17]),
        4,
        cap,
        [0, 0.055, -0.1],
      ),
      goggle(-1),
      goggle(1),
      cord(
        [
          [-0.05, -0.05, -0.27],
          [0, -0.035, -0.275],
          [0.05, -0.05, -0.27],
        ],
        0.012,
        INK,
      ),
      // A cork on the sting, as it is still a balloon.
      stick([0, 0, 0.25], [0, 0.01, 0.35], 0.03, 0.012, dark, 6),
      stick([0, 0.01, 0.315], [0, 0.012, 0.4], 0.05, 0.06, hex(0xd9a066), 8),
      ...both(
        fuse(
          cord(
            [
              [0.06, 0.24, -0.12],
              [0.1, 0.34, -0.16],
              [0.15, 0.38, -0.2],
            ],
            0.012,
            dark,
          ),
          bead([0.155, 0.385, -0.2], 0.032, YELLOW, 1),
        ),
      ),
    );
  },
  /** A long red scarf that streams back from the neck at the origin. */
  beeScarf: () => {
    const red = hex(0xf23b4b);
    const tail = (s: number, l: number) =>
      sweep(
        [
          [s * 0.1, 0.2, 0.06],
          [s * 0.2, 0.25, 0.22],
          [s * 0.24, 0.2, 0.22 + l * 0.5],
          [s * 0.3, 0.26, 0.22 + l],
        ],
        () => [0.052, 0.014],
        (t) => (Math.floor(t * 9) % 3 === 2 ? WHITE : red),
        { rings: 14, segments: 6, crisp: true },
      );
    return fuse(
      place(hoop(0.225, 0.04, 0, red), [0, 0, 0.08], [Math.PI / 2, 0, 0]),
      tail(1, 0.42),
      tail(0.55, 0.3),
    );
  },
  beeWing: () =>
    fuse(
      bead([0.16, 0.09, 0.02], [0.17, 0.02, 0.1], hex(0xd8f4ff), 2),
      bead([0.12, 0.06, 0.13], [0.11, 0.018, 0.07], WHITE, 2),
    ),

  /** A fat teapot strapped on, its spout pointing back. */
  teapot: () => {
    const china = hex(0xf6fbff);
    const blue = hex(0x3f7be8);
    const body = blend(
      0.05,
      ball([0, 0.22, 0], [0.235, 0.205, 0.235]),
      ball([0, 0.06, 0], [0.15, 0.05, 0.16]),
    );
    const flower = (a: number) =>
      place(
        fuse(
          ...Array.from({ length: 5 }, (_, i) => {
            const b = (i / 5) * Math.PI * 2;
            return bead(
              [Math.cos(b) * 0.042, Math.sin(b) * 0.042, 0],
              [0.03, 0.03, 0.014],
              PINK,
              1,
            );
          }),
          bead([0, 0, 0.008], [0.024, 0.024, 0.016], YELLOW, 1),
        ),
        [Math.sin(a) * 0.232, 0.22, Math.cos(a) * 0.232],
        [0, a, 0],
      );
    return fuse(
      skin(
        body,
        6,
        (p) => (p.y > 0.315 || p.y < 0.09 ? blue : china),
        [0, 0.2, 0],
      ),
      hoop(0.2, 0.016, 0.325, GOLD),
      // The spout, wide open at its gold lip.
      sweep(
        [
          [0, 0.15, 0.16],
          [0, 0.17, 0.31],
          [0, 0.28, 0.39],
          [0, 0.36, 0.5],
        ],
        (t) => [0.085 - 0.03 * t, 0.085 - 0.03 * t],
        (t) => (t > 0.86 ? GOLD : t > 0.7 ? blue : china),
        { rings: 12, segments: 10, crisp: true, cap: 0.2 },
      ),
      cord(
        [
          [0, 0.33, -0.17],
          [0, 0.38, -0.33],
          [0, 0.22, -0.39],
          [0, 0.11, -0.2],
        ],
        0.032,
        blue,
        10,
      ),
      ...[-0.85, 0.85, 1.75, -1.75].map(flower),
      // Two little fins make it a rocket.
      ...both(
        place(
          bead([0, 0, 0], [0.12, 0.025, 0.09], hex(0xff4a6a), 2),
          [0.27, 0.13, 0.1],
          [0, -0.5, -0.2],
        ),
      ),
    );
  },
  /** Its lid; the rim is the origin. */
  teapotLid: () =>
    fuse(
      turned(
        [
          [0.175, -0.012],
          [0.17, 0.015],
          [0.12, 0.055],
          [0.04, 0.075],
          [0.001, 0.078],
        ],
        (_x, y) => (y < 0.006 ? GOLD : hex(0x3f7be8)),
        18,
      ),
      bead([0, 0.105, 0], 0.045, GOLD, 1),
    ),
  steam: () =>
    fuse(
      bead([0, 0, 0], 0.13, WHITE, 2),
      bead([0.1, 0.03, 0.02], 0.09, hex(0xf0f6ff), 1),
      bead([-0.09, 0.05, 0.01], 0.095, WHITE, 1),
      bead([0.02, 0.1, -0.02], 0.08, hex(0xf0f6ff), 1),
    ),
  /** A white jet with a warm start, base at the origin, blowing along +z. */
  steamJet: () =>
    turned(
      [
        [0.001, -0.04],
        [0.05, 0],
        [0.085, 0.12],
        [0.12, 0.28],
        [0.09, 0.44],
        [0.001, 0.52],
      ],
      (_x, y) => mix(hex(0xffd98a), WHITE, smooth(0, 0.22, y)),
      12,
    ).rotateX(Math.PI / 2),

  /** A soap bubble of radius 1, in the colours of soap. */
  bubble: () => {
    const cols = [0x9fe8ff, 0xffb5ef, 0xfff2a6, 0xb4ffd9].map(hex);
    return skin(ball([0, 0, 0], 1), 8, (p) => {
      const u = 2 + 1.4 * Math.sin(p.y * 3 + p.x * 2.2) + p.z * 0.6;
      const i = Math.floor(u);
      const at = (n: number) => cols[((n % 4) + 4) % 4] as Color;
      return mix(at(i), at(i + 1), u - i);
    });
  },
  /** A sleepy little moon in a nightcap, looking back. */
  moon: () => {
    const c = hex(0xffe27a);
    const crater = hex(0xf2c44e);
    return fuse(
      bead([0, 0, 0], 0.155, c, 4),
      bead([-0.095, 0.05, 0.105], [0.03, 0.03, 0.018], crater, 1),
      bead([0.1, -0.085, 0.085], [0.034, 0.034, 0.018], crater, 1),
      ...both(
        cord(
          [
            [0.03, 0.02, 0.152],
            [0.056, 0.004, 0.148],
            [0.085, 0.02, 0.135],
          ],
          0.011,
          INK,
        ),
      ),
      bead([0, -0.05, 0.147], [0.02, 0.024, 0.014], INK, 1),
      hoop(0.12, 0.032, 0.105, WHITE),
      sweep(
        [
          [0, 0.1, 0],
          [0.02, 0.22, 0],
          [0.12, 0.27, 0.02],
          [0.2, 0.17, 0.05],
        ],
        (t) => [0.118 * (1 - t) + 0.014, 0.118 * (1 - t) + 0.014],
        (t) => (Math.floor(t * 7) % 2 ? hex(0x9db7ff) : hex(0x5a6be8)),
        { rings: 14, segments: 10, crisp: true },
      ),
      bead([0.205, 0.15, 0.052], 0.04, WHITE, 1),
    );
  },
  /** Small stars on a ring, just inside the bubble. */
  moonStars: () =>
    fuse(
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const at: V3 = [
          Math.sin(a) * 0.5,
          0.16 * Math.sin(i * 2.4),
          Math.cos(a) * 0.6,
        ];
        return star(at, 0.05 + 0.012 * (i % 2), i % 2 ? WHITE : YELLOW);
      }),
    ),

  /** A purple roller skate without wheels, laced and with a gold stripe. */
  skate: () => {
    const boot = hex(0xb04df0);
    const s = blend(
      0.03,
      ball([0, 0.018, -0.03], [0.096, 0.058, 0.125]),
      ball([0, 0.07, 0.025], [0.083, 0.095, 0.083]),
    );
    return fuse(
      skin(s, 3, boot, [0, 0.035, -0.01]),
      skin(
        ball([0, -0.028, -0.02], [0.105, 0.022, 0.14]),
        2,
        GOLD,
        [0, -0.028, -0.02],
      ),
      hoop(0.082, 0.026, 0.14, hex(0xff8ad8)),
      bead([0, 0.05, -0.125], [0.05, 0.03, 0.035], hex(0xff8ad8), 1),
      stick([0, 0.03, 0.02], [0.135, 0.03, 0.02], 0.022, 0.022, GOLD, 6),
    );
  },
  /** A mirror ball that turns on an axle along x. */
  mirrorBall: () => mirrorBall(0.105),
  /** The lights it throws on the ground, one colour each. */
  discoSpots: () =>
    fuse(
      ...[0xff5fd0, 0x5fe8ff, 0xffe14d, 0x9d6bff, 0x7dff8a, 0xff8a4d].map(
        (c, i) => {
          const a = (i / 6) * Math.PI * 2;
          const r = 0.17 + 0.03 * (i % 2);
          return halo(hex(c))
            .scale(r, 1, r)
            .translate(Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52);
        },
      ),
    ),
} satisfies Record<string, () => BufferGeometry>;

export type MoreShapeName = keyof typeof SHAPES;

export const moreGadgetShapes = {
  ...shapeStore<MoreShapeName>(SHAPES),
  has: (name: string): name is MoreShapeName => name in SHAPES,
};
