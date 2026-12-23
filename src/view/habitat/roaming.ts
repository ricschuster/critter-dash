/** Habitat items: the path through the meadow, and the sky. */
import { CatmullRomCurve3, type Object3D, Vector3 } from "three";
import { Clay, type V3 } from "./clay";
import type { Idle, Kit } from "./kit";

const CREAM = 0xfff0cf;

/** The path in meadow metres: from the front, round the critter, to the door. */
const TRAIL = new CatmullRomCurve3(
  [
    [0.75, 3.9],
    [0.62, 2.6],
    [0.2, 1.3],
    [0, 0],
    [0.1, -1.5],
    [-0.4, -3],
    [-1.25, -4.5],
  ].map(([x = 0, z = 0]) => new Vector3(x, 0, z)),
);
/** Nothing lies where the critter stands. */
const CLEARING = 0.95;

/** Lamp posts: x, z and which way they lean. The last two are for pictures. */
export const LAMPS: readonly (readonly [number, number, number])[] = [
  [-1.2, 0.4, 1],
  [1.25, 0.55, -1],
  [-1, -1.4, 1],
  [1, -1.4, -1],
  [1.3, 2.2, -1],
  [-0.15, 2.9, 1],
];

interface Step {
  x: number;
  z: number;
  /** Unit vector to the right of the walking direction. */
  sx: number;
  sz: number;
}

export function trail(k: Kit, gap: number): Step[] {
  const n = Math.round(TRAIL.getLength() / gap);
  const out: Step[] = [];
  for (let i = 0; i <= n; i++) {
    const p = TRAIL.getPointAt(i / n);
    const d = TRAIL.getTangentAt(i / n);
    // A picture shows only the near end.
    if (Math.hypot(p.x, p.z) > CLEARING && (!k.picture || p.z > 1.4))
      out.push({ x: p.x, z: p.z, sx: -d.z, sz: d.x });
  }
  return out;
}

/** The plain path spot: a few pebbles where feet have been. */
export function pebbles(k: Kit): Idle {
  trail(k, 0.7).forEach(({ x, z, sx, sz }, i) => {
    const off = 0.16 * Math.sin(i * 2.6);
    k.still.ball(
      [x + sx * off, 0.01, z + sz * off],
      [0.12, 0.05, 0.1],
      0xcfc3a4,
      0xefe6cc,
      [0, i, 0],
    );
  });
  return () => {};
}

export function steppingStones(k: Kit): Idle {
  const tones = [0x9fd8f7, 0xffc4dd, 0xffe08a, 0xc9b8f7, 0xb4ecc0] as const;
  trail(k, 0.72).forEach(({ x, z }, i) => {
    const r = 0.3 + 0.03 * Math.sin(i * 1.9);
    const at: V3 = [x, 0, z];
    k.still
      .spin(
        at,
        [
          [r * 1.06, 0],
          [r * 1.06, 0.05],
          [r * 0.94, 0.1],
          [0.01, 0.11],
        ],
        0x9aa2b8,
        0xf4f6fb,
      )
      // A paw print in a colour of its own on each stone.
      .ball(
        [x, 0.108, z + 0.05],
        [r * 0.32, 0.015, r * 0.26],
        tones[i % 5] ?? CREAM,
      );
    for (const s of [-1, 0, 1])
      k.still.ball(
        [x + s * r * 0.36, 0.106, z - r * (s ? 0.28 : 0.44) + 0.02],
        [r * 0.14, 0.015, r * 0.16],
        tones[i % 5] ?? CREAM,
      );
  });
  if (k.picture) return () => {};
  // Two butterflies dance over the path.
  const wing = (colour: number, spot: number) =>
    new Clay()
      .ball([0.12, 0, -0.05], [0.13, 0.012, 0.1], colour)
      .ball([0.1, 0, 0.08], [0.09, 0.012, 0.075], spot);
  const flies = [
    { colour: 0xff8a3c, spot: 0xffd23f, at: [0.95, 0.95] },
    { colour: 0x9a6cf5, spot: 0xff9fd0, at: [-0.95, -1.6] },
  ].map(({ colour, spot, at }, i) => {
    const right = k.part(wing(colour, spot), [0, 0, 0], { shadow: false });
    const left = k.part(
      new Clay().add(wing(colour, spot), [0, 0, 0], 1, Math.PI),
      [0, 0, 0],
      { shadow: false },
    );
    right.add(left);
    return { right, left, at, i };
  });
  return (t) => {
    for (const { right, left, at, i } of flies) {
      const flap = 0.35 + 0.75 * Math.abs(Math.sin(t * 9 + i));
      const [x = 0, z = 0] = at;
      right.position.set(
        x + 0.35 * Math.sin(t * 0.7 + i * 2),
        0.75 + 0.2 * Math.sin(t * 1.3 + i),
        z + 0.3 * Math.cos(t * 0.9 + i),
      );
      right.rotation.set(0.5, t * 0.4 + i, flap);
      left.rotation.z = -2 * flap;
    }
  };
}

function shell(size: number, colour: number, tip: number): Clay {
  const one = new Clay();
  // Ribs in a fan, thick end at the hinge.
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.34;
    const long = 0.2 - Math.abs(i) * 0.012;
    one.ball(
      [Math.sin(a) * long * 0.8, 0.05, -Math.cos(a) * long * 0.8],
      [0.048, 0.05, long * 0.82],
      colour,
      tip,
      [0, -a, 0],
    );
  }
  one.ball([0, 0.045, 0.03], [0.09, 0.05, 0.05], colour);
  const out = new Clay().add(one, [0, 0, 0], size);
  one.drop();
  return out;
}

export function shellPath(k: Kit): Idle {
  const all = trail(k, 0.34);
  all.forEach(({ x, z }, i) => {
    // Sand, in overlapping flat patches.
    k.still.ball(
      [x, -0.012, z],
      [0.36 + 0.03 * Math.sin(i * 2), 0.045, 0.32],
      0xf2d490,
      0xffeab8,
    );
  });
  const tones = [
    [0xff8fbf, 0xffd3e6],
    [0xffa04a, 0xffdca0],
    [0x9a86f0, 0xdcd2ff],
    [0x3fc4c8, 0xc4f4f0],
  ] as const;
  all.forEach(({ x, z, sx, sz }, i) => {
    const side = i % 2 ? 1 : -1;
    const [low, high] = tones[i % 4] ?? [CREAM, CREAM];
    const at: V3 = [x + sx * side * 0.4, 0.01, z + sz * side * 0.4];
    if (i % 5 === 4) {
      for (let a = 0; a < 5; a++) {
        const w = a * 1.257 + i;
        k.still.ball(
          [at[0] + Math.cos(w) * 0.09, 0.045, at[2] + Math.sin(w) * 0.09],
          [0.1, 0.04, 0.05],
          0xff6a5c,
          0xffa08a,
          [0, -w, 0],
        );
      }
      return;
    }
    const s = shell(0.95 + 0.25 * Math.sin(i * 1.7), low, high);
    k.still.add(s, at, 1, 0.4 * Math.sin(i * 3.1));
    s.drop();
  });
  // A small hermit crab goes back and forth over the sand.
  const crab = new Clay()
    .spin(
      [0.03, 0.09, 0],
      [
        [0.13, 0],
        [0.14, 0.06],
        [0.09, 0.15],
        [0.05, 0.22],
        [0.01, 0.27],
      ],
      0x4fb8f0,
      0xd6f3ff,
      [0, 0, -0.45],
    )
    .ball([-0.08, 0.08, 0], [0.1, 0.07, 0.11], 0xff6a4c, 0xff9a7a);
  for (const s of [-1, 1])
    crab
      .ball([-0.17, 0.07, s * 0.1], [0.065, 0.045, 0.045], 0xff6a4c)
      .post([-0.12, 0.12, s * 0.045], 0.014, 0.014, 0.08, 0xff9a7a)
      .ball([-0.125, 0.21, s * 0.045], 0.03, 0xffffff)
      .ball([-0.145, 0.212, s * 0.05], 0.016, 0x1a1014)
      .ball([0, 0.03, s * 0.13], [0.03, 0.03, 0.06], 0xff6a4c);
  const walker = k.part(crab, [0, 0, 0], { shadow: false });
  return (t) => {
    const u = (t * 0.12) % 2;
    const go = u < 1 ? u : 2 - u;
    // Short runs with stops between.
    const n = 5;
    const s = go * n - Math.floor(go * n);
    const g = (Math.floor(go * n) + Math.min(1, s * 2)) / n;
    walker.position.set(
      0.1 + g * 0.9,
      0.03 + (s < 0.5 ? 0.02 * Math.abs(Math.sin(t * 22)) : 0),
      1.75 + g * 0.45,
    );
    walker.rotation.y = u < 1 ? Math.PI - 0.45 : -0.45;
  };
}

export function lanternPath(k: Kit): Idle {
  trail(k, 0.36).forEach(({ x, z, sx, sz }, i) => {
    k.still.box(
      [x, 0.03, z],
      [0.74 + 0.05 * Math.sin(i * 2.2), 0.08, 0.29],
      0.035,
      0xb87a42,
      i % 2 ? 0xe6b071 : 0xf1c48a,
      [0, Math.atan2(-sz, sx) + 0.04 * Math.sin(i * 5), 0],
    );
  });
  const tones = [0xffb63a, 0xff7fa8, 0x54c8f5, 0xa98af8] as const;
  const posts: V3[] = [];
  // Lamps lean over the path, clear of the critter and of strolling friends.
  LAMPS.forEach(([px, pz, lean], i) => {
    if (k.picture !== pz > 1.4) return;
    k.still.post([px, 0, pz], 0.045, 0.035, 0.98, 0x6a4a8a, 0x9a78c8).tube(
      [
        [px, 0.94, pz],
        [px + lean * 0.1, 1.06, pz],
        [px + lean * 0.22, 0.98, pz],
      ],
      0.028,
      0x9a78c8,
      0x9a78c8,
      8,
    );
    const lx = px + lean * 0.22;
    const colour = tones[i % 4] ?? CREAM;
    k.still
      .post([lx, 0.92, pz], 0.075, 0.05, 0.05, 0x6a4a8a)
      .post([lx, 0.63, pz], 0.06, 0.075, 0.04, 0x6a4a8a);
    k.shine
      .ball([lx, 0.79, pz], [0.15, 0.145, 0.15], colour, 0xfff3b8)
      .ball([lx, 0.76, pz], [0.09, 0.09, 0.157], 0xfff8d8);
    posts.push([lx, 0.8, pz]);
  });
  if (k.picture) return () => {};
  // Fireflies in one loose swarm.
  const swarm = new Clay();
  for (const [x, y, z] of [
    [0.95, 0.5, 0.9],
    [1.1, 0.9, 0.3],
    [-0.9, 0.7, -1.2],
    [-1.15, 1.05, -0.6],
  ] as V3[])
    swarm.ball([x, y, z], 0.035, 0xfff08a);
  const flies = k.part(swarm, [0, 0, 0], { glow: true });
  return (t, dt, puff) => {
    flies.position.set(
      0.12 * Math.sin(t * 0.9),
      0.12 * Math.sin(t * 1.4),
      0.1 * Math.cos(t * 0.8),
    );
    flies.rotation.y = 0.12 * Math.sin(t * 0.5);
    if (Math.random() > dt * 2.2) return;
    const at = posts[Math.floor(Math.random() * posts.length)];
    if (at) puff("sparkle", { x: at[0], y: at[1], z: at[2] }, 1);
  };
}

/** Sky items are centred on the origin and look to +z. */
function cloud(c: Clay, at: V3, s: number): Clay {
  const one = new Clay().lump(
    [0, 0, 0],
    [
      [0, 0.12, 0, 0.42],
      [0.48, 0, 0.05, 0.3],
      [-0.48, 0, 0.05, 0.3],
    ],
    0xc4dcf8,
    0xffffff,
    0.1,
  );
  c.add(one, at, s);
  one.drop();
  return c;
}

/** The plain sky spot: one small cloud. */
export function littleCloud(k: Kit): Idle {
  const c = k.part(cloud(new Clay(), [0, 0, 0], 1.1), [0, 0, 0], {
    glow: true,
  });
  return (t) => {
    c.position.x = 0.35 * Math.sin(t * 0.25);
    c.position.y = 0.06 * Math.sin(t * 0.8);
  };
}

export function balloon(k: Kit): Idle {
  const c = new Clay();
  // Twelve gores in turn, each a slim melon slice.
  const outline: [number, number][] = [
    [0.2, -0.82],
    [0.5, -0.5],
    [0.82, -0.02],
    [0.95, 0.42],
    [0.86, 0.82],
    [0.55, 1.12],
    [0.2, 1.24],
    [0.01, 1.26],
  ];
  const tones = [0xff5f5c, 0xffd23f, 0x4fb8f5, 0xffffff] as const;
  c.spin([0, 0.2, 0], outline, 0xfff0cf);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.tube(
      outline.map(([r, y]): V3 => {
        const q = r * 0.86;
        return [Math.sin(a) * q, y * 0.99 + 0.2, Math.cos(a) * q];
      }),
      0.235,
      tones[i % 4] ?? CREAM,
      tones[i % 4] ?? CREAM,
      16,
    );
  }
  c.ring([0, -0.62, 0], 0.24, 0.05, 0x7a4fd0, [Math.PI / 2, 0, 0]).ball(
    [0, 1.5, 0],
    [0.24, 0.09, 0.24],
    0x7a4fd0,
  );
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      c.tube(
        [
          [x * 0.17, -0.62, z * 0.17],
          [x * 0.18, -0.85, z * 0.18],
          [x * 0.19, -1.1, z * 0.19],
        ],
        0.016,
        CREAM,
        CREAM,
        3,
      );
  c.spin(
    [0, -1.42, 0],
    [
      [0.01, 0],
      [0.21, 0],
      [0.27, 0.1],
      [0.28, 0.33],
      [0.22, 0.34],
    ],
    0xa8683a,
    0xe6b071,
  ).ring([0, -1.08, 0], 0.27, 0.04, 0xff8a6a, [Math.PI / 2, 0, 0]);
  for (const a of [0.5, 2.2, 3.9, 5.4])
    c.ball(
      [Math.sin(a) * 0.3, -1.25, Math.cos(a) * 0.3],
      [0.07, 0.1, 0.07],
      0xffc21c,
      0xffe27a,
    );
  const all = k.part(c, [0, 0, 0], { shadow: false });
  return (t) => {
    all.position.set(0.22 * Math.sin(t * 0.3), 0.12 * Math.sin(t * 0.7), 0);
    all.rotation.set(0, t * 0.12, 0.04 * Math.sin(t * 0.6));
  };
}

export function kites(k: Kit): Idle {
  const made: { o: Object3D; tail: Object3D; at: V3; phase: number }[] = [];
  const add = (
    at: V3,
    size: number,
    phase: number,
    low: number,
    high: number,
    dark: number,
  ) => {
    const c = new Clay();
    const one = new Clay()
      .box([0, 0, 0], [0.74, 0.74, 0.07], 0.034, low, high, [0, 0, Math.PI / 4])
      .ball([-0.14, 0.05, 0.05], [0.055, 0.075, 0.025], 0x2c1a2c)
      .ball([0.14, 0.05, 0.05], [0.055, 0.075, 0.025], 0x2c1a2c)
      .ball([-0.125, 0.08, 0.07], 0.02, 0xffffff)
      .ball([0.155, 0.08, 0.07], 0.02, 0xffffff)
      .tube(
        [
          [-0.1, -0.08, 0.05],
          [0, -0.15, 0.055],
          [0.1, -0.08, 0.05],
        ],
        0.02,
        0x2c1a2c,
        0x2c1a2c,
        6,
      )
      .ball([0.3, -0.05, 0.04], [0.06, 0.04, 0.02], dark)
      .ball([-0.3, -0.05, 0.04], [0.06, 0.04, 0.02], dark);
    c.add(one, [0, 0, 0], size);
    one.drop();
    const bow = new Clay().tube(
      [
        [0, 0, 0],
        [0.09, -0.3, 0],
        [-0.07, -0.6, 0],
        [0.08, -0.95, 0],
      ],
      0.018,
      CREAM,
      CREAM,
      10,
    );
    [0.25, 0.55, 0.88].forEach((y, i) => {
      const x = i % 2 ? -0.06 : 0.08;
      for (const s of [-1, 1])
        bow.ball([x + s * 0.09, -y, 0], [0.1, 0.055, 0.03], dark, dark, [
          0,
          0,
          s * 0.35,
        ]);
    });
    const string = new Clay().tube(
      [
        [0, 0, 0],
        [0.1 - at[0] * 0.2, -1.8, 0.1],
        [-at[0] * 0.55, -4.6, 0],
      ],
      0.013,
      0xffffff,
      0xffffff,
      10,
    );
    const o = k.part(c, at, { shadow: false });
    // Tail and string hang loose from the lower corner.
    const scaled = new Clay().add(bow, [0, 0, 0], size);
    if (!k.picture) scaled.add(string, [0, 0, -0.02]);
    bow.drop();
    string.drop();
    const tail = k.part(scaled, [0, -0.5 * size, 0], {
      shadow: false,
      parent: o,
    });
    made.push({ o, tail, at, phase });
  };
  add([0.05, 0.6, 0], 1.15, 0, 0xff5f5c, 0xff9a5c, 0xffd23f);
  add([-1.15, 0.05, -0.2], 0.92, 2, 0x2f9fe8, 0x7fd8fb, 0xff8fbf);
  add([1.2, -0.05, -0.1], 0.92, 4, 0x8a5cf0, 0xc79cff, 0x7be07b);
  return (t) => {
    for (const { o, tail, at, phase } of made) {
      const w = t + phase;
      o.position.set(
        at[0] + 0.2 * Math.sin(w * 0.8),
        at[1] + 0.16 * Math.sin(w * 1.3),
        at[2],
      );
      o.rotation.set(-0.12, 0.2 * Math.sin(w * 0.9), 0.2 * Math.sin(w * 0.8));
      tail.rotation.z = -0.24 * Math.sin(w * 0.8 - 0.5);
    }
  };
}

export function rainbow(k: Kit): Idle {
  const bands = [
    0xff5a5c, 0xff9a34, 0xffdc3f, 0x54d66a, 0x46b4f5, 0x9a78f0,
  ] as const;
  const arch = new Clay();
  bands.forEach((colour, i) => {
    const r = 2.35 - i * 0.165;
    arch.tube(
      Array.from({ length: 13 }, (_, j): V3 => {
        const a = (j / 12) * Math.PI;
        return [-Math.cos(a) * r, Math.sin(a) * r * 1.02, 0];
      }),
      0.092,
      colour,
      colour,
      40,
    );
  });
  k.shine.add(arch, [0, -1.2, 0]);
  arch.drop();
  const ends = [-1, 1].map((s) =>
    k.part(cloud(new Clay(), [0, 0, 0], 1.25), [s * 1.95, -1.2, 0.3], {
      glow: true,
    }),
  );
  return (t, dt, puff) => {
    ends.forEach((c, i) => {
      c.position.y = -1.2 + 0.06 * Math.sin(t * 1.1 + i * 2);
    });
    if (Math.random() > dt * 2.5) return;
    const a = 0.3 + Math.random() * 2.5;
    puff(
      "sparkle",
      { x: -Math.cos(a) * 2, y: Math.sin(a) * 2 - 1.2, z: 0.2 },
      1,
    );
  };
}
