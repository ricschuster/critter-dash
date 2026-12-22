/** Habitat items: homes and trees. Doors look to +z; feet at y = 0. */
import { Clay, type V3 } from "./clay";
import type { Idle, Kit } from "./kit";

const BARK = 0x7d4a2a;
const WOOD = 0xc4854c;
const CREAM = 0xfff0cf;
const LEAF = 0x2f9a3a;
const LEAF_HIGH = 0x8fe04c;
const WARM = 0xffd95e;

/** A round front door with a frame, a window and a knob, facing +z. */
function door(k: Kit, at: V3, r: number, colour: number, frame: number): void {
  const [x, y, z] = at;
  const flat: V3 = [Math.PI / 2, 0, 0];
  k.still
    .post([x, y, z - 0.06], r * 1.02, r, 0.1, colour, colour, flat)
    .ring([x, y, z + 0.02], r * 1.04, r * 0.16, frame)
    .box([x, y, z + 0.045], [r * 0.07, r * 1.8, 0.02], 0.01, frame)
    .ball([x + r * 0.55, y - r * 0.05, z + 0.08], r * 0.11, 0xffc933);
  k.shine.post(
    [x, y + r * 0.42, z + 0.03],
    r * 0.3,
    r * 0.3,
    0.035,
    WARM,
    WARM,
    flat,
  );
  k.still.ring([x, y + r * 0.42, z + 0.06], r * 0.3, r * 0.07, frame);
}

/** A small round window that shines, facing +z turned by `yaw`. */
function pane(k: Kit, at: V3, r: number, frame: number, yaw = 0): void {
  k.still.ring(at, r, r * 0.24, frame, [0, yaw, 0]);
  k.shine.ball(at, [r, r, r * 0.3], WARM, WARM, [0, yaw, 0]);
}

function flower(c: Clay, at: V3, r: number, petal: number): void {
  const [x, y, z] = at;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    c.ball(
      [x + Math.cos(a) * r, y, z + Math.sin(a) * r],
      [r * 0.72, r * 0.4, r * 0.72],
      petal,
    );
  }
  c.ball([x, y + r * 0.2, z], r * 0.5, 0xffc933);
}

/** Smoke from a chimney: soft puffs that rise, swell and melt away. */
function smoke(k: Kit, at: V3): Idle {
  const puffs = [0, 0.5].map((from) => ({
    from,
    mesh: k.part(
      new Clay()
        .ball([0, 0, 0], 0.17, 0xdfe9f5, 0xffffff)
        .ball([0.14, 0.05, 0], 0.12, 0xdfe9f5, 0xffffff)
        .ball([-0.12, -0.03, 0.03], 0.11, 0xdfe9f5, 0xffffff),
      at,
      { shadow: false },
    ),
  }));
  return (t) => {
    for (const { from, mesh } of puffs) {
      const u = (t * 0.32 + from) % 1;
      mesh.position.set(
        at[0] + 0.25 * u * u + 0.05 * Math.sin(t * 2 + from * 6),
        at[1] + u * 0.75,
        at[2],
      );
      mesh.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * u ** 0.7)));
    }
  };
}

/** The plain house spot: a grassy burrow. */
export function burrow(k: Kit): Idle {
  k.still
    .lump(
      [0, -0.05, -0.2],
      [
        [0, 0.2, 0, 0.9],
        [0.75, 0.05, -0.1, 0.55],
        [-0.75, 0, 0, 0.55],
      ],
      0x4fae38,
      0x9be24e,
    )
    .ball([0, 0.36, 0.6], [0.4, 0.42, 0.14], 0x4a2c1c, 0x5d3a24)
    .ball([0.52, 0.06, 0.78], [0.17, 0.12, 0.15], 0x9aa2b8, 0xdfe5f0)
    .ball([-0.5, 0.05, 0.82], [0.13, 0.1, 0.12], 0x9aa2b8, 0xdfe5f0);
  flower(k.still, [0.4, 0.98, 0.15], 0.08, 0xffffff);
  return () => {};
}

export function logHouse(k: Kit): Idle {
  const { still } = k;
  const along: V3 = [Math.PI / 2, 0, 0];
  // The log lies toward the viewer: bark, then the cut face with its rings.
  still
    .spin(
      [0, 0.98, -1.15],
      [
        [0.02, 0],
        [0.95, 0.02],
        [1.1, 0.16],
        [1.05, 1.1],
        [1.12, 2.1],
        [1.08, 2.24],
        [0.96, 2.28],
      ],
      BARK,
      WOOD,
      along,
    )
    .post([0, 0.98, 1.02], 0.99, 0.99, 0.08, 0xf1c98a, 0xffdfa6, along)
    .ring([0, 0.98, 1.1], 0.86, 0.022, 0xd49a5a)
    .ring([0, 0.98, 1.1], 0.72, 0.018, 0xd49a5a);
  for (let i = 0; i < 7; i++) {
    const a = -0.6 + i * 0.72;
    still.tube(
      [
        [Math.cos(a) * 1.07, 0.98 + Math.sin(a) * 1.07, 0.95],
        [Math.cos(a + 0.05) * 1.06, 0.98 + Math.sin(a + 0.05) * 1.06, 0],
        [Math.cos(a) * 1.08, 0.98 + Math.sin(a) * 1.08, -0.9],
      ],
      0.05,
      BARK,
      BARK,
      8,
    );
  }
  door(k, [0, 0.72, 1.12], 0.5, 0xff7a5c, 0xb0472e);
  pane(k, [-0.62, 1.32, 1.12], 0.15, 0xb0472e);
  pane(k, [0.62, 1.32, 1.12], 0.15, 0xb0472e);
  // Moss for a roof, with flowers in it.
  still
    .lump(
      [0, 1.92, 0],
      [
        [0, 0, 0.55, 0.52],
        [0.45, -0.1, 0, 0.55],
        [-0.45, -0.12, 0.1, 0.56],
        [0.1, 0, -0.55, 0.55],
      ],
      0x4db33c,
      0xb4e84c,
      0.22,
    )
    .post([0.62, 1.95, -0.35], 0.2, 0.17, 0.75, BARK, WOOD)
    .ring([0.62, 2.7, -0.35], 0.17, 0.05, 0xe0a566, [Math.PI / 2, 0, 0])
    .box([0, 0.08, 1.42], [0.85, 0.16, 0.5], 0.08, 0xb9bfd0, 0xe6ebf5);
  flower(still, [-0.4, 2.4, 0.42], 0.11, 0xffffff);
  flower(still, [0.15, 2.5, 0.6], 0.09, 0xff8fbf);
  flower(still, [-0.05, 2.5, -0.1], 0.1, 0xffffff);
  // A branch with a letter box.
  still
    .post([-1.12, 0, 1.2], 0.05, 0.05, 0.62, BARK, WOOD)
    .box([-1.12, 0.72, 1.2], [0.24, 0.24, 0.34], 0.1, 0x2f8fe0, 0x5ab7f2)
    .box([-0.98, 0.84, 1.24], [0.03, 0.2, 0.08], 0.01, 0xff5a4d);
  return smoke(k, [0.62, 2.85, -0.35]);
}

export function mushroomCottage(k: Kit): Idle {
  k.still
    .spin(
      [0, 0, 0],
      [
        [0.02, 0],
        [0.95, 0],
        [1.02, 0.14],
        [0.86, 0.7],
        [0.76, 1.3],
        [0.72, 1.7],
      ],
      0xf2d9b0,
      0xfffaea,
    )
    .box([0, 0.05, 1.15], [0.8, 0.12, 0.45], 0.06, 0xb9bfd0, 0xe6ebf5);
  door(k, [0, 0.6, 0.86], 0.42, 0x3fa9e8, 0x2466a8);
  pane(k, [-0.58, 1.1, 0.55], 0.15, 0x2466a8, -0.8);
  pane(k, [0.58, 1.1, 0.55], 0.15, 0x2466a8, 0.8);

  const cap = new Clay();
  cap
    .spin(
      [0, 0, 0],
      [
        [0.5, 0.1],
        [1.1, -0.02],
        [1.42, 0],
        [1.5, 0.12],
        [1.42, 0.45],
        [1.15, 0.86],
        [0.75, 1.14],
        [0.35, 1.27],
        [0.01, 1.3],
      ],
      0xd8302c,
      0xff5a48,
    )
    .spin(
      [0, -0.03, 0],
      [
        [0.4, 0.1],
        [0.9, 0],
        [1.3, 0],
      ],
      0xffe9c8,
    );
  // Spots lie on the cap: a ring low down, one higher and the crown.
  for (const [n, r, y, lean, s] of [
    [7, 1.4, 0.48, 1.05, 0.24],
    [4, 0.92, 1.03, 0.62, 0.21],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.35 + n;
      const spot = new Clay().ball(
        [0, 0, 0],
        [s, 0.05, s],
        0xfff6e2,
        0xffffff,
        [0, 0, -lean],
      );
      cap.add(spot, [Math.cos(a) * r, y, -Math.sin(a) * r], 1, a);
      spot.drop();
    }
  cap
    .ball([0, 1.3, 0], [0.26, 0.05, 0.26], 0xffffff)
    .post([0.72, 0.85, -0.45], 0.16, 0.16, 0.7, 0xc98a5a, 0xe8b07c)
    .ring([0.72, 1.55, -0.45], 0.16, 0.05, 0xa8623a, [Math.PI / 2, 0, 0]);
  const top = k.part(cap, [0, 1.55, 0]);
  // A little one next door.
  k.still.post([1.22, 0, 0.75], 0.15, 0.12, 0.42, 0xf2d9b0, 0xfffaea).spin(
    [1.22, 0.36, 0.75],
    [
      [0.3, 0],
      [0.36, 0.06],
      [0.26, 0.24],
      [0.01, 0.32],
    ],
    0xe8881c,
    0xffc24a,
  );
  const puffs = smoke(k, [0.72, 3.2, -0.45]);
  return (t, dt, puff) => {
    top.scale.y = 1 + 0.018 * Math.sin(t * 1.7);
    top.rotation.z = 0.012 * Math.sin(t * 0.9);
    puffs(t, dt, puff);
  };
}

export function treeHouse(k: Kit): Idle {
  const { still } = k;
  still
    .tube(
      [
        [0.15, -0.1, -0.35],
        [0, 1, -0.4],
        [0.1, 2, -0.45],
        [0, 2.9, -0.5],
      ],
      [0.5, 0.3],
      BARK,
      WOOD,
    )
    .tube(
      [
        [-0.65, -0.05, 0],
        [-0.25, 0.25, -0.25],
        [0, 0.9, -0.4],
      ],
      [0.12, 0.25],
      BARK,
    )
    .tube(
      [
        [0.8, -0.05, -0.1],
        [0.42, 0.25, -0.25],
        [0.1, 0.9, -0.4],
      ],
      [0.12, 0.25],
      BARK,
    )
    .lump(
      [0, 3.05, -0.75],
      [
        [0, 0.1, 0, 0.95],
        [0.95, -0.25, 0.1, 0.65],
        [-0.95, -0.3, 0.1, 0.68],
        [0.1, 0.62, 0, 0.65],
      ],
      LEAF,
      LEAF_HIGH,
    );
  // Deck, cabin and roof.
  still.spin(
    [0, 1.2, 0.1],
    [
      [0.01, 0],
      [1.02, 0],
      [1.08, 0.07],
      [1.02, 0.14],
      [0.01, 0.14],
    ],
    0xb0743e,
    0xe6b071,
  );
  for (const a of [-0.75, -0.25, 0.25, 0.75])
    if (Math.abs(a) > 0.3)
      still.post(
        [Math.sin(a) * 1, 1.3, 0.1 + Math.cos(a) * 0.98],
        0.04,
        0.04,
        0.36,
        WOOD,
        CREAM,
      );
  for (const s of [-1, 1])
    still.tube(
      [
        [s * 1.04, 1.62, 0.1],
        [s * 0.93, 1.64, 0.6],
        [s * 0.62, 1.64, 0.92],
      ],
      0.035,
      CREAM,
      CREAM,
      6,
    );
  still.box([0, 1.82, 0], [1.24, 1, 0.98], 0.1, 0xe8a552, 0xffcf80);
  for (const y of [1.55, 1.8, 2.05])
    still.box([0, y, 0.49], [1.16, 0.02, 0.02], 0.01, 0xc27f3c);
  for (const s of [-1, 1])
    still.box(
      [s * 0.4, 2.48, 0.02],
      [0.98, 0.13, 1.3],
      0.06,
      0x7a4fd0,
      0xa978f0,
      [0, 0, -s * 0.62],
    );
  still.put(gable(), [0, 2.28, 0.44], 0xffcf80);
  door(k, [0.24, 1.72, 0.52], 0.29, 0x3ecf5b, 0x1f8a3c);
  pane(k, [-0.32, 1.88, 0.5], 0.15, 0x7a4fd0);
  // The ladder to the deck.
  for (const s of [-1, 1])
    still.tube(
      [
        [-0.35 + s * 0.17, 0, 1.55],
        [-0.35 + s * 0.17, 0.7, 1.32],
        [-0.35 + s * 0.17, 1.42, 1.1],
      ],
      0.04,
      WOOD,
      CREAM,
      5,
    );
  for (let i = 0; i < 5; i++)
    still.box(
      [-0.35, 0.2 + i * 0.25, 1.49 - i * 0.082],
      [0.36, 0.06, 0.06],
      0.02,
      CREAM,
    );
  // A lantern on a rope and a flag, both in the wind.
  const lamp = new Clay();
  lamp
    .tube(
      [
        [0, 0, 0],
        [0, -0.2, 0],
        [0, -0.4, 0],
      ],
      0.018,
      CREAM,
      CREAM,
      4,
    )
    .ball([0, -0.52, 0], [0.13, 0.15, 0.13], 0xffa62e, 0xffe27a)
    .post([0, -0.4, 0], 0.08, 0.06, 0.05, 0x7a4fd0);
  const swing = k.part(lamp, [0.95, 2.55, 0.2], { shadow: false });
  still.tube(
    [
      [0.3, 2.62, -0.4],
      [0.7, 2.66, 0],
      [0.95, 2.56, 0.2],
    ],
    0.05,
    BARK,
    WOOD,
    6,
  );
  const flag = new Clay().box(
    [0.24, 0, 0],
    [0.46, 0.27, 0.03],
    0.014,
    0xff5f7a,
    0xff8fa3,
  );
  still.post([-0.55, 2.35, 0.5], 0.03, 0.03, 0.85, CREAM);
  const wave = k.part(flag, [-0.55, 3.03, 0.5], { shadow: false });
  return (t) => {
    swing.rotation.z = 0.22 * Math.sin(t * 1.6);
    wave.rotation.y = 0.35 * Math.sin(t * 2.4);
    wave.scale.x = 1 + 0.06 * Math.sin(t * 5);
  };
}

/** The three-sided wall under the roof ridge. */
function gable() {
  const g = new Clay();
  g.cone([0, 0, 0], 0.62, 0.45, 0xffffff);
  const shape = g.build();
  shape.deleteAttribute("color");
  return shape.scale(1, 1, 0.12);
}

/** The plain tree spot: a small round tree. */
export function plainTree(k: Kit): Idle {
  k.still.tube(
    [
      [0, -0.1, 0],
      [0.04, 0.6, 0],
      [0, 1.4, 0],
    ],
    [0.2, 0.13],
    BARK,
    WOOD,
    6,
  );
  const crown = k.part(
    new Clay().lump(
      [0, 0, 0],
      [
        [0, 0.55, 0, 0.75],
        [0.5, 0.25, 0.1, 0.45],
        [-0.5, 0.3, 0.1, 0.45],
      ],
      LEAF,
      LEAF_HIGH,
    ),
    [0, 1.1, 0],
  );
  return (t) => {
    crown.rotation.z = 0.02 * Math.sin(t * 1.1);
  };
}

export function appleTree(k: Kit): Idle {
  k.still
    .tube(
      [
        [0, -0.1, 0],
        [-0.08, 0.6, 0],
        [0.05, 1.5, 0],
      ],
      [0.32, 0.2],
      BARK,
      WOOD,
    )
    .tube(
      [
        [0, 0.9, 0],
        [0.35, 1.3, 0.1],
        [0.6, 1.7, 0.1],
      ],
      [0.12, 0.08],
      BARK,
      WOOD,
      6,
    );
  const apple = (c: Clay, [x, y, z]: V3, r: number) =>
    c
      .ball([x, y, z], [r, r * 0.92, r], 0xd21f2e, 0xff5648)
      .post([x, y + r * 0.8, z], 0.02, 0.02, r * 0.5, BARK)
      .ball(
        [x + r * 0.35, y + r * 1.15, z],
        [r * 0.38, r * 0.1, r * 0.2],
        0x8fe04c,
        0x8fe04c,
        [0, 0, 0.4],
      );
  const crown = new Clay().lump(
    [0, 0, 0],
    [
      [0, 0.7, 0, 1],
      [0.85, 0.35, 0.15, 0.65],
      [-0.85, 0.4, 0.15, 0.68],
      [0.1, 1.45, 0, 0.7],
    ],
    0x239339,
    0x84db45,
  );
  for (const at of [
    [-0.95, 0.35, 0.82],
    [-0.3, 0.85, 1],
    [0.42, 0.35, 0.98],
    [1.05, 0.55, 0.75],
    [0.55, 1.3, 0.68],
    [-0.45, 1.55, 0.6],
    [-1.15, 0.85, 0.5],
  ] as V3[])
    apple(crown, at, 0.18);
  const top = k.part(crown, [0, 1.3, 0]);
  // A full basket.
  k.still
    .spin(
      [0.85, 0, 0.75],
      [
        [0.01, 0],
        [0.24, 0],
        [0.34, 0.3],
        [0.31, 0.32],
        [0.24, 0.2],
      ],
      0xb0743e,
      0xf0c080,
    )
    .ring([0.85, 0.31, 0.75], 0.33, 0.04, 0xe0a566, [Math.PI / 2, 0, 0]);
  for (const [x, z] of [
    [0.72, 0.85],
    [0.98, 0.82],
    [0.85, 0.62],
  ] as const)
    apple(k.still, [x, 0.34, z], 0.15);
  // One loose apple drops now and then, bounces and rolls off.
  const drop = k.part(apple(new Clay(), [0, 0, 0], 0.16), [0, 0, 0], {
    shadow: false,
  });
  return (t) => {
    top.rotation.z = 0.02 * Math.sin(t * 1.1);
    top.rotation.x = 0.015 * Math.sin(t * 0.8);
    const s = (t % 7) - 1;
    const fallen = Math.min(1, Math.max(0, s / 0.55));
    const after = Math.max(0, s - 0.55);
    const hop = 0.5 * Math.exp(-after * 2.4) * Math.abs(Math.sin(after * 6));
    drop.position.set(
      -0.55 - Math.min(0.55, after * 0.32),
      after > 0 ? 0.15 + hop : 1.6 - 1.45 * fallen * fallen,
      0.95,
    );
    drop.rotation.z = Math.min(1.7, after) * 2;
    drop.scale.setScalar(Math.min(1, Math.max(0.001, (5 - s) * 2, 0)));
    drop.visible = s < 5;
  };
}

export function blossomTree(k: Kit): Idle {
  const { still } = k;
  still
    .tube(
      [
        [0.15, -0.1, 0],
        [-0.12, 0.55, 0.05],
        [0.12, 1.1, 0],
        [-0.05, 1.8, 0],
      ],
      [0.3, 0.16],
      0x5e3a3a,
      0x9a6458,
    )
    .tube(
      [
        [0.08, 1, 0],
        [0.5, 1.35, 0.1],
        [0.85, 1.85, 0.1],
      ],
      [0.13, 0.08],
      0x7a4a45,
      0x9a6458,
      6,
    )
    .tube(
      [
        [-0.05, 0.75, 0],
        [-0.5, 1.15, 0.1],
        [-0.8, 1.6, 0.1],
      ],
      [0.12, 0.07],
      0x7a4a45,
      0x9a6458,
      6,
    );
  const crown = new Clay()
    .lump(
      [0, 0.55, 0],
      [
        [0, 0.2, -0.1, 0.92],
        [0.15, 0.85, -0.1, 0.62],
      ],
      0xff69ab,
      0xffd3e6,
    )
    .lump(
      [0.95, 0.2, 0.1],
      [
        [0, 0.1, 0, 0.58],
        [0.3, -0.1, 0.05, 0.38],
      ],
      0xff69ab,
      0xffc4dd,
    )
    .lump(
      [-0.95, 0.05, 0.15],
      [
        [0, 0.1, 0, 0.6],
        [-0.3, -0.05, 0, 0.4],
      ],
      0xff69ab,
      0xffc4dd,
    );
  for (const at of [
    [-0.3, 0.75, 0.78],
    [0.4, 1.25, 0.55],
    [0.95, 0.4, 0.68],
    [-1.05, 0.25, 0.74],
    [0.15, 0.3, 0.68],
    [-0.35, 1.55, 0.35],
  ] as V3[]) {
    // Blossoms turned to the viewer.
    const c = new Clay();
    flower(c, [0, 0, 0], 0.09, 0xffffff);
    crown.add(c, at, 1, [1.25, 0, 0]);
    c.drop();
  }
  const top = k.part(crown, [0, 1.45, 0]);
  for (const [x, z] of [
    [-0.7, 0.7],
    [0.5, 0.85],
    [0.9, 0.3],
    [-0.2, 1],
    [-1, 0.15],
  ] as const)
    still.ball([x, 0.02, z], [0.11, 0.02, 0.07], 0xffb3d3, 0xffd3e6, [0, x, 0]);
  let wait = 0;
  return (t, dt, puff) => {
    top.rotation.z = 0.025 * Math.sin(t * 0.9);
    top.rotation.x = 0.015 * Math.sin(t * 0.7);
    wait -= dt;
    if (wait > 0) return;
    wait = 0.4;
    const x = Math.sin(t * 7.3) * 1.1;
    puff("leaves", { x, y: 1.6, z: 0.6 }, 1, 0xffa9cd);
  };
}

export function sunflower(k: Kit): Idle {
  const bend: V3[] = [
    [0, 0, 0],
    [-0.12, 0.8, 0],
    [0.06, 1.6, 0],
    [0, 2.3, 0.05],
  ];
  // Grows from the ground up, so the whole flower sways about its foot.
  const c = new Clay().tube(bend, [0.13, 0.09], 0x2f8f35, 0x74cf45);
  for (const [y, s, turn] of [
    [0.55, 1, 0.3],
    [0.95, -1, -0.3],
    [1.45, 1, 0.1],
  ] as const) {
    const leaf = new Clay().ball(
      [0.48, 0.12, 0],
      [0.5, 0.07, 0.24],
      0x3aa23c,
      0x9be24e,
      [0, 0, 0.35],
    );
    c.add(leaf, [0, y, 0], 1, turn + (s < 0 ? Math.PI : 0));
    leaf.drop();
  }
  const stalk = k.part(c, [0, 0, 0]);
  const face = new Clay();
  for (const [n, r, z, low, high] of [
    [14, 0.66, -0.04, 0xffa41c, 0xffc21c],
    [14, 0.58, 0.04, 0xffc21c, 0xffe24a],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = ((i + (z > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
      face.ball(
        [Math.cos(a) * r, Math.sin(a) * r, z],
        [0.32, 0.125, 0.05],
        low,
        high,
        [0, 0, a],
      );
    }
  face
    .ball([0, 0, 0.04], [0.52, 0.52, 0.17], 0x8a5128, 0xb9743a)
    .ring([0, 0, 0.1], 0.46, 0.05, 0x6d3f20)
    .ball([-0.27, -0.09, 0.19], [0.085, 0.055, 0.02], 0xff8a6a)
    .ball([0.27, -0.09, 0.19], [0.085, 0.055, 0.02], 0xff8a6a);
  for (const s of [-1, 1])
    face
      .ball([s * 0.17, 0.09, 0.19], [0.06, 0.085, 0.03], 0x2c1a14)
      .ball([s * 0.17 + 0.02, 0.125, 0.215], 0.024, 0xffffff);
  face.tube(
    [
      [-0.12, -0.08, 0.205],
      [0, -0.16, 0.21],
      [0.12, -0.08, 0.205],
    ],
    0.024,
    0x2c1a14,
    0x2c1a14,
    8,
  );
  const head = k.part(face, [0, 2.45, 0.16], { parent: stalk });
  k.still
    .lump(
      [0, -0.05, 0],
      [
        [0, 0, 0, 0.34],
        [0.25, -0.05, 0.1, 0.25],
        [-0.25, -0.05, 0.08, 0.25],
      ],
      0x8a5a34,
      0xb57e4c,
    )
    .ball([0.62, 0.12, 0.45], [0.16, 0.13, 0.2], 0xd8302c, 0xff5a48)
    .ball([0.62, 0.12, 0.62], 0.08, 0x2c1a14);
  for (const [x, z] of [
    [0.55, 0.4],
    [0.7, 0.45],
    [0.62, 0.32],
  ] as const)
    k.still.ball([x, 0.215, z], [0.035, 0.02, 0.035], 0x2c1a14);
  return (t) => {
    stalk.rotation.z = 0.045 * Math.sin(t * 1.1);
    head.rotation.z = 0.12 * Math.sin(t * 1.1 - 0.6);
    head.rotation.x = -0.05 + 0.05 * Math.sin(t * 0.7);
  };
}
