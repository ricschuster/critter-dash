/**
 * Habitat items of the four festivals (docs/design/11_playtest_wishes.md, E),
 * and the shapes they share with the decor of the meadow. Feet at y = 0.
 */
import { SphereGeometry, TorusGeometry } from "three";
import { Clay, type V3 } from "./clay";
import type { Idle, Kit } from "./kit";
import { LAMPS, trail } from "./roaming";

const FLAT: V3 = [Math.PI / 2, 0, 0];
const SNOW_LOW = 0xcfe2f7;
const SNOW = 0xffffff;
const BULBS = [0xff4550, 0xffcf2a, 0x4fb8ff, 0xff7ad0, 0xffa030] as const;

/** Merges a finished little clay into another and throws it away. */
function drop(into: Clay, one: Clay, at: V3, size = 1, turn: number | V3 = 0) {
  into.add(one, at, size, turn);
  one.drop();
}

/** A gift box with a ribbon and a bow; `s` is its width. */
export function gift(
  c: Clay,
  at: V3,
  s: number,
  paper: number,
  ribbon: number,
  turn = 0,
): void {
  const one = new Clay()
    .box([0, 0.36, 0], [1, 0.72, 1], 0.07, paper, paper)
    .box([0, 0.73, 0], [1.1, 0.2, 1.1], 0.07, paper, paper)
    .box([0, 0.42, 0], [0.2, 0.88, 1.13], 0.02, ribbon)
    .box([0, 0.42, 0], [1.13, 0.88, 0.2], 0.02, ribbon)
    .ball([0, 0.9, 0], 0.1, ribbon);
  for (const k of [-1, 1])
    one.ring([k * 0.19, 0.98, 0], 0.15, 0.06, ribbon, [0, 0.3 * k, 0]);
  drop(c, one, at, s, turn);
}

/** A small ball with few corners: dots, ribs and lights come in dozens. */
export function bit(
  c: Clay,
  at: V3,
  r: V3 | number,
  low: number,
  high = low,
  turn: V3 = [0, 0, 0],
  round = 7,
): void {
  const size: V3 = typeof r === "number" ? [r, r, r] : r;
  const g = new SphereGeometry(1, round, Math.ceil(round * 0.7));
  c.put(g, at, low, high, turn, size);
}

/** Where the lights of a fir go, by string. */
type Bulbs = readonly [Clay, Clay];

/** A snowy fir about 2.75 high, with baubles, tinsel and lights. */
export function fir(c: Clay, bulbs: Bulbs): void {
  c.post([0, -0.05, 0], 0.17, 0.13, 0.5, 0x6b442c, 0x9a6a44);
  const tiers = [
    [0.98, 0.32],
    [0.78, 0.95],
    [0.56, 1.52],
    [0.34, 2.02],
  ] as const;
  let n = 0;
  tiers.forEach(([r, y], tier) => {
    c.spin(
      [0, y, 0],
      [
        [0.02, 0.06],
        [r * 0.86, 0],
        [r, 0.05],
        [r * 0.97, 0.13],
        [r * 0.6, 0.42],
        [r * 0.2, 0.8],
        [0.01, 0.86],
      ],
      0x1c7a45,
      0x56c467,
    );
    // Snow on the upper part, running down in rounded tongues.
    c.spin(
      [0, y, 0],
      [
        [r * 0.56, 0.47],
        [r * 0.5, 0.54],
        [r * 0.24, 0.81],
        [0.01, 0.89],
      ],
      SNOW_LOW,
      SNOW,
    );
    const tongues = 9 - tier * 2;
    for (let i = 0; i < tongues; i++) {
      const a = (i / tongues) * Math.PI * 2 + tier;
      c.ball(
        [Math.sin(a) * r * 0.63, y + 0.42, Math.cos(a) * r * 0.63],
        [r * 0.15, 0.045, 0.13],
        SNOW_LOW,
        SNOW,
        [0.75, a, 0],
      );
    }
    // Lights and baubles take turns round the edge.
    const spots = 12 - tier * 2;
    for (let i = 0; i < spots; i++) {
      const a = (i / spots) * Math.PI * 2 + tier * 0.5;
      const at: V3 = [
        Math.sin(a) * r * 0.99,
        y + 0.05 + (i % 2 ? 0 : 0.05),
        Math.cos(a) * r * 0.99,
      ];
      const colour = BULBS[n++ % BULBS.length] as number;
      if (i % 2) c.ball([at[0], at[1] - 0.05, at[2]], 0.1, colour);
      else bit(bulbs[(i / 2) % 2 ? 0 : 1], at, 0.08, colour);
    }
  });
}

/** A five-pointed star facing +z, its middle at 0. */
export function star(c: Clay, r: number): void {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    c.cone([0, 0, 0], r * 0.42, r, 0xffc21c, 0xfff0a0, [0, 0, a]);
  }
  c.ball([0, 0, 0], [r * 0.45, r * 0.45, r * 0.3], 0xffd84a, 0xfff3b0);
}

export function christmasTree(k: Kit): Idle {
  fir(k.still, [k.blinkA, k.blinkB]);
  k.still.ball([0, 0, 0], [1.1, 0.07, 1], SNOW_LOW, SNOW);
  gift(k.still, [0.72, 0.03, 0.72], 0.42, 0xf0394f, 0xffe08a, 0.35);
  gift(k.still, [-0.7, 0.03, 0.78], 0.36, 0x4fb8f5, 0xffffff, -0.3);
  gift(k.still, [0.2, 0.03, 1.02], 0.27, 0xa77bf0, 0xffd84a, 0.1);
  const top = new Clay();
  star(top, 0.27);
  const shining = k.part(top, [0, 2.98, 0], { glow: true });
  return (t, dt, puff) => {
    shining.rotation.z = 0.12 * Math.sin(t * 1.6);
    if (Math.random() < dt * 1.1)
      puff("sparkle", { x: 0, y: 2.95, z: 0.2 }, 1, 0xfff0a0);
  };
}

/** An egg is a little narrower at the top. */
const EGG_TAPER = 0.17;

/** A painted egg standing on its round end; `r` is half its width. */
export function egg(
  c: Clay,
  at: V3,
  r: number,
  base: number,
  band: number,
  dots: number,
  turn: V3 = [0, 0, 0],
): void {
  const g = new SphereGeometry(1, 16, 12);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const k = 1 - EGG_TAPER * p.getY(i);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * 1.28, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const wide = (y: number) => Math.sqrt(1 - y * y) * (1 - EGG_TAPER * y);
  const one = new Clay().put(g, [0, 1.28, 0], base, base);
  for (const y of [-0.32, 0.36])
    one.put(
      new TorusGeometry(wide(y), 0.07, 5, 18),
      [0, 1.28 + y * 1.28, 0],
      band,
      band,
      FLAT,
    );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    bit(
      one,
      [Math.sin(a) * wide(0.02), 1.3, Math.cos(a) * wide(0.02)],
      [0.15, 0.17, 0.06],
      dots,
      dots,
      [0, a, 0],
    );
    if (i % 2) continue;
    const y = 0.68;
    bit(
      one,
      [Math.sin(a) * wide(y), 1.28 + y * 1.28, Math.cos(a) * wide(y)],
      0.09,
      dots,
    );
  }
  drop(c, one, at, r, turn);
}

/** A tulip on its stem. */
export function tulip(c: Clay, at: V3, h: number, petal: number): void {
  const [x, y, z] = at;
  c.tube(
    [
      [x, y - 0.03, z],
      [x + 0.02, y + h * 0.5, z],
      [x, y + h * 0.8, z],
    ],
    0.022,
    0x3f9f3a,
    0x7fd052,
    4,
  );
  for (const s of [-1, 1])
    c.ball(
      [x + s * h * 0.13, y + h * 0.28, z],
      [h * 0.06, h * 0.26, h * 0.03],
      0x3f9f3a,
      0x8fe04c,
      [0, 0, -s * 0.4],
    );
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09 + 0.5;
    c.ball(
      [x + Math.sin(a) * h * 0.07, y + h * 0.92, z + Math.cos(a) * h * 0.07],
      [h * 0.11, h * 0.19, h * 0.11],
      petal,
    );
  }
}

export function eggNest(k: Kit): Idle {
  const { still } = k;
  // Straw, laid round and round.
  const straw = [0xb98237, 0xd9a24a, 0xf0c869, 0xcf9440] as const;
  still.ball([0, 0.1, 0], [0.86, 0.13, 0.72], 0x9a6a2c, 0xd9a24a);
  for (let ring = 0; ring < 4; ring++)
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + ring * 0.29;
      const r = 0.8 + 0.1 * Math.sin(ring * 1.3) + (ring === 3 ? 0.03 : 0);
      const y = 0.09 + ring * 0.11;
      const end = (b: number, up: number): V3 => [
        Math.cos(b) * (r + 0.05 * Math.sin(b * 5 + ring)),
        y + up,
        Math.sin(b) * (r + 0.05 * Math.sin(b * 5 + ring)) * 0.86,
      ];
      const colour = straw[(i + ring) % 4] as number;
      still.tube(
        [end(a, -0.03), end(a + 0.36, 0.05), end(a + 0.74, 0)],
        [0.075, 0.05],
        colour,
        straw[(i + ring + 1) % 4],
        5,
      );
    }
  tulip(still, [-1.02, 0, 0.42], 0.5, 0xff7fb0);
  tulip(still, [-0.88, 0, 0.66], 0.4, 0xffc93a);
  tulip(still, [1.04, 0, 0.36], 0.46, 0xb58cf5);
  egg(
    still,
    [-0.02, 0.2, 0.34],
    0.23,
    0xfff08a,
    0xff7fb0,
    0x54c8f5,
    [-0.2, 0, 0],
  );
  const painted = (base: number, band: number, dots: number, r: number) => {
    const c = new Clay();
    egg(c, [0, 0, 0], r, base, band, dots);
    return c;
  };
  const left = k.part(
    painted(0xff9ecb, 0xffffff, 0xfff08a, 0.31),
    [-0.44, 0.17, 0.02],
    { shadow: false },
  );
  const right = k.part(
    painted(0x8fd4ff, 0xffffff, 0xff8fbf, 0.29),
    [0.45, 0.17, 0.04],
    { shadow: false },
  );
  // A chick in half a shell, which looks out every now and then.
  const shell = new Clay().spin(
    [0, 0, 0],
    [
      [0.02, 0],
      [0.18, 0.05],
      [0.29, 0.2],
      [0.32, 0.38],
      [0.3, 0.4],
      [0.26, 0.3],
    ],
    0x9be8c4,
    0xd8fff0,
  );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    shell.cone(
      [Math.cos(a) * 0.3, 0.36, Math.sin(a) * 0.3],
      0.1,
      0.12,
      0xc4f7e2,
      0xeafff6,
    );
  }
  drop(still, shell, [0.02, 0.2, -0.26], 1.1);
  const chick = new Clay()
    .ball([0, 0.1, 0], [0.24, 0.22, 0.22], 0xffc21c, 0xffe35a)
    .ball([0, 0.36, 0.02], 0.2, 0xffc93a, 0xffee7a)
    .cone([0, 0.34, 0.19], 0.05, 0.1, 0xff8a1c, 0xffa53a, FLAT)
    .ball([0.02, 0.57, 0], [0.025, 0.07, 0.025], 0xffd23f)
    .ball(
      [-0.04, 0.56, 0],
      [0.025, 0.05, 0.025],
      0xffd23f,
      0xffd23f,
      [0, 0, 0.5],
    );
  for (const s of [-1, 1])
    chick
      .ball([s * 0.085, 0.4, 0.18], 0.035, 0x2c1a14)
      .ball([s * 0.085 + 0.012, 0.415, 0.208], 0.012, 0xffffff)
      .ball([s * 0.14, 0.33, 0.145], [0.035, 0.025, 0.02], 0xff9ab0)
      .ball([s * 0.23, 0.12, 0], [0.05, 0.12, 0.12], 0xffb91c, 0xffd84a);
  const peep = k.part(chick, [0.02, 0.4, -0.26], { shadow: false });
  return (t) => {
    // Something is about to hatch: a quick wobble, then a rest.
    const wobble = (u: number) =>
      Math.max(0, Math.sin(u)) ** 3 * Math.sin(u * 14);
    left.rotation.z = 0.16 + 0.13 * wobble(t * 0.9);
    right.rotation.z = -0.16 + 0.13 * wobble(t * 0.9 + 2.4);
    const up = 0.5 + 0.5 * Math.sin(t * 1.3);
    peep.position.y = 0.36 + 0.13 * up;
    peep.rotation.y = 0.5 * Math.sin(t * 0.8);
    peep.rotation.z = 0.08 * Math.sin(t * 2.6);
  };
}

const SAND = 0xdca656;
const SAND_HIGH = 0xffe7ac;

/** A bucket of sand with a spade in it. */
export function bucket(c: Clay, at: V3, size: number, colour: number): void {
  const one = new Clay()
    .spin(
      [0, 0, 0],
      [
        [0.02, 0],
        [0.3, 0],
        [0.4, 0.62],
        [0.45, 0.64],
        [0.45, 0.7],
        [0.38, 0.7],
      ],
      colour,
      colour,
    )
    .ball([0, 0.66, 0], [0.38, 0.12, 0.38], SAND, SAND_HIGH)
    .tube(
      [
        [-0.42, 0.66, 0],
        [-0.36, 0.42, 0.32],
        [0, 0.3, 0.48],
        [0.36, 0.42, 0.32],
        [0.42, 0.66, 0],
      ],
      0.03,
      0xffffff,
    );
  one.tube(
    [
      [0.1, 0.6, -0.05],
      [0.2, 1, -0.08],
      [0.28, 1.3, -0.1],
    ],
    0.045,
    0xffd23f,
    0xffe88a,
    4,
  );
  one.ball(
    [0.29, 1.34, -0.1],
    [0.14, 0.06, 0.06],
    0xffd23f,
    0xffe88a,
    [0, 0, -0.25],
  );
  drop(c, one, at, size);
}

/** A scallop shell leaning back, its fan up. */
export function scallop(c: Clay, at: V3, r: number, colour: number, turn = 0) {
  const one = new Clay();
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.33;
    one.ball(
      [Math.sin(a) * 0.55, 0.12 + Math.cos(a) * 0.55, 0],
      [0.16, 0.5, 0.13],
      0xfff2e4,
      colour,
      [0, 0, -a],
    );
  }
  one.box([0, 0.1, 0], [0.5, 0.18, 0.16], 0.07, colour);
  drop(c, one, at, r, [-0.35, turn, 0]);
}

export function sandCastle(k: Kit): Idle {
  const { still } = k;
  still.ball([0, 0, 0], [1.16, 0.12, 0.92], SAND, SAND_HIGH);
  /** A round tower with a crown of blocks. */
  const tower = (x: number, z: number, r: number, h: number) => {
    still.post([x, 0.04, z], r * 1.16, r, h, SAND, SAND_HIGH).spin(
      [x, h - 0.03, z],
      [
        [r * 0.95, 0],
        [r * 1.24, 0.09],
        [r * 1.24, 0.15],
        [0.01, 0.15],
      ],
      0xe9b96a,
      SAND_HIGH,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      still.box(
        [x + Math.sin(a) * r, h + 0.18, z + Math.cos(a) * r],
        [r * 0.62, 0.17, r * 0.42],
        0.03,
        0xf3cb80,
        0xfff0c4,
        [0, a, 0],
      );
    }
  };
  tower(0, -0.18, 0.36, 1.12);
  for (const s of [-1, 1]) {
    tower(s * 0.7, 0.34, 0.2, 0.66);
    tower(s * 0.66, -0.5, 0.18, 0.78);
    // Walls, with a little sag in the middle.
    still.box([s * 0.36, 0.25, 0.36], [0.5, 0.44, 0.2], 0.05, SAND, SAND_HIGH);
    still.box(
      [s * 0.69, 0.25, -0.08],
      [0.18, 0.42, 0.7],
      0.05,
      SAND,
      SAND_HIGH,
    );
  }
  // A gate between two pillars, and windows.
  still
    .box([0, 0.36, 0.36], [0.46, 0.66, 0.26], 0.07, SAND, SAND_HIGH)
    .ball([0, 0.22, 0.48], [0.15, 0.27, 0.05], 0x8a5a2c, 0x9a683a)
    .ball([0, 0.78, 0.2], [0.075, 0.11, 0.04], 0x8a5a2c)
    .ball([-0.7, 0.42, 0.53], [0.05, 0.08, 0.03], 0x8a5a2c)
    .ball([0.7, 0.42, 0.53], [0.05, 0.08, 0.03], 0x8a5a2c);
  scallop(still, [0, 0.56, 0.5], 0.19, 0xff8fa8);
  scallop(still, [-0.38, 0.06, 0.78], 0.2, 0xffb46a, 0.4);
  scallop(still, [0.4, 0.3, 0.47], 0.12, 0x9adcf0);
  scallop(still, [-0.38, 0.3, 0.47], 0.12, 0xc9a8fa);
  bucket(still, [0.86, 0.06, 0.78], 0.42, 0xff5f6d);
  // A starfish on the sand.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    still.ball(
      [0.3 + Math.sin(a) * 0.07, 0.13, 0.82 + Math.cos(a) * 0.07],
      [0.04, 0.03, 0.09],
      0xff8a4c,
      0xffb07a,
      [0, a, 0],
    );
  }
  still.post([0, 1.2, -0.18], 0.028, 0.022, 0.86, 0xffffff);
  still.ball([0, 2.08, -0.18], 0.05, 0xffd23f);
  // The flag hangs from its pole, in three pieces that follow each other.
  const cloth = [0xff5f6d, 0xffffff, 0xff5f6d].map((colour, i) => {
    const h = 0.36 - i * 0.09;
    return new Clay().box([0.09, 0, 0], [0.2, h, 0.03], 0.012, colour);
  });
  let parent = k.part(cloth[0] as Clay, [0.02, 1.86, -0.18], { shadow: false });
  const flag = [parent];
  for (const c of cloth.slice(1)) {
    parent = k.part(c, [0.17, 0, 0], { shadow: false, parent });
    flag.push(parent);
  }
  return (t) => {
    flag.forEach((piece, i) => {
      piece.rotation.y = (i ? 0.42 : 0.25) * Math.sin(t * 4.2 - i * 1.1);
    });
  };
}

/**
 * A round pumpkin with a glad face that shines, looking to +z. The body goes
 * into `c`, the light of the face into `light`.
 */
export function pumpkin(
  c: Clay,
  light: Clay,
  at: V3,
  r: number,
  turn = 0,
  wink = false,
): void {
  const one = new Clay();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    bit(
      one,
      [Math.sin(a) * 0.52, 0.78, Math.cos(a) * 0.52],
      [0.44, 0.78, 0.5],
      0xe2600f,
      0xffa53a,
      [0, a, 0],
      11,
    );
  }
  one
    .tube(
      [
        [0, 1.42, 0],
        [0.02, 1.68, 0],
        [0.16, 1.86, 0.02],
      ],
      [0.15, 0.09],
      0x4f8a2e,
      0x8fc04a,
      5,
    )
    .ball(
      [0.3, 1.52, 0.12],
      [0.26, 0.05, 0.16],
      0x4f9a34,
      0x8fd84c,
      [0, 0.3, -0.2],
    );
  const face = new Clay();
  for (const s of [-1, 1]) {
    if (wink && s > 0)
      face.tube(
        [
          [0.2, 0.96, 0.98],
          [0.33, 1.05, 0.94],
          [0.46, 0.96, 0.87],
        ],
        0.045,
        0xfff0a0,
      );
    else
      face.ball([s * 0.33, 1, 0.92], [0.13, 0.18, 0.08], 0xffd84a, 0xfff6b8, [
        0,
        s * 0.34,
        0,
      ]);
    one.ball([s * 0.6, 0.76, 0.8], [0.11, 0.07, 0.05], 0xff8f7a, 0xff8f7a, [
      0,
      s * 0.65,
      0,
    ]);
  }
  face.tube(
    [
      [-0.4, 0.7, 0.93],
      [-0.22, 0.53, 1.01],
      [0, 0.47, 1.04],
      [0.22, 0.53, 1.01],
      [0.4, 0.7, 0.93],
    ],
    0.062,
    0xffe06a,
    0xffe06a,
    14,
  );
  drop(c, one, at, r, turn);
  drop(light, face, at, r, turn);
}

export function jackLantern(k: Kit): Idle {
  const { still } = k;
  // Fallen leaves for a path, in warm colours.
  const leaves = [0xf08a2a, 0xffc24a, 0xe25a34, 0xd9a03a] as const;
  trail(k, 0.2).forEach(({ x, z, sx, sz }, i) => {
    for (const s of [-1, 0, 1]) {
      const off = s * 0.2 + 0.07 * Math.sin(i * 2.7 + s);
      const a = i * 1.9 + s * 2.2;
      const colour = leaves[(i + s + 1) % 4] as number;
      still.ball(
        [x + sx * off, 0.018, z + sz * off],
        [0.125, 0.014, 0.075],
        colour,
        colour,
        [0.1 * Math.sin(a * 3), a, 0.08],
      );
    }
  });
  const places: V3[] = [];
  LAMPS.forEach(([x, z, lean], i) => {
    if (k.picture !== z > 1.4) return;
    const r = i % 2 ? 0.24 : 0.29;
    pumpkin(still, k.candle, [x, 0, z], r, lean * 0.35, i % 3 === 1);
    if (i % 2 === 0)
      pumpkin(
        still,
        k.candle,
        [x - lean * 0.36, 0, z + 0.22],
        0.15,
        lean * 0.5,
      );
    places.push([x, r, z]);
  });
  return (_t, dt, puff) => {
    if (Math.random() > dt * 1.4) return;
    const at = places[Math.floor(Math.random() * places.length)];
    if (at) puff("sparkle", { x: at[0], y: at[1] * 2, z: at[2] }, 1, 0xffc24a);
  };
}
