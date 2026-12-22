/** Habitat items: water and things to play on. Feet at y = 0. */
import { Clay, type V3 } from "./clay";
import type { Idle, Kit } from "./kit";

const ROCK = 0x8f98b4;
const ROCK_HIGH = 0xe2e8f4;
const WOOD = 0xb0743e;
const WOOD_HIGH = 0xeab877;
const CREAM = 0xfff0cf;

/** Uneven stones round water. */
function rim(c: Clay, rx: number, rz: number, n: number, size: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const s = size * (0.85 + 0.35 * Math.abs(Math.sin(i * 2.3)));
    c.ball(
      [Math.cos(a) * rx, s * 0.25, Math.sin(a) * rz],
      [s, s * 0.7, s * 0.85],
      ROCK,
      ROCK_HIGH,
      [0, a, 0],
    );
  }
}

function lily(c: Clay, at: V3, r: number, bloom: number | null): void {
  c.ball(at, [r, 0.022, r * 0.85], 0x2f9a4a, 0x62cc5a);
  if (bloom === null) return;
  const [x, y, z] = at;
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    c.ball(
      [x + Math.cos(a) * r * 0.32, y + 0.06, z + Math.sin(a) * r * 0.32],
      [r * 0.3, r * 0.14, r * 0.17],
      bloom,
      0xffffff,
      [0, -a, 0.6],
    );
  }
  c.ball([x, y + 0.08, z], r * 0.15, 0xffc933);
}

function reeds(c: Clay, at: V3, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = at[0] + (i - (n - 1) / 2) * 0.13;
    const h = 0.62 + 0.2 * Math.sin(i * 2.1);
    const lean = (i - (n - 1) / 2) * 0.09;
    c.tube(
      [
        [x, at[1], at[2]],
        [x + lean * 0.4, h * 0.6, at[2]],
        [x + lean, h + 0.18, at[2]],
      ],
      [0.024, 0.014],
      0x2f8f35,
      0x8fd84c,
      5,
    ).ball([x + lean * 0.85, h, at[2]], [0.052, 0.13, 0.052], 0x7a4526);
  }
}

/** The plain water spot: a puddle. */
export function puddle(k: Kit): Idle {
  k.water([0, 0.035, 0], 0.72, 0.48);
  k.still
    .ball([0.62, 0.03, 0.3], [0.14, 0.1, 0.12], ROCK, ROCK_HIGH)
    .ball([-0.66, 0.03, 0.16], [0.11, 0.08, 0.1], ROCK, ROCK_HIGH);
  return () => {};
}

function duck(size: number, body: number, shade: number): Clay {
  const one = new Clay()
    .ball([0, 0.13, 0], [0.19, 0.15, 0.27], shade, body)
    .ball([0, 0.22, -0.24], [0.07, 0.07, 0.12], body, body, [0.7, 0, 0])
    .ball([0, 0.4, 0.16], 0.155, shade, body)
    .ball([0, 0.37, 0.33], [0.085, 0.035, 0.09], 0xff8a1c, 0xffa53a);
  for (const s of [-1, 1])
    one
      .ball([s * 0.17, 0.17, -0.02], [0.05, 0.09, 0.16], shade, body)
      .ball([s * 0.085, 0.44, 0.275], 0.03, 0x2c1a14)
      .ball([s * 0.085 + 0.012, 0.455, 0.298], 0.011, 0xffffff);
  const out = new Clay().add(one, [0, 0, 0], size);
  one.drop();
  return out;
}

export function duckPond(k: Kit): Idle {
  k.water([0, 0.06, 0], 1.02, 0.76);
  rim(k.still, 1.04, 0.78, 15, 0.17);
  lily(k.still, [0.5, 0.08, 0.32], 0.2, 0xff8fbf);
  lily(k.still, [0.74, 0.08, 0.02], 0.13, null);
  lily(k.still, [-0.68, 0.08, -0.2], 0.16, null);
  reeds(k.still, [0.62, 0, -0.66], 4);
  // A big white duck and a yellow duckling that follows it round.
  const big = k.part(duck(1.05, 0xffffff, 0xe3ecf6), [0, 0, 0]);
  const small = k.part(duck(0.66, 0xffe14a, 0xffb91c), [0, 0, 0]);
  const swim = (o: typeof big, a: number, t: number) => {
    o.position.set(
      Math.cos(a) * 0.52,
      0.03 + 0.015 * Math.sin(t * 3 + a),
      Math.sin(a) * 0.3,
    );
    // Heading along the ellipse; ducks look to +z.
    o.rotation.y = Math.atan2(-Math.sin(a) * 0.52, Math.cos(a) * 0.3);
    o.rotation.z = 0.06 * Math.sin(t * 3 + a);
  };
  return (t) => {
    const a = t * 0.38 + 1;
    swim(big, a, t);
    swim(small, a - 1.15, t + 1);
  };
}

export function bubbleSpring(k: Kit): Idle {
  // A round stone bowl on a step, with a smaller one spilling into it.
  k.still
    .spin(
      [0, 0, 0],
      [
        [1.05, 0],
        [1.12, 0.12],
        [1.06, 0.36],
        [0.96, 0.4],
        [0.88, 0.34],
        [0.86, 0.2],
      ],
      0x8f86c8,
      0xe0d8ff,
    )
    .spin(
      [0, 0.2, 0],
      [
        [0.2, 0],
        [0.17, 0.4],
        [0.42, 0.6],
        [0.5, 0.72],
        [0.43, 0.74],
        [0.3, 0.64],
      ],
      0x8f86c8,
      0xf0eaff,
    );
  k.water([0, 0.29, 0], 0.93, 0.93);
  k.water([0, 0.88, 0], 0.42, 0.42);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.2;
    k.still.ball(
      [Math.cos(a) * 1.08, 0.24, Math.sin(a) * 1.08],
      0.075,
      0xff8fbf,
      i % 2 ? 0xffc4dd : 0x8ff0e0,
    );
  }
  const dome = k.part(
    new Clay()
      .ball([0, 0, 0], [0.17, 0.2, 0.17], 0x5fdcf0, 0xffffff)
      .ball([0.13, -0.05, 0.05], 0.09, 0x8fe8f6, 0xffffff)
      .ball([-0.12, -0.05, 0.07], 0.08, 0x8fe8f6, 0xffffff),
    [0, 0.94, 0],
    { shadow: false },
  );
  // Soap-round bubbles that rise, wobble and pop.
  const bubble = () =>
    new Clay()
      .ball([0, 0, 0], 0.13, 0x74d8f4, 0xe6fbff)
      .ball([-0.045, 0.06, 0.095], 0.032, 0xffffff);
  const bubbles = [0, 1, 2].map((i) => ({
    mesh: k.part(bubble(), [0, 0, 0], { shadow: false }),
    from: i / 3,
    size: 1 - i * 0.2,
  }));
  return (t) => {
    dome.scale.set(1, 1 + 0.22 * Math.sin(t * 5), 1);
    for (const { mesh, from, size } of bubbles) {
      const u = (t * 0.28 + from) % 1;
      const a = from * 9 + t * 0.6;
      mesh.position.set(
        Math.cos(a) * 0.3 * u,
        1 + u * 1.15,
        Math.sin(a) * 0.3 * u,
      );
      const grow = Math.min(1, u * 5) * (u > 0.95 ? (1 - u) * 20 : 1);
      mesh.scale.setScalar(Math.max(0.001, size * grow));
    }
  };
}

export function waterfall(k: Kit): Idle {
  const { still } = k;
  still
    .lump(
      [0, 0, -0.42],
      [
        [0, 0.5, 0, 0.62],
        [0.05, 1.05, -0.02, 0.5],
        [-0.62, 0.3, 0.08, 0.5],
        [0.64, 0.38, 0.05, 0.5],
      ],
      0x7f88aa,
      0xdde4f2,
      0.12,
    )
    .lump(
      [0, 1.47, -0.5],
      [
        [0.42, 0, 0, 0.27],
        [-0.42, 0, 0, 0.27],
        [0, 0.06, -0.2, 0.36],
      ],
      0x3fa63a,
      0xa6e64c,
    );
  k.water([0, 0.06, 0.45], 0.92, 0.6);
  const ring = new Clay();
  rim(ring, 0.94, 0.62, 13, 0.15);
  still.add(ring, [0, 0, 0.45]);
  ring.drop();
  k.fall([0, 0, 0], 0.5, [
    [1.56, -0.62],
    [1.6, -0.3],
    [1.5, -0.02],
    [1.2, 0.16],
    [0.7, 0.24],
    [0.05, 0.28],
  ]);
  lily(still, [0.5, 0.08, 0.72], 0.16, 0xffffff);
  reeds(still, [-0.92, 0, 0.1], 3);
  for (const [x, y] of [
    [-0.62, 0.86],
    [0.68, 0.94],
  ] as const)
    still.ball([x, y, -0.22], [0.26, 0.1, 0.24], 0x3fa63a, 0xa6e64c);
  const foam = k.part(
    new Clay()
      .ball([-0.24, 0, 0], [0.14, 0.09, 0.12], 0xd8f8ff, 0xffffff)
      .ball([0, 0.02, 0.05], [0.17, 0.12, 0.13], 0xd8f8ff, 0xffffff)
      .ball([0.24, 0, 0], [0.14, 0.09, 0.12], 0xd8f8ff, 0xffffff),
    [0, 0.09, 0.34],
    { shadow: false },
  );
  return (t, dt, puff) => {
    foam.scale.set(1 + 0.08 * Math.sin(t * 7), 1 + 0.25 * Math.sin(t * 9), 1);
    if (Math.random() < dt * 5) puff("splash", { x: 0, y: 0.15, z: 0.4 }, 1);
  };
}

/** The plain play spot: a stump to jump on. */
export function stump(k: Kit): Idle {
  k.still
    .spin(
      [0, 0, 0],
      [
        [0.52, 0],
        [0.4, 0.12],
        [0.37, 0.38],
        [0.35, 0.42],
      ],
      0x7d4a2a,
      0xb0743e,
    )
    .post([0, 0.39, 0], 0.35, 0.35, 0.035, 0xf1c98a, 0xffdfa6)
    .ring([0, 0.425, 0], 0.22, 0.014, 0xd49a5a, [Math.PI / 2, 0, 0])
    .ring([0, 0.425, 0], 0.1, 0.014, 0xd49a5a, [Math.PI / 2, 0, 0])
    .post([0.52, 0, 0.2], 0.05, 0.04, 0.16, CREAM)
    .ball([0.52, 0.18, 0.2], [0.13, 0.09, 0.13], 0xd8302c, 0xff5a48);
  return () => {};
}

/** A round toy ladybird that looks to -x. */
function ladybird(c: Clay, at: V3, turn: number, shell: number): void {
  const one = new Clay()
    .ball([0, 0.15, 0], [0.21, 0.18, 0.18], shell, shell)
    .ball([-0.19, 0.17, 0], 0.115, 0x33232c, 0x4a3540)
    .box([0.03, 0.19, 0], [0.34, 0.27, 0.014], 0.007, 0x33232c);
  for (const s of [-1, 1])
    one
      .ball([-0.27, 0.21, s * 0.055], 0.04, 0xffffff)
      .ball([-0.3, 0.21, s * 0.055], 0.02, 0x1a1014)
      .ball([0.02, 0.25, s * 0.12], [0.045, 0.045, 0.03], 0x33232c)
      .tube(
        [
          [-0.2, 0.26, s * 0.04],
          [-0.24, 0.34, s * 0.07],
          [-0.29, 0.37, s * 0.09],
        ],
        0.013,
        0x33232c,
        0x33232c,
        4,
      );
  c.add(one, at, 1, turn);
  one.drop();
}

export function seesaw(k: Kit): Idle {
  k.still
    .cone([0, 0, 0], 0.36, 0.62, 0x2f8fe0, 0x7fd0fb)
    .ring([0, 0.05, 0], 0.32, 0.06, 0x2466a8, [Math.PI / 2, 0, 0]);
  const c = new Clay().box(
    [0, 0, 0],
    [2.1, 0.11, 0.38],
    0.05,
    0xffa41c,
    0xffd34a,
  );
  for (const s of [-1, 1])
    c.box([s * 0.52, 0.005, 0], [0.14, 0.118, 0.386], 0.05, 0xff6a5c).tube(
      [
        [s * 0.62, 0.04, 0.15],
        [s * 0.6, 0.34, 0.1],
        [s * 0.6, 0.38, 0],
        [s * 0.6, 0.34, -0.1],
        [s * 0.62, 0.04, -0.15],
      ],
      0.032,
      0x7a4fd0,
      0x7a4fd0,
      12,
    );
  ladybird(c, [-0.88, 0.05, 0], Math.PI, 0xf0463c);
  ladybird(c, [0.88, 0.05, 0], 0, 0xff8fbf);
  c.ball([0, 0.06, 0], 0.1, 0xffffff);
  const plank = k.part(c, [0, 0.62, 0]);
  return (t) => {
    // Quick in the middle, a short rest at each end.
    const s = Math.sin(t * 1.9);
    plank.rotation.z = 0.33 * Math.sign(s) * Math.abs(s) ** 0.6;
  };
}

export function swing(k: Kit): Idle {
  const { still } = k;
  for (const s of [-1, 1]) {
    for (const z of [-0.42, 0.42])
      still.tube(
        [
          [s * 0.95, 0, z],
          [s * 0.83, 0.85, z * 0.5],
          [s * 0.72, 1.7, 0],
        ],
        [0.085, 0.07],
        0xb0743e,
        0xeab877,
        6,
      );
    still.ball([s * 0.74, 1.74, 0], 0.13, 0xff6a5c, 0xff9a8a);
  }
  still.tube(
    [
      [-0.78, 1.72, 0],
      [0, 1.76, 0],
      [0.78, 1.72, 0],
    ],
    0.08,
    WOOD,
    WOOD_HIGH,
  );
  // Bunting along the beam.
  [0xffd23f, 0x4fc3f7, 0xff8fbf, 0x7be07b].forEach((colour, i) => {
    still.cone([-0.45 + i * 0.3, 1.68, 0.09], 0.09, 0.17, colour, colour, [
      Math.PI,
      0,
      0,
    ]);
  });
  const seat = new Clay().box(
    [0, -1.18, 0],
    [0.72, 0.09, 0.36],
    0.045,
    0x2f8fe0,
    0x5ab7f2,
  );
  for (const s of [-1, 1]) {
    seat.tube(
      [
        [s * 0.3, 0, 0],
        [s * 0.3, -0.6, 0],
        [s * 0.3, -1.18, 0],
      ],
      0.026,
      CREAM,
      CREAM,
      5,
    );
    for (const y of [-0.35, -0.75])
      seat.ball([s * 0.3, y, 0], [0.07, 0.05, 0.07], 0x3fae3c, 0x8fe04c);
  }
  const ropes = k.part(seat, [0, 1.7, 0]);
  return (t) => {
    ropes.rotation.x = 0.42 * Math.sin(t * 2.1);
  };
}

export function slide(k: Kit): Idle {
  const { still } = k;
  // From the tower at the right down to the left.
  const line = (u: number): V3 => {
    const s = u * u * (3 - 2 * u);
    return [0.42 - 1.5 * u, 1.18 - 1.06 * s, 0.05];
  };
  const steps = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
  for (const side of [-1, 1])
    still.tube(
      steps.map((u): V3 => {
        const [x, y, z] = line(u);
        return [x, y + 0.1, z + side * 0.25];
      }),
      0.055,
      0xff5f4c,
      0xff8a6a,
      16,
    );
  const chute = new Clay();
  for (let i = 0; i < 16; i++) {
    const [x0, y0, z] = line(i / 16);
    const [x1, y1] = line((i + 1) / 16);
    const long = Math.hypot(x1 - x0, y1 - y0);
    chute.box(
      [(x0 + x1) / 2, (y0 + y1) / 2, z],
      [long + 0.05, 0.07, 0.48],
      0.02,
      0xffc21c,
      0xffd94a,
      [0, 0, Math.atan2(y0 - y1, x0 - x1)],
    );
  }
  still.add(chute, [0, 0, 0]);
  chute.drop();
  for (const x of [0.42, 0.95])
    for (const z of [-0.24, 0.34])
      still.post([x, 0, z], 0.06, 0.055, 1.95, 0x2f8fe0, 0x5ab7f2);
  still
    .box([0.68, 1.16, 0.05], [0.68, 0.09, 0.72], 0.04, WOOD, WOOD_HIGH)
    .spin(
      [0.68, 1.9, 0.05],
      [
        [0.58, 0],
        [0.6, 0.06],
        [0.3, 0.32],
        [0.01, 0.52],
      ],
      0x7a4fd0,
      0xb58cf5,
    )
    .ball([0.68, 2.44, 0.05], 0.08, 0xffd23f);
  for (const z of [-0.2, 0.3])
    still.tube(
      [
        [1.42, 0, z],
        [1.22, 0.6, z],
        [1.02, 1.22, z],
      ],
      0.045,
      0xff5f4c,
      0xff8a6a,
      5,
    );
  for (let i = 0; i < 4; i++)
    still.box(
      [1.35 - i * 0.085, 0.22 + i * 0.26, 0.05],
      [0.08, 0.07, 0.5],
      0.03,
      CREAM,
    );
  still.box([-0.98, 0.07, 0.05], [0.5, 0.13, 0.52], 0.05, 0xffc21c, 0xffd94a);
  // A striped ball takes the ride again and again.
  const ball = k.part(
    new Clay()
      .ball([0, 0, 0], 0.15, 0xffffff)
      .ring([0, 0, 0], 0.118, 0.045, 0x3ecf5b)
      .ring([0, 0, 0], 0.118, 0.045, 0xff5f7a, [Math.PI / 2, 0, 0]),
    [0, 0, 0],
    { shadow: false },
  );
  return (t) => {
    const s = t % 4.2;
    const u = Math.min(1, Math.max(0, (s - 0.7) / 1.3));
    const [x, y, z] = line(u ** 1.6);
    const out = Math.max(0, s - 2);
    ball.position.set(
      x - Math.min(0.12, out * 0.2),
      y + 0.19 + 0.3 * Math.exp(-out * 3) * Math.abs(Math.sin(out * 7)),
      z,
    );
    ball.rotation.z = u ** 1.6 * 9 + out;
    // It pops up at the top and shrinks away at the end.
    ball.scale.setScalar(Math.max(0.001, Math.min(1, s * 4, (4.2 - s) * 4)));
  };
}
