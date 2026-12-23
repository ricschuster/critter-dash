/** Small props for the quirk jokes (src/view/quirks.ts), in unit metres. */
import {
  type BufferGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  TorusKnotGeometry,
  Vector2,
} from "three";
import { hex, mix } from "../critters/palette";
import {
  ball,
  blend,
  both,
  fuse,
  pair,
  place,
  rod,
  skin,
  smooth,
  sweep,
  type V3,
} from "../critters/sculpt";
import { bead, tint, turned } from "../critters/wearKit";
import { shapeStore, stick } from "./shapes";

const WHITE = hex(0xffffff);
const YELLOW = hex(0xffd93b);
const GREEN = hex(0x63c73e);
const PINK = hex(0xff7fae);

/** A flat round-edged disc, stretched to a length. */
const disc = (
  at: V3,
  [w, h, l]: V3,
  c: ReturnType<typeof hex>,
  seg = 24,
): BufferGeometry =>
  turned(
    [
      [0, -h],
      [w * 0.9, -h],
      [w, 0],
      [w * 0.9, h],
      [0, h],
    ],
    c,
    seg,
  )
    .scale(1, 1, l / w)
    .translate(...at);

/** A fat letter Z, standing up. */
const zed = (k: number, at: V3) => {
  const c = hex(0x7a5cff);
  const r = 0.028 * k;
  const w = 0.085 * k;
  const h = 0.1 * k;
  return place(
    fuse(
      stick([-w, h, 0], [w, h, 0], r, r, c, 6),
      stick([w, h, 0], [-w, -h, 0], r, r, c, 6),
      stick([-w, -h, 0], [w, -h, 0], r, r, c, 6),
    ),
    at,
  );
};

const SHAPES = {
  /** Lies across, ready to roll about x. */
  log: () => {
    const bark = hex(0x9a5f2e);
    const wood = hex(0xf0c98a);
    return fuse(
      turned(
        [
          [0.125, -0.42],
          [0.14, -0.38],
          [0.13, 0],
          [0.14, 0.38],
          [0.125, 0.42],
        ],
        (x, _y, z) =>
          Math.floor((Math.atan2(z, x) / Math.PI) * 5 + 5) % 2
            ? bark
            : hex(0x7c4820),
        14,
      ).rotateZ(Math.PI / 2),
      ...both(
        fuse(
          bead([0.42, 0, 0], [0.012, 0.125, 0.125], wood, 2),
          bead([0.43, 0, 0], [0.01, 0.06, 0.06], hex(0xd39a55), 1),
        ),
      ),
      bead([0.16, 0.15, 0], [0.09, 0.05, 0.05], GREEN, 1),
    );
  },
  apple: () =>
    fuse(
      bead([0, 0, 0], [0.15, 0.135, 0.15], hex(0xf2404a), 3),
      bead([-0.06, 0.09, 0.05], [0.035, 0.022, 0.035], WHITE, 1),
      stick([0, 0.12, 0], [0.02, 0.2, 0], 0.014, 0.012, hex(0x7c4820), 6),
      bead([0.075, 0.17, 0], [0.065, 0.018, 0.035], GREEN, 1),
    ),
  butterfly: () =>
    fuse(
      stick([0, 0, 0.08], [0, 0, -0.09], 0.02, 0.026, hex(0x4a2f6a)),
      ...both(
        fuse(
          bead([0.12, 0.05, -0.05], [0.11, 0.014, 0.085], hex(0xff6fb5), 2),
          bead([0.095, 0.03, 0.07], [0.075, 0.014, 0.065], YELLOW, 2),
          bead([0.14, 0.064, -0.05], [0.045, 0.01, 0.038], WHITE, 1),
        ),
      ),
    ),
  flower: () =>
    fuse(
      sweep(
        [
          [0, 0, 0],
          [0.02, 0.15, 0],
          [0, 0.3, 0],
        ],
        () => [0.02, 0.02],
        GREEN,
        { rings: 4, segments: 6 },
      ),
      bead([0.09, 0.1, 0], [0.08, 0.018, 0.04], GREEN, 1),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return bead(
          [Math.cos(a) * 0.1, 0.32, Math.sin(a) * 0.1],
          [0.066, 0.026, 0.066],
          i % 2 ? hex(0xff7ab8) : hex(0xffa6d2),
          1,
        );
      }),
      bead([0, 0.335, 0], [0.06, 0.045, 0.06], YELLOW, 2),
    ),
  /** A rainbow hoop to fly through. */
  hoop: () =>
    fuse(
      ...[0xff5f6d, 0xffd93b, 0x57d68d, 0x4fb8ff].map((c, i) =>
        tint(new TorusGeometry(0.62 - i * 0.05, 0.027, 6, 28), hex(c)),
      ),
    ),
  /** Little stars in a ring round the origin. */
  stars: () =>
    fuse(
      ...Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        const c = i % 2 ? hex(0xfff3a0) : YELLOW;
        return place(
          fuse(
            ...Array.from({ length: 5 }, (_, j) => {
              const b = (j / 5) * Math.PI * 2;
              return stick(
                [0, 0, 0],
                [Math.sin(b) * 0.075, 0, Math.cos(b) * 0.075],
                0.032,
                0.008,
                c,
                5,
              );
            }),
          ),
          [Math.cos(a) * 0.29, 0.02 * (i % 2), Math.sin(a) * 0.29],
        );
      }),
    ),
  /** Two white bow waves. */
  waves: () =>
    fuse(
      ...both(
        fuse(
          sweep(
            [
              [0.16, 0.05, -0.62],
              [0.36, 0.14, -0.3],
              [0.52, 0.1, 0.1],
              [0.62, 0.02, 0.5],
            ],
            (t) => {
              const r = 0.02 + 0.075 * Math.sin(Math.PI * (0.05 + 0.9 * t));
              return [r, r];
            },
            (t) => mix(WHITE, hex(0x9befff), smooth(0.4, 1, t)),
            { rings: 9, segments: 8 },
          ),
          bead([0.5, 0.2, -0.18], 0.045, WHITE),
          bead([0.64, 0.16, 0.08], 0.035, hex(0xc9f6ff)),
        ),
      ),
    ),
  /** A fan shell. */
  shell: () =>
    fuse(
      ...[-2, -1, 0, 1, 2].map((i) =>
        stick(
          [0, 0, 0.08],
          [i * 0.052, 0.012, -0.075 + Math.abs(i) * 0.02],
          0.016,
          0.04,
          i % 2 ? hex(0xffe3c2) : hex(0xff8f8a),
          7,
        ),
      ),
      bead([0, 0, 0.095], [0.045, 0.028, 0.025], hex(0xff8f8a)),
    ),
  /** A silly knot with two loose ends. */
  knot: () =>
    fuse(
      tint(
        new TorusKnotGeometry(0.105, 0.04, 54, 7, 2, 3).rotateX(Math.PI / 2),
        hex(0xff8fb8),
      ),
      ...both(
        stick([0.1, 0, 0], [0.27, 0.05, 0.06], 0.045, 0.03, hex(0xe0b07c)),
      ),
    ),
  /** A springy rock ledge. */
  ledge: () =>
    fuse(
      bead([0, 0, 0], [0.36, 0.06, 0.16], hex(0xd98a4e), 2),
      bead([0, 0.035, 0], [0.33, 0.045, 0.14], hex(0x7bd04f), 2),
      bead([-0.2, -0.05, 0.03], [0.12, 0.08, 0.1], hex(0xb56a38), 1),
      bead([0.17, -0.06, 0.02], [0.14, 0.07, 0.1], hex(0xc4783f), 1),
    ),
  /** Chips of rock flying out from the origin. */
  chips: () =>
    fuse(
      ...Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const r = 0.24 + 0.09 * (i % 3);
        return bead(
          [Math.cos(a) * r, 0.06 * (i % 2), Math.sin(a) * r],
          [0.05, 0.035, 0.04],
          i % 2 ? hex(0xe0a068) : hex(0xb56a38),
          0,
        );
      }),
    ),
  /** Hangs down from the origin along +z, with leaves. */
  vine: () =>
    fuse(
      sweep(
        [
          [0, 0, -0.9],
          [0.03, 0, -0.5],
          [-0.03, 0, 0],
          [0.02, 0, 0.45],
        ],
        () => [0.03, 0.03],
        hex(0x4fae3a),
        { rings: 10, segments: 7 },
      ),
      ...[-0.75, -0.5, -0.25, 0, 0.25, 0.42].map((z, i) =>
        bead(
          [i % 2 ? 0.085 : -0.085, 0.01, z],
          [0.085, 0.02, 0.05],
          i % 2 ? hex(0x8fdc52) : GREEN,
          1,
        ),
      ),
    ),
  zzz: () =>
    fuse(zed(1, [0, 0, 0]), zed(1.35, [0.2, 0.31, 0]), zed(1.75, [0, 0.69, 0])),
  fish: () => {
    const c = hex(0x4fc3ff);
    return fuse(
      bead([0, 0, 0], [0.07, 0.085, 0.17], c, 3),
      ...both(
        fuse(
          bead([0.05, 0.0, 0.2], [0.055, 0.03, 0.075], hex(0xffa53b), 1),
          bead([0.058, 0.03, -0.1], 0.026, WHITE, 1),
          bead([0.072, 0.033, -0.112], 0.015, hex(0x24161a), 0),
        ),
      ),
      bead([0, 0.085, 0.02], [0.018, 0.05, 0.07], hex(0xffa53b), 1),
    );
  },
  /** A wind cone that wraps a diving critter. */
  gust: () =>
    fuse(
      ...Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        const at = (r: number, z: number, w: number): V3 => [
          Math.cos(a + w) * r,
          0.4 + Math.sin(a + w) * r,
          z,
        ];
        return sweep(
          [
            at(0.12, -0.95, 0),
            at(0.38, -0.5, 0.35),
            at(0.5, 0.05, 0.75),
            at(0.56, 0.6, 1.2),
          ],
          (t) => {
            const r = 0.006 + 0.026 * Math.sin(Math.PI * t);
            return [r, r];
          },
          i % 2 ? hex(0xbdefff) : WHITE,
          { rings: 9, segments: 5 },
        );
      }),
    ),
  /** An autumn leaf lying flat and a little curled, stalk to the back. */
  leaf: () => {
    const c = hex(0xf2702c);
    const vein = hex(0xffc864);
    return fuse(
      sweep(
        [
          [0, 0.03, -0.24],
          [0, 0, -0.08],
          [0, 0, 0.06],
          [0, 0.025, 0.17],
        ],
        (t) => [0.008 + 0.125 * Math.sin(Math.PI * t ** 0.8) ** 0.85, 0.012],
        (t, a) => mix(c, hex(0xffa23c), (1 - Math.abs(Math.cos(a))) * (1 - t)),
        { rings: 9, segments: 10 },
      ),
      stick([0, 0.022, -0.17], [0, 0.012, 0.06], 0.004, 0.009, vein, 5),
      stick([0, 0.012, 0.06], [0, 0.06, 0.28], 0.009, 0.014, vein, 5),
      ...both(
        fuse(
          ...[-0.06, 0.03].map((z) =>
            stick(
              [0, 0.012, z],
              [0.075, 0.01, z - 0.06],
              0.008,
              0.004,
              vein,
              5,
            ),
          ),
        ),
      ),
    );
  },
  /** A turtle shell to stand on: rides flat, nose to the front. */
  board: () => {
    const plate = hex(0xeba63c);
    const glow = hex(0xffdb7d);
    return fuse(
      disc([0, -0.01, 0], [0.33, 0.028, 0.56], hex(0xf58a5c), 28),
      disc([0, 0.016, 0], [0.285, 0.02, 0.5], hex(0x2f5a50), 28),
      ...[-0.3, 0, 0.3].map((z) =>
        fuse(
          disc([0, 0.034, z], [0.13, 0.012, 0.13], plate, 6),
          disc([0, 0.044, z], [0.07, 0.01, 0.07], glow, 6),
        ),
      ),
      ...both(
        fuse(
          ...[-0.15, 0.15].map((z) =>
            disc([0.185, 0.034, z], [0.07, 0.01, 0.1], plate, 6),
          ),
        ),
      ),
    );
  },
  /** A wave that lifts what is on it: crest behind, foam down both sides. */
  swell: () => {
    const sea = hex(0x35b6ee);
    return fuse(
      bead([0, 0, 0.12], [0.5, 0.26, 0.68], sea, 3),
      ...both(
        sweep(
          [
            [0.16, 0.12, -0.55],
            [0.42, 0.16, -0.15],
            [0.55, 0.12, 0.3],
            [0.62, 0.03, 0.75],
          ],
          (t) => {
            const r = 0.03 + 0.07 * Math.sin(Math.PI * (0.08 + 0.9 * t));
            return [r, r];
          },
          (t) => mix(WHITE, hex(0x9befff), smooth(0.5, 1, t)),
          { rings: 9, segments: 8 },
        ),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        bead(
          [(i - 2) * 0.17, 0.1 + 0.03 * (i % 2), 0.68 - Math.abs(i - 2) * 0.05],
          [0.11, 0.08, 0.1],
          WHITE,
          1,
        ),
      ),
    );
  },
  /** A lily pad with its notch to the back and a flower at the side. */
  pad: () => {
    const pale = hex(0x8fe08a);
    const gap = 0.35;
    return fuse(
      tint(
        new LatheGeometry(
          [
            [0, -0.02],
            [0.4, -0.015],
            [0.46, 0.035],
            [0.42, 0.02],
            [0, 0.015],
          ].map(([x, y]) => new Vector2(x, y)),
          30,
          gap / 2,
          Math.PI * 2 - gap,
        ),
        hex(0x3fb56a),
      ),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = gap / 2 + 0.2 + (i / 7) * (Math.PI * 2 - gap - 0.4);
        return stick(
          [0, 0.02, 0],
          [Math.sin(a) * 0.4, 0.026, Math.cos(a) * 0.4],
          0.014,
          0.007,
          pale,
          5,
        );
      }),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return bead(
          [0.33 + Math.cos(a) * 0.055, 0.07, 0.12 + Math.sin(a) * 0.055],
          [0.045, 0.03, 0.045],
          hex(0xffa6d2),
          1,
        );
      }),
      bead([0.33, 0.09, 0.12], 0.035, YELLOW, 1),
    );
  },
  /** A plump little fly with big eyes, nose to the front. */
  fly: () =>
    fuse(
      bead([0, 0, 0.02], [0.075, 0.07, 0.1], hex(0x4a3f6b), 2),
      ...both(
        fuse(
          bead([0.045, 0.03, -0.08], 0.046, hex(0xff5f6d), 2),
          bead([0.055, 0.05, -0.115], 0.014, WHITE, 0),
          bead([0.12, 0.07, 0.05], [0.1, 0.012, 0.055], hex(0xd8f6ff), 1),
        ),
      ),
    ),
  /** One long tongue from the origin to z = -1, for stretching along z. */
  tongue: () =>
    fuse(
      stick([0, 0, 0.02], [0, 0, -0.95], 0.032, 0.026, hex(0xff6f8f), 8),
      bead([0, 0, -0.96], [0.06, 0.05, 0.045], hex(0xff8fa8), 2),
    ),
  /** A tree trunk along z, with rings of bark and a few leaves. */
  trunk: () => {
    const bark = hex(0xa9764a);
    const dark = hex(0x8a5a34);
    return fuse(
      turned(
        [
          [0.13, -0.95],
          [0.155, -0.5],
          [0.15, 0],
          [0.165, 0.5],
          [0.15, 0.8],
        ],
        (x, _y, z) =>
          Math.floor((Math.atan2(z, x) / Math.PI) * 4 + 4) % 2 ? bark : dark,
        14,
      ).rotateX(Math.PI / 2),
      place(
        fuse(
          disc([0, 0, 0], [0.13, 0.012, 0.13], hex(0xf0c98a), 14),
          disc([0, 0.012, 0], [0.065, 0.008, 0.065], hex(0xd39a55), 12),
        ),
        [0, 0, -0.955],
        [-Math.PI / 2, 0, 0],
      ),
      ...both(
        fuse(
          stick([0.1, 0.03, -0.62], [0.33, 0.1, -0.78], 0.035, 0.018, bark, 6),
          bead([0.36, 0.11, -0.84], [0.075, 0.025, 0.11], GREEN, 1),
          bead([0.45, 0.12, -0.74], [0.1, 0.025, 0.06], hex(0x8fdc52), 1),
        ),
      ),
    );
  },
  /** A plump heart standing up, facing the front and back. */
  heart: () => {
    const shape = blend(
      0.03,
      ...pair((s) => rod([0, -0.13, 0], [s * 0.075, 0.05, 0], 0.022, 0.08)),
    );
    return fuse(
      skin(shape, 5, hex(0xff4f7e), [0, -0.01, 0]),
      ...[-1, 1].map((z) =>
        bead([-0.09, 0.08, z * 0.068], [0.024, 0.03, 0.016], WHITE, 1),
      ),
    );
  },
  /** A sprig of round blue-green leaves on a red twig, standing up. */
  sprig: () =>
    fuse(
      stick([0, -0.2, 0], [0.01, 0.2, 0], 0.018, 0.012, hex(0xc4604a), 6),
      ...[-0.09, 0.01, 0.11].flatMap((y, i) =>
        [-1, 1].map((s) =>
          place(
            bead(
              [s * 0.095, 0, 0],
              [0.1, 0.066, 0.026],
              (i + (s > 0 ? 1 : 0)) % 2 ? hex(0x4fb59a) : hex(0x7fd6a8),
              2,
            ),
            [0, y, 0.03 * s],
            [0, 0, s * 0.55],
          ),
        ),
      ),
      bead([0.01, 0.23, 0], [0.045, 0.075, 0.02], hex(0x7fd6a8), 1),
    ),
  /** One ring of sound, facing forward. */
  ring: () => tint(new TorusGeometry(0.3, 0.032, 7, 30), hex(0x7af0ff)),
  /** A branch across, to hang from. */
  perch: () =>
    fuse(
      stick([-0.55, 0, 0], [0.5, 0.02, 0], 0.052, 0.04, hex(0x9a5f2e), 9),
      stick(
        [0.28, 0.02, 0],
        [0.44, 0.1, -0.16],
        0.025,
        0.014,
        hex(0x9a5f2e),
        6,
      ),
      bead([0.47, 0.11, -0.22], [0.06, 0.025, 0.095], GREEN, 1),
      bead([-0.52, 0.05, -0.06], [0.06, 0.025, 0.095], hex(0x8fdc52), 1),
      bead([0.52, 0.04, 0.03], [0.1, 0.025, 0.06], hex(0x8fdc52), 1),
    ),
  /** A soft white feather lying flat. */
  feather: () =>
    fuse(
      bead([0, 0, -0.03], [0.05, 0.014, 0.14], hex(0xfff6e4), 2),
      bead([0.012, 0, -0.1], [0.034, 0.016, 0.055], hex(0xe0a452), 1),
      stick([0, 0.012, -0.12], [0, 0, 0.17], 0.006, 0.01, hex(0xe8c08a), 5),
    ),
  /** A puddle of mud with a wave of it thrown up on both sides. */
  mud: () => {
    const mud = hex(0x8a5530);
    const wet = hex(0xb27843);
    return fuse(
      disc([0, 0.012, 0.1], [0.46, 0.012, 0.85], mud, 26),
      ...both(
        fuse(
          sweep(
            [
              [0.14, 0.05, -0.66],
              [0.38, 0.16, -0.32],
              [0.54, 0.13, 0.1],
              [0.6, 0.03, 0.55],
            ],
            (t) => {
              const r = 0.025 + 0.08 * Math.sin(Math.PI * (0.05 + 0.9 * t));
              return [r, r];
            },
            (t) => mix(wet, mud, smooth(0.3, 1, t)),
            { rings: 9, segments: 8 },
          ),
          bead([0.5, 0.27, -0.2], 0.05, mud),
          bead([0.66, 0.2, 0.06], 0.04, wet),
          bead([0.4, 0.31, -0.42], 0.034, wet),
        ),
      ),
    );
  },
  /** A small heap of earth with a hole in it. */
  mound: () =>
    fuse(
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return bead(
          [Math.cos(a) * 0.15, 0.02, Math.sin(a) * 0.13],
          [0.09, 0.065, 0.08],
          i % 2 ? hex(0x9a6236) : hex(0x7e4c2a),
          1,
        );
      }),
      bead([0, 0.01, 0], [0.12, 0.03, 0.1], hex(0x4a2a1a), 1),
    ),
  /** A knobbly truffle with a face of gold flecks. */
  truffle: () =>
    fuse(
      skin(
        blend(
          0.03,
          ball([0, 0, 0], [0.12, 0.108, 0.115]),
          ...Array.from({ length: 11 }, (_, i) => {
            const y = 1 - (2 * (i + 0.5)) / 11;
            const a = i * 2.39996;
            const s = Math.sqrt(1 - y * y) * 0.1;
            return ball([Math.cos(a) * s, y * 0.09, Math.sin(a) * s], 0.038);
          }),
        ),
        7,
        hex(0x6b4230),
      ),
      ...[0.4, 1.9, 3.3, 4.8].map((a, i) =>
        bead(
          [Math.cos(a) * 0.13, 0.03 + 0.04 * (i % 2), Math.sin(a) * 0.13],
          0.022,
          hex(0xffd98a),
          0,
        ),
      ),
    ),
  /** One golden paw print lying flat, toes to the front. */
  print: () =>
    fuse(
      bead([0, 0, 0.04], [0.08, 0.02, 0.068], YELLOW, 2),
      ...[-1.5, -0.5, 0.5, 1.5].map((i) =>
        bead(
          [i * 0.062, 0, -0.095 + Math.abs(i) * 0.035],
          [0.028, 0.018, 0.036],
          hex(0xffeb8a),
          1,
        ),
      ),
    ),
  /** A ball of wool with a loose end. */
  yarn: () => {
    const wool = hex(0xff5f8f);
    const pale = hex(0xff9dbb);
    const turn = (x: number, y: number, r: number, c: typeof wool) =>
      place(tint(new TorusGeometry(r, 0.021, 5, 20), c), [0, 0, 0], [x, y, 0]);
    return fuse(
      bead([0, 0, 0], 0.142, wool, 3),
      turn(0, 0, 0.138, pale),
      turn(0.5, 0.3, 0.138, wool),
      turn(1.5, 0.2, 0.139, pale),
      turn(1.1, 0.9, 0.138, wool),
      turn(0.3, 1.5, 0.139, pale),
      turn(2.2, 0.6, 0.138, pale),
      sweep(
        [
          [0.1, -0.1, 0.04],
          [0.24, -0.13, 0.1],
          [0.3, -0.11, 0.22],
          [0.2, -0.13, 0.33],
        ],
        () => [0.018, 0.018],
        pale,
        { rings: 9, segments: 5 },
      ),
    );
  },
  /** A golden ring of sound with a wavy edge, facing forward. */
  roar: () =>
    fuse(
      ...[0, 1].map((k) =>
        sweep(
          Array.from({ length: 41 }, (_, i): V3 => {
            const a = (i / 40) * Math.PI * 2 + 0.4;
            const r = 0.3 - 0.075 * k + 0.02 * Math.cos(a * 8);
            return [Math.cos(a) * r, Math.sin(a) * r, 0];
          }),
          () => [0.03 - 0.008 * k, 0.03 - 0.008 * k],
          k ? hex(0xfff0a0) : hex(0xffa62e),
          { rings: 80, segments: 5 },
        ),
      ),
    ),
  /** A hand mirror standing up, its glass to the back. */
  mirror: () => {
    const frame = hex(0xff7ab8);
    return fuse(
      place(
        fuse(
          disc([0, 0, 0], [0.17, 0.026, 0.2], frame, 24),
          disc([0, 0.02, 0], [0.135, 0.014, 0.162], hex(0xaeeaff), 24),
          place(
            bead([0, 0, 0], [0.022, 0.006, 0.075], WHITE, 1),
            [-0.05, 0.034, -0.05],
            [0, -0.5, 0],
          ),
        ),
        [0, 0, 0],
        [Math.PI / 2, 0, 0],
      ),
      stick([0, -0.18, 0], [0, -0.4, 0], 0.034, 0.042, frame, 8),
      bead([0, 0.215, 0], 0.036, YELLOW, 1),
    );
  },
  /** Two notes of a tune, standing up. */
  notes: () => {
    const note = (c: ReturnType<typeof hex>, at: V3, k: number) =>
      fuse(
        bead([0, 0, 0], [0.07, 0.052, 0.045], c, 2),
        stick([0.055, 0.01, 0], [0.055, 0.25, 0], 0.017, 0.017, c, 6),
        stick([0.055, 0.25, 0], [0.15, 0.17, 0], 0.028, 0.014, c, 6),
      )
        .scale(k, k, k)
        .translate(...at);
    return fuse(
      note(hex(0x7a5cff), [-0.05, 0, 0], 1),
      note(hex(0xff5f9f), [0.2, 0.2, 0], 0.8),
    );
  },
  /** A half peeled banana, standing up. */
  banana: () => {
    const peel = hex(0xffd23b);
    return fuse(
      sweep(
        [
          [0, -0.16, 0.02],
          [0, -0.05, -0.02],
          [0, 0.08, -0.01],
          [0, 0.18, 0.05],
        ],
        (t) => {
          const r = 0.05 * Math.sqrt(Math.max(0.1, 1 - (2 * t - 1) ** 4));
          return [r, r];
        },
        (t) => (t > 0.5 ? hex(0xfff6d2) : peel),
        { rings: 10, segments: 8, crisp: true },
      ),
      ...[0, 1, 2, 3].map((i) =>
        place(
          sweep(
            [
              [0, 0, 0.035],
              [0, 0.035, 0.075],
              [0, -0.01, 0.125],
              [0, -0.08, 0.13],
            ],
            (t) => [0.036 * (1.1 - t), 0.009],
            peel,
            { rings: 5, segments: 6 },
          ),
          [0, 0, -0.015],
          [0, (i * Math.PI) / 2 + 0.4, 0],
        ),
      ),
      stick([0, -0.15, 0.02], [0, -0.21, 0.04], 0.018, 0.014, hex(0x8a5a2a), 6),
    );
  },
  /** The empty peel, four flaps down. */
  peel: () =>
    fuse(
      bead([0, 0.05, 0], [0.034, 0.05, 0.034], hex(0xffc928), 1),
      stick([0, 0.08, 0], [0, 0.14, 0.01], 0.016, 0.013, hex(0x8a5a2a), 6),
      ...[0, 1, 2, 3].map((i) =>
        place(
          sweep(
            [
              [0, 0.06, 0.01],
              [0, 0.03, 0.08],
              [0, -0.05, 0.13],
              [0, -0.06, 0.2],
            ],
            (t) => [0.044 * (1.1 - t), 0.01],
            i % 2 ? hex(0xffdf62) : hex(0xffcf33),
            { rings: 5, segments: 6 },
          ),
          [0, 0, 0],
          [0, (i * Math.PI) / 2, 0],
        ),
      ),
    ),
  /** One round wave lying across the lane, foam on top. */
  crest: () =>
    fuse(
      bead([0, 0, 0], [0.36, 0.13, 0.13], hex(0x2fa9e8), 3),
      ...[-2, -1, 0, 1, 2].map((i) =>
        bead(
          [i * 0.125, 0.125 - 0.022 * i * i, 0.01 * (i % 2)],
          [0.08, 0.045, 0.06],
          i % 2 ? hex(0xd4f6ff) : WHITE,
          1,
        ),
      ),
    ),
  /** A beach ball. */
  "beach-ball": () => {
    const colours = [
      0xff5470, 0xffffff, 0xffd23b, 0xffffff, 0x35b6ee, 0xffffff,
    ];
    return fuse(
      ...colours.map((c, i) =>
        tint(
          new SphereGeometry(0.13, 4, 12, (i * Math.PI) / 3, Math.PI / 3),
          hex(c),
        ),
      ),
      bead([0, 0.127, 0], [0.034, 0.012, 0.034], hex(0xff5470), 1),
      bead([0, -0.127, 0], [0.034, 0.012, 0.034], hex(0xff5470), 1),
    );
  },
  /** A soft cloud of ink. */
  ink: () =>
    fuse(
      skin(
        blend(
          0.05,
          ball([0, 0, 0], [0.12, 0.1, 0.12]),
          ...Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return ball(
              [Math.cos(a) * 0.12, 0.02 * (i % 2), Math.sin(a) * 0.12],
              0.075,
            );
          }),
        ),
        6,
        (q) => mix(hex(0x4b2f8f), hex(0x8f6be0), smooth(0, 0.11, q.y)),
      ),
      bead([0.21, 0.08, 0.03], 0.035, hex(0x8f6be0)),
      bead([-0.16, 0.12, -0.12], 0.026, hex(0x6a48b8)),
    ),
  /** An open hand lying flat, fingers to the front, with rays of a clap. */
  five: () => {
    const glove = hex(0xffd93b);
    return fuse(
      bead([0, 0, 0.02], [0.06, 0.026, 0.06], glove, 2),
      ...[-1.5, -0.5, 0.5, 1.5].map((i) =>
        stick(
          [i * 0.03, 0, -0.02],
          [i * 0.044, 0, -0.115 + Math.abs(i) * 0.014],
          0.02,
          0.019,
          glove,
          6,
        ),
      ),
      ...[-1.5, -0.5, 0.5, 1.5].map((i) =>
        bead([i * 0.044, 0, -0.115 + Math.abs(i) * 0.014], 0.02, glove),
      ),
      stick([0.04, 0, 0.03], [0.095, 0, -0.01], 0.021, 0.019, glove, 6),
      bead([0.095, 0, -0.01], 0.02, glove),
      ...[-1, 0, 1].map((i) =>
        stick(
          [i * 0.085, 0, -0.165 + Math.abs(i) * 0.03],
          [i * 0.125, 0, -0.215 + Math.abs(i) * 0.045],
          0.012,
          0.007,
          WHITE,
          5,
        ),
      ),
    );
  },
  /** A small flat cloud to step on, with a star. */
  cloudlet: () =>
    fuse(
      skin(
        blend(
          0.018,
          ball([0, 0, 0], [0.12, 0.045, 0.08]),
          ball([-0.09, 0.012, 0.01], [0.058, 0.055, 0.058]),
          ball([0.095, 0.01, 0], [0.055, 0.05, 0.055]),
          ball([-0.02, 0.036, -0.03], [0.06, 0.052, 0.055]),
          ball([0.045, 0.03, 0.04], [0.056, 0.048, 0.052]),
          ball([-0.035, 0.012, 0.07], [0.05, 0.045, 0.045]),
        ),
        5,
        (q) => mix(hex(0xa8d4ff), WHITE, smooth(-0.03, 0.045, q.y)),
      ),
      ...[0, 1, 2, 3, 4].map((i) =>
        place(
          stick([0, 0, 0], [0, 0.042, 0], 0.017, 0.003, YELLOW, 5),
          [0.13, 0.07, 0.07],
          [0, 0, (i * Math.PI * 2) / 5],
        ),
      ),
    ),
  /** A string of party lights in loose loops, open in the middle. */
  lights: () => {
    const colours = [0xff4f5e, 0xffd23b, 0x46c8ff, 0x6fdc5a, 0xff8ad0];
    const at = (k: number, r = 1): V3 => {
      const a = k * Math.PI * 2 * 2.4;
      const w = 1 + 0.07 * Math.sin(a * 2.3);
      return [
        Math.cos(a) * 0.205 * w * r,
        -0.085 + 0.17 * k + 0.035 * Math.sin(a * 1.5),
        Math.sin(a) * 0.25 * w * r,
      ];
    };
    const n = 17;
    return fuse(
      sweep(
        Array.from({ length: 30 }, (_, i) => at(i / 29)),
        () => [0.0085, 0.0085],
        hex(0x2f7a4a),
        { rings: 74, segments: 5, carry: true },
      ),
      ...Array.from({ length: n }, (_, i) =>
        bead(
          at((i + 0.5) / n, 1.08),
          [0.026, 0.032, 0.026],
          hex(colours[i % colours.length] as number),
          1,
        ),
      ),
    );
  },
  /** A painted egg, standing up, 0.28 wide. */
  egg: () => {
    const paint = [0xff9ec4, 0xfff3c4, 0x7fdcc0, 0xffffff, 0xb9a0f2, 0xffd65c];
    const bands = [-0.115, -0.055, 0.005, 0.06, 0.12];
    const wide = (y: number) =>
      0.14 * Math.sqrt(Math.max(0, 1 - (y / 0.18) ** 2)) * (1 - 0.7 * y);
    const n = 24;
    const ys = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI;
      return -0.18 * Math.cos(a);
    });
    const rows = [...ys, ...bands.flatMap((b) => [b - 1e-4, b + 1e-4])];
    rows.sort((a, b) => a - b);
    return fuse(
      turned(
        rows.map((y): [number, number] => [wide(y), y]),
        (_x, y) => hex(paint[bands.filter((b) => y > b).length] as number),
        22,
      ),
      // Dots on the two broad pale bands.
      ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
        const a = (i / 7) * Math.PI * 2;
        return [
          [-0.086, 0xff7fae],
          [0.032, 0x55b8f0],
        ].map(([y, c]) => {
          const r = wide(y as number);
          return bead(
            [Math.cos(a) * r, y as number, Math.sin(a) * r],
            0.017,
            hex(c as number),
            1,
          );
        });
      }),
    );
  },
  /** A tuft of tall grass with two flowers. */
  tuft: () =>
    fuse(
      ...Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2;
        const r = 0.05 + 0.035 * (i % 3);
        const h = 0.12 + 0.03 * ((i * 5) % 4);
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        return stick(
          [x, 0, z],
          [x * 1.7, h, z * 1.7],
          0.018,
          0.004,
          i % 2 ? GREEN : hex(0x8be05a),
          5,
        );
      }),
      ...[
        [-0.1, 0.12, 0.09, 0xff8ad0],
        [0.12, 0.1, 0.07, 0xffffff],
      ].flatMap(([x, y, z, c]) => [
        bead([x as number, y as number, z as number], 0.018, YELLOW, 1),
        ...[0, 1, 2, 3, 4].map((k) => {
          const a = (k / 5) * Math.PI * 2;
          return bead(
            [
              (x as number) + Math.cos(a) * 0.027,
              (y as number) + Math.sin(a) * 0.027,
              (z as number) - 0.004,
            ],
            [0.017, 0.017, 0.009],
            hex(c as number),
            1,
          );
        }),
      ]),
    ),
  /** A round web like a doily, lying flat, a heart in the middle. */
  web: () => {
    const silk = hex(0xf4f0ff);
    const n = 8;
    const at = (i: number, r: number): V3 => {
      const a = (i / n) * Math.PI * 2;
      return [Math.sin(a) * r, 0, Math.cos(a) * r];
    };
    return fuse(
      ...Array.from({ length: n }, (_, i) =>
        stick([0, 0, 0], at(i, 0.29), 0.01, 0.008, silk, 5),
      ),
      ...Array.from({ length: n }, (_, i) => bead(at(i, 0.29), 0.02, silk)),
      // Threads that sag towards the middle.
      ...[0.13, 0.2, 0.27].flatMap((r) =>
        Array.from({ length: n }, (_, i) =>
          sweep(
            [at(i, r), at(i + 0.5, r * 0.82), at(i + 1, r)],
            () => [0.0085, 0.0085],
            silk,
            { rings: 4, segments: 4, carry: true },
          ),
        ),
      ),
      ...both(bead([0.022, 0.012, -0.012], [0.032, 0.02, 0.03], PINK, 1)),
      bead([0, 0.012, 0.016], [0.03, 0.02, 0.034], PINK, 1),
    );
  },
  /** One silk thread, 1 long, going forward. */
  strand: () => stick([0, 0, 0], [0, 0, -1], 0.011, 0.011, hex(0xf4f0ff), 6),
  /** A striped sock, opening up, toe to the front. */
  sock: () =>
    fuse(
      sweep(
        [
          [0, 0.13, 0.02],
          [0, 0.04, 0.02],
          [0, -0.05, 0.015],
          [0, -0.095, -0.03],
          [0, -0.1, -0.1],
        ],
        (t) => [0.046 + 0.006 * t, 0.046 + 0.004 * t],
        (t) => (Math.floor(t * 9) % 2 ? hex(0x3fc7c0) : hex(0xffd95a)),
        { rings: 27, segments: 10, crisp: true },
      ),
      tint(
        new TorusGeometry(0.044, 0.014, 6, 14)
          .rotateX(Math.PI / 2)
          .translate(0, 0.135, 0.02),
        hex(0xff7fae),
      ),
    ),
} satisfies Record<string, () => BufferGeometry>;

export type JokeShape = keyof typeof SHAPES;

const store = shapeStore<JokeShape>(SHAPES);
export const jokeShape = store.get;
export const releaseJokeShapes = store.release;
