/**
 * Gadget shapes, built once and shared by everyone who wears them. Units and
 * axes are those of the attach slots (header of critterModels.ts): paws are
 * about 0.15 wide, +y is up, -z is forward.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  type Color,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { hex, mix } from "../critters/palette";
import {
  ball,
  blend,
  both,
  fuse,
  mirror,
  place,
  skin,
  smooth,
  sweep,
  type V3,
} from "../critters/sculpt";
import { bead, hoop, tint, turned } from "../critters/wearKit";

const WHITE = hex(0xffffff);
const INK = hex(0x24161a);

/** A straight round stick with round ends. */
export const stick = (
  a: V3,
  b: V3,
  ra: number,
  rb: number,
  c: Color,
  seg = 7,
) =>
  sweep(
    [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b],
    (t) => {
      const r = ra + (rb - ra) * t;
      return [r, r];
    },
    c,
    { rings: 2, segments: seg },
  );

/** A bent sheet from a grid; u and v run from 0 to 1. */
export function sheet(
  nu: number,
  nv: number,
  at: (u: number, v: number) => V3,
  colour: (u: number, v: number) => Color,
): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      pos.push(...at(i / nu, j / nv));
      const c = colour(i / nu, j / nv);
      col.push(c.r, c.g, c.b);
      if (i === nu || j === nv) continue;
      const a = j * (nu + 1) + i;
      const b = a + nu + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A coil round the y axis. */
export function coil(
  r: number,
  height: number,
  turns: number,
  thick: number,
  c: Color,
) {
  const pts = Array.from({ length: turns * 10 + 1 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return new Vector3(
      Math.cos(a) * r,
      (i / (turns * 10)) * height,
      Math.sin(a) * r,
    );
  });
  return tint(
    new TubeGeometry(new CatmullRomCurve3(pts), turns * 9, thick, 5),
    c,
  );
}

/** A soft round light on the ground: solid middle, clear edge. */
export function halo(c: Color): BufferGeometry {
  const seg = 28;
  const pos = [0, 0, 0];
  const nor = [0, 1, 0];
  const col = [c.r, c.g, c.b, 0.85];
  const index: number[] = [];
  const rings: [number, number][] = [
    [0.45, 0.6],
    [0.75, 0.22],
    [1, 0],
  ];
  rings.forEach(([r, alpha], k) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pos.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      nor.push(0, 1, 0);
      col.push(c.r, c.g, c.b, alpha);
      const p = 1 + k * seg + i;
      const q = 1 + k * seg + ((i + 1) % seg);
      if (k === 0) index.push(0, q, p);
      else index.push(p - seg, q - seg, q, p - seg, q, p);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 4));
  g.setIndex(index);
  return g;
}

/** A toy flame with a bright heart, base at the origin, blowing along +z. */
export function flame(r: number, length: number, outer: Color, inner: Color) {
  const drop = (k: number, c: Color, tip: Color) =>
    turned(
      [
        [0.001, -0.04 * k],
        [r * 0.75 * k, 0],
        [r * k, length * 0.2 * k],
        [r * 0.72 * k, length * 0.5 * k],
        [r * 0.3 * k, length * 0.8 * k],
        [0.001, length * k],
      ],
      (_x, y) => mix(c, tip, smooth(0.2, 1, y / (length * k))),
      12,
    ).rotateX(Math.PI / 2);
  // The heart sits a little high, so it shows from the camera above.
  return fuse(
    drop(1, outer, hex(0xff5a2a)),
    place(drop(0.62, inner, hex(0xffd23f)), [0, r * 0.52, 0.02]),
  );
}

const LEAF = hex(0x58bf3a);
const LEAF_LIGHT = hex(0xb4ea62);
const YELLOW = hex(0xffd02e);
const ORANGE = hex(0xff8a24);

const SHAPES = {
  /** Striped blow-up ring round an arm. */
  floatie: () => {
    const n = 8;
    const arcs = Array.from({ length: n }, (_, i) =>
      tint(
        new TorusGeometry(0.115, 0.062, 9, 3, (Math.PI * 2) / n).rotateZ(
          (i / n) * Math.PI * 2,
        ),
        i % 2 ? WHITE : hex(0xff4f6d),
      ),
    );
    return place(
      fuse(
        ...arcs.map((g) => g.rotateX(Math.PI / 2)),
        // The valve, on the outside.
        stick([0.17, 0.03, 0], [0.205, 0.05, 0], 0.02, 0.026, YELLOW),
      ),
      [0.02, 0.075, 0],
      [0, 0, -0.18],
    );
  },

  /** Two acorn caps back to back on one axle, on the outside of a paw. */
  acornWheel: () => {
    const cap = hex(0x8a5a2c);
    const pale = hex(0xc48a48);
    const scales = Array.from({ length: 16 }, (_, i) => {
      const ring = i < 10 ? 0 : 1;
      const k = ring ? 6 : 10;
      const a = ((i + ring * 0.5) / k) * Math.PI * 2;
      const r = ring ? 0.045 : 0.083;
      return bead(
        [ring ? 0.062 : 0.04, Math.cos(a) * r, Math.sin(a) * r],
        [0.016, 0.022, 0.022],
        i % 2 ? pale : hex(0xb0743a),
        0,
      );
    });
    const dome = turned(
      [
        [0.104, 0],
        [0.102, 0.02],
        [0.082, 0.048],
        [0.045, 0.066],
        [0.001, 0.072],
      ],
      cap,
      16,
    ).rotateZ(-Math.PI / 2);
    const nut = turned(
      [
        [0.001, -0.05],
        [0.06, -0.045],
        [0.086, -0.02],
        [0.09, 0.002],
      ],
      hex(0xf0bd63),
      16,
    ).rotateZ(-Math.PI / 2);
    return fuse(
      dome,
      nut,
      ...scales,
      stick([0.06, 0, 0], [0.115, 0.004, 0], 0.018, 0.014, hex(0x6a4420)),
    );
  },

  /** A fat dripping mitten. */
  mitt: () => {
    const s = blend(
      0.035,
      ball([0, 0.012, -0.01], [0.115, 0.075, 0.125]),
      ball([-0.075, 0.005, -0.12], 0.05),
      ball([0, 0.008, -0.145], 0.056),
      ball([0.075, 0.005, -0.12], 0.05),
      ball([-0.125, 0.0, 0], 0.045),
      ball([0.12, -0.01, 0.04], 0.034),
      ball([0.04, -0.01, 0.125], 0.034),
    );
    return fuse(
      skin(
        s,
        5,
        (p) => mix(hex(0x3fae35), hex(0xa4f04a), smooth(-0.03, 0.08, p.y)),
        [0, 0.01, -0.02],
      ),
      hoop(0.078, 0.028, 0.1, hex(0xd9ff7a)),
      bead([-0.035, 0.083, -0.05], [0.024, 0.01, 0.034], WHITE),
      bead([0.045, 0.078, -0.09], [0.012, 0.008, 0.018], WHITE, 0),
    );
  },

  /** One big leaf with its stalk; the stalk foot is the origin. */
  leaf: () => {
    const wide = (v: number) =>
      0.33 * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.05) ** 0.8) ** 0.75;
    const at = (u: number, v: number): V3 => {
      const x = (u * 2 - 1) * wide(v);
      return [x, 0.8 - 0.9 * x * x - 0.24 * (v - 0.45) ** 2, -0.02 - v * 0.78];
    };
    const blade = sheet(12, 20, at, (u, v) => {
      const x = Math.abs(u * 2 - 1);
      const vein = Math.abs(((v * 6 + x * 1.6) % 1) - 0.5) < 0.13;
      return x < 0.05 || vein ? LEAF_LIGHT : mix(LEAF, hex(0x36993a), x * 0.6);
    });
    const rib: V3[] = [0, 0.3, 0.6, 0.97].map((v) => {
      const p = at(0.5, v);
      return [p[0], p[1] + 0.006, p[2]];
    });
    const stalk = hex(0xd8f28a);
    return fuse(
      blade,
      sweep(rib, (t) => [0.016 - 0.008 * t, 0.014 - 0.006 * t], stalk, {
        rings: 6,
        segments: 6,
      }),
      sweep(
        [[0, 0, 0.02], [0, 0.32, 0.12], [0, 0.62, 0.12], at(0.5, 0)],
        () => [0.02, 0.02],
        stalk,
        { rings: 8, segments: 6 },
      ),
      ...both(
        stick([0, 0.6, 0.12], [0.19, 0.74, -0.2], 0.009, 0.009, stalk, 5),
      ),
    );
  },

  /** Diving goggles pushed up on the brow, and a snorkel at the side. */
  snorkel: () => {
    const rubber = hex(0xff5f8f);
    const lens = (s: number) =>
      place(
        fuse(
          tint(new TorusGeometry(0.076, 0.022, 7, 16), rubber),
          bead([0, 0, 0], [0.072, 0.072, 0.026], hex(0x6fe6ff), 2),
          bead([-0.024, 0.026, -0.022], [0.02, 0.014, 0.008], WHITE, 0),
        ),
        [s * 0.085, -0.02, -0.155],
        [0.85, -s * 0.24, 0],
      );
    const tube: V3[] = [
      [0.225, -0.27, -0.13],
      [0.275, -0.2, -0.08],
      [0.29, -0.02, -0.02],
      [0.285, 0.16, 0.05],
      [0.27, 0.24, 0.07],
    ];
    return fuse(
      lens(-1),
      lens(1),
      place(
        hoop(0.242, 0.017, 0, hex(0x7a4bd6)),
        [0, -0.115, 0.01],
        [0.42, 0, 0],
      ),
      sweep(
        tube,
        () => [0.032, 0.032],
        (t) => (t > 0.86 ? ORANGE : t > 0.6 && t < 0.72 ? WHITE : YELLOW),
        { rings: 14, segments: 8, crisp: true, cap: 0.5 },
      ),
    );
  },

  bubbles: () =>
    fuse(
      ...(
        [
          [0, 0, 0, 0.05],
          [0.07, 0.09, 0.05, 0.036],
          [-0.05, 0.15, 0.08, 0.042],
          [0.03, 0.23, 0.02, 0.028],
        ] as const
      ).flatMap(([x, y, z, r]) => [
        bead([x, y, z], r, hex(0xb9f3ff), 2),
        bead([x - r * 0.4, y + r * 0.75, z + r * 0.3], r * 0.28, WHITE, 0),
      ]),
    ),

  /** A spiral shell with a jet nozzle at its mouth, pointing back. */
  snail: () => {
    const cols = [hex(0xff8fb8), hex(0xfff0d2), hex(0xb26be8)];
    const r = (t: number) => 0.022 + 0.125 * t ** 1.3;
    const mid = 0.215;
    const path: V3[] = Array.from({ length: 27 }, (_, i) => {
      const t = i / 26;
      const a = Math.PI / 2 + (1 - t) * Math.PI * 4.6;
      return [0, mid + Math.sin(a) * r(t), Math.cos(a) * r(t)];
    });
    path.push([0, mid + 0.147, 0.09], [0, mid + 0.14, 0.17]);
    const shell = sweep(
      path,
      (t) => [0.026 + 0.088 * t ** 1.1, 0.02 + 0.066 * t],
      (t) => cols[Math.floor(t * 19) % 3] as Color,
      { rings: 38, segments: 10, crisp: true, cap: 0.4 },
    );
    const nozzle = place(
      turned(
        [
          [0.062, -0.02],
          [0.082, 0.0],
          [0.07, 0.05],
          [0.105, 0.14],
          [0.085, 0.14],
          [0.03, 0.05],
          [0.001, 0.05],
        ],
        (x, y, z) =>
          y > 0.13
            ? YELLOW
            : Math.hypot(x, z) < 0.05 && y > 0.04
              ? hex(0x5a2a4a)
              : hex(0x6d7bd8),
        14,
      ).rotateX(Math.PI / 2),
      [0, mid + 0.14, 0.17],
    );
    return fuse(
      shell,
      nozzle,
      ...both(
        fuse(
          bead([0.075, 0.03, -0.02], [0.06, 0.035, 0.15], hex(0x6d7bd8), 1),
          // Two silly eyes on stalks look over the critter's shoulders.
          stick(
            [0.05, 0.1, -0.14],
            [0.13, 0.33, -0.19],
            0.018,
            0.014,
            hex(0xffc48a),
          ),
          bead([0.135, 0.36, -0.2], 0.042, WHITE, 2),
          bead([0.14, 0.372, -0.232], 0.022, INK, 1),
        ),
      ),
    );
  },

  snailFlame: () => flame(0.085, 0.42, ORANGE, hex(0xfff3a0)),
  cometFlame: () => flame(0.19, 0.72, ORANGE, hex(0xfff3a0)),

  /** A webbed frog foot under a spring. Splayed for the right side. */
  frogFoot: () => {
    const toe = (a: number, l: number): V3 => [
      Math.sin(a) * l,
      -0.022,
      -Math.cos(a) * l,
    ];
    const toes = [-0.55, 0, 0.55].map((a) => toe(a + 0.22, 0.2));
    return fuse(
      skin(
        blend(
          0.05,
          ball([0, -0.018, -0.02], [0.095, 0.028, 0.1]),
          ...toes.map((p) =>
            ball([p[0] * 0.55, p[1], p[2] * 0.55], [0.055, 0.02, 0.06]),
          ),
        ),
        3,
        hex(0x57c443),
        [0, -0.02, -0.03],
      ),
      ...toes.flatMap((p) => [
        stick([0, -0.015, 0], p, 0.026, 0.022, hex(0x8ee04a), 6),
        bead(p, [0.044, 0.03, 0.044], YELLOW),
      ]),
      coil(0.098, 0.16, 3, 0.017, hex(0xff6b4a)),
      hoop(0.095, 0.022, 0.165, hex(0x8ee04a)),
    );
  },

  /** A dandelion clock; the ball centre is the origin. */
  dandelionBall: () => {
    const n = 54;
    const seeds = Array.from({ length: n }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / n;
      const a = i * 2.39996;
      const s = Math.sqrt(1 - y * y);
      const d: V3 = [Math.cos(a) * s, y, Math.sin(a) * s];
      const p = d.map((x) => x * 0.235) as V3;
      return bead(p, 0.052, i % 3 ? hex(0xfffaf0) : hex(0xffe9ae), 0);
    });
    return fuse(bead([0, 0, 0], 0.21, hex(0xd8c078), 2), ...seeds);
  },
  dandelionStem: () =>
    fuse(
      sweep(
        [
          [0, 0, 0],
          [0, 0.16, 0.05],
          [0, 0.34, 0.06],
          [0, 0.5, 0.02],
        ],
        () => [0.022, 0.022],
        hex(0x7ccb45),
        { rings: 6, segments: 7 },
      ),
      ...both(
        bead([0.075, 0.03, 0.02], [0.09, 0.016, 0.045], hex(0x55ad38), 1),
      ),
    ),
  /** Loose seeds on little parachutes, round the origin. */
  seeds: () =>
    fuse(
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        const r = 0.3 + 0.07 * (i % 3);
        const p: V3 = [
          Math.cos(a) * r,
          0.09 * ((i % 4) - 1.5),
          Math.sin(a) * r,
        ];
        return fuse(
          bead(p, [0.045, 0.018, 0.045], WHITE, 1),
          stick([p[0], p[1] - 0.06, p[2]], p, 0.009, 0.005, hex(0xa9773f), 4),
        );
      }),
    ),

  /** A slim hand with five round sticky toes. */
  gecko: () => {
    const skinC = hex(0x19cfc4);
    const pad = hex(0xff5fc0);
    const toes = [-1.5, -0.72, 0, 0.72, 1.5].flatMap((a, i) => {
      const l = i === 2 ? 0.2 : 0.18;
      const p: V3 = [Math.sin(a) * l, -0.012, -Math.cos(a) * l - 0.01];
      return [
        stick([0, 0.005, -0.01], p, 0.036, 0.028, skinC, 7),
        bead(p, [0.05, 0.032, 0.05], pad, 1),
      ];
    });
    return fuse(
      bead([0, 0.01, 0], [0.092, 0.058, 0.1], skinC, 2),
      ...toes,
      hoop(0.074, 0.026, 0.085, hex(0xffe14d)),
      bead([0, 0.063, -0.03], [0.03, 0.012, 0.03], hex(0xffe14d), 1),
    );
  },
  geckoHalo: () => halo(hex(0x58fff0)),

  /** A hard wing case, hinged at the origin; lies along +z over the back. */
  wingCase: () => {
    const a = hex(0x12b886);
    const b = hex(0x7048e8);
    const s = ball([0.115, 0, 0.21], [0.135, 0.085, 0.27]);
    return fuse(
      skin(s, 3, (p) => mix(a, b, smooth(0.02, 0.46, p.z)), [0.115, 0, 0.21]),
      ...(
        [
          [0.13, 0.082, 0.12, 0.034],
          [0.17, 0.068, 0.27, 0.027],
          [0.09, 0.07, 0.33, 0.022],
        ] as const
      ).map(([x, y, z, r]) => bead([x, y, z], [r, 0.012, r], hex(0xffe14d))),
    );
  },
  /** A clear flying wing, out along +x. */
  wing: () => {
    const at = (u: number, v: number): V3 => {
      const x = 0.05 + v * 0.62;
      const w = 0.17 * Math.sin(Math.PI * (0.12 + 0.86 * v ** 0.9)) ** 0.6;
      return [x, 0.05 * Math.sin(v * 3), 0.1 * v + (u * 2 - 1) * w];
    };
    return sheet(6, 12, at, (u, v) =>
      u < 0.1 || (v * 5) % 1 < 0.18
        ? hex(0x8fd8ff)
        : mix(hex(0xeafcff), hex(0xffc4f2), v),
    );
  },

  /** A chunky boot with a lamp in the toe and a glowing sole. */
  boot: () => {
    const boot = hex(0x5a3fc0);
    const lamp = hex(0xfff04a);
    const s = blend(
      0.03,
      ball([0, 0.012, -0.035], [0.1, 0.062, 0.13]),
      ball([0, 0.06, 0.02], [0.084, 0.09, 0.084]),
    );
    return fuse(
      skin(s, 3, boot, [0, 0.03, -0.01]),
      skin(
        ball([0, -0.03, -0.035], [0.116, 0.024, 0.148]),
        2,
        lamp,
        [0, -0.03, -0.035],
      ),
      bead([0, 0.045, -0.13], 0.05, lamp, 2),
      hoop(0.082, 0.03, 0.13, lamp),
      ...both(bead([0.09, 0.04, -0.01], [0.018, 0.034, 0.034], hex(0xff7ad0))),
    );
  },
  bootHalo: () => halo(hex(0xffee58)),

  /** A duck-shaped boat to sit in; the ground is y = 0. */
  duck: () => {
    const body = blend(
      0.08,
      ball([0, 0.2, -0.06], [0.33, 0.155, 0.5]),
      ball([0, 0.25, -0.56], [0.14, 0.15, 0.14]),
      ball([0, 0.3, 0.42], [0.1, 0.07, 0.14]),
    );
    const at: V3 = [0, 0.44, -0.72];
    const head = ball(at, [0.155, 0.15, 0.155]);
    const seat = tint(
      new TorusGeometry(0.235, 0.038, 7, 22)
        .rotateX(Math.PI / 2)
        .scale(1, 1, 1.42)
        .translate(0, 0.325, -0.03),
      WHITE,
    );
    return fuse(
      skin(
        body,
        5,
        (p) => mix(hex(0xffb81f), YELLOW, smooth(0.1, 0.24, p.y)),
        [0, 0.21, -0.06],
        [0.75, 0.5, 1.2],
      ),
      skin(head, 3, YELLOW, at),
      bead([0, 0.415, -0.88], [0.085, 0.03, 0.085], ORANGE, 2),
      bead([0, 0.6, -0.7], [0.022, 0.05, 0.03], hex(0xffb81f)),
      ...both(
        fuse(
          bead([0.09, 0.485, -0.835], [0.032, 0.04, 0.026], INK, 1),
          bead([0.082, 0.502, -0.858], 0.012, WHITE, 0),
          bead([0.31, 0.25, 0.02], [0.055, 0.075, 0.2], hex(0xffb81f), 2),
        ),
      ),
      seat,
    );
  },
  /** A left and a right wheel on one axle along x. */
  duckWheels: () => {
    const spokes = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return bead(
        [0.375, Math.cos(a) * 0.066, Math.sin(a) * 0.066],
        [0.03, 0.024, 0.024],
        i % 2 ? WHITE : YELLOW,
        0,
      );
    });
    const right = fuse(
      tint(
        new TorusGeometry(0.085, 0.034, 7, 16)
          .rotateY(Math.PI / 2)
          .translate(0.355, 0, 0),
        hex(0x3f8cff),
      ),
      bead([0.355, 0, 0], [0.03, 0.085, 0.085], hex(0xff5f5f), 1),
      ...spokes,
    );
    return fuse(right, mirror(right));
  },

  /** A little whale on a bed of cloud; the ground is y = 0. */
  whale: () => {
    const blue = hex(0x58b4ff);
    const deep = hex(0x2f86ea);
    const body = blend(
      0.1,
      ball([0, 0.22, -0.22], [0.31, 0.2, 0.52]),
      ball([0, 0.24, 0.32], [0.14, 0.11, 0.26]),
    );
    const puffs = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * Math.PI * 2;
      return bead(
        [
          Math.sin(a) * 0.29,
          0.085 + 0.02 * (i % 2),
          -0.12 - Math.cos(a) * 0.49,
        ],
        [0.105, 0.085, 0.115],
        i % 2 ? WHITE : hex(0xe6f4ff),
        2,
      );
    });
    return fuse(
      skin(
        body,
        6,
        (p) => mix(blue, deep, smooth(0.3, 0.43, p.y)),
        [0, 0.22, -0.12],
        [0.7, 0.5, 1.2],
      ),
      ...puffs,
      ...both(
        fuse(
          bead([0.15, 0.285, -0.6], [0.045, 0.055, 0.04], WHITE, 1),
          bead([0.162, 0.29, -0.626], [0.032, 0.042, 0.03], INK, 1),
          bead([0.158, 0.311, -0.65], 0.012, WHITE, 0),
          bead([0.2, 0.215, -0.575], [0.03, 0.022, 0.03], hex(0xff9fb8)),
        ),
      ),
      place(
        hoop(0.032, 0.014, 0, hex(0x1d5fb8)),
        [0, 0.375, -0.57],
        [-0.45, 0, 0],
      ),
    );
  },
  /** Tail stalk and flukes, hinged at the origin. */
  whaleTail: () => {
    const c = hex(0x58b4ff);
    return fuse(
      sweep(
        [
          [0, 0, -0.06],
          [0, 0.03, 0.08],
          [0, 0.12, 0.18],
          [0, 0.2, 0.24],
        ],
        (t) => [0.105 - 0.05 * t, 0.08 - 0.045 * t],
        c,
        { rings: 6, segments: 9 },
      ),
      ...both(
        place(
          bead([0, 0, 0], [0.16, 0.035, 0.085], hex(0x2f86ea), 2),
          [0.12, 0.24, 0.29],
          [-0.35, -0.45, 0.2],
        ),
      ),
    );
  },
  /** A flipper along +x. */
  whaleFin: () =>
    place(
      bead([0.14, 0, 0], [0.17, 0.03, 0.085], hex(0x2f86ea), 2),
      [0, 0, 0],
      [0, -0.35, 0],
    ),
  /** The spout: two bends of water with drops. */
  spout: () =>
    fuse(
      ...both(
        sweep(
          [
            [0.01, 0, 0],
            [0.02, 0.17, 0],
            [0.09, 0.27, 0.01],
            [0.17, 0.22, 0.02],
          ],
          (t) => [0.03 + 0.018 * t, 0.03 + 0.018 * t],
          (t) => mix(hex(0x9be7ff), WHITE, t),
          { rings: 8, segments: 7 },
        ),
      ),
      bead([0, 0.33, 0], 0.036, WHITE),
      ...both(bead([0.15, 0.34, 0.02], 0.026, hex(0xc9f3ff))),
    ),

  /** A carrot rocket, tip forward; the ground is y = 0. */
  carrot: () => {
    const c = hex(0xff8420);
    const band = hex(0xf06a10);
    const top = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 4 - 0.5) * 2.1;
      return sweep(
        [
          [0, 0.24, 0.42],
          [Math.sin(a) * 0.12, 0.34 + Math.cos(a) * 0.06, 0.52],
          [Math.sin(a) * 0.29, 0.36 + Math.cos(a) * 0.17, 0.66],
        ],
        (t) => {
          const w = 0.026 + 0.05 * Math.sin(Math.PI * (0.1 + 0.8 * t));
          return [w, w * 0.5];
        },
        i % 2 ? hex(0x4fbf3c) : hex(0x86dc4a),
        { rings: 5, segments: 7 },
      );
    });
    const fin = bead([0, 0, 0], [0.15, 0.03, 0.13], hex(0xff4a6a), 2);
    return fuse(
      sweep(
        [
          [0, 0.2, 0.46],
          [0, 0.2, 0.1],
          [0, 0.21, -0.4],
          [0, 0.24, -0.95],
        ],
        (t) => {
          const r =
            0.2 * (1 - t ** 2.2 * 0.86) * (0.78 + 0.22 * smooth(0, 0.16, t));
          return [r, r];
        },
        (t) => ([5, 9, 13, 17].includes(Math.floor(t * 22)) ? band : c),
        { rings: 22, segments: 14, crisp: true },
      ),
      ...top,
      ...both(place(fin, [0.23, 0.17, 0.34], [0, -0.5, 0.12])),
      ...both(
        fuse(
          bead([0.062, 0.29, -0.6], [0.034, 0.042, 0.034], WHITE, 1),
          bead([0.072, 0.304, -0.622], [0.022, 0.03, 0.022], INK, 1),
        ),
      ),
    );
  },
  /** Streaks along the critter's sides and back, pointing backward. */
  speedLines: () => {
    const lines: [number, number, number, number][] = [
      [-0.46, 0.3, -0.1, 0.9],
      [0.46, 0.34, 0.15, 0.95],
      [-0.33, 0.75, 0.35, 0.75],
      [0.32, 0.8, 0.1, 0.8],
      [-0.52, 0.55, 0.5, 0.6],
      [0.54, 0.6, 0.6, 0.65],
    ];
    const g = fuse(
      ...lines.map(([x, y, z, l]) =>
        sheet(
          2,
          4,
          (u, v) => {
            const w = 0.045 * Math.sin(Math.PI * (0.06 + 0.9 * v)) ** 0.7;
            return [x + (u * 2 - 1) * w, y, z + v * l];
          },
          () => WHITE,
        ),
      ),
    );
    return g;
  },
  cometHalo: () => halo(hex(0xffc23a)),
} satisfies Record<string, () => BufferGeometry>;

export type ShapeName = keyof typeof SHAPES;

/** Builds each shape on first use and shares it from then on. */
export function shapeStore<K extends string>(
  shapes: Record<K, () => BufferGeometry>,
) {
  const built = new Map<string, BufferGeometry>();
  const get = (name: K, side: 1 | -1 = 1): BufferGeometry => {
    const key = side < 0 ? `${name}|left` : name;
    let g = built.get(key);
    if (!g) {
      g = side < 0 ? mirror(get(name)) : shapes[name]();
      g.computeBoundingSphere();
      built.set(key, g);
    }
    return g;
  };
  return {
    /** The shared geometry; side -1 gives its mirror image. */
    get,
    /** Free the graphics memory; whatever is still shown uploads again. */
    release() {
      for (const g of built.values()) g.dispose();
    },
  };
}

export const gadgetShapes = shapeStore<ShapeName>(SHAPES);
