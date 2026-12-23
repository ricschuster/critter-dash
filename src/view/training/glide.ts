/** Fly: from a treetop, gliding down over the woods to a clearing. */
import {
  BufferGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import type { Obstacle } from "../../core/training";
import type { CloudSpot } from "../environment";
import { mix, noise2, Paint, SHAPES, sceneryRandom, type V3 } from "../paint";
import { createProp } from "../props";
import { paintArch, type Spot, Workshop } from "./kit";
import { createPath, type TrainingPath } from "./path";
import type { Setting } from "./setting";
import type { WorldLook } from "./worlds";

const SLOPE = 0.12;
/** The glide levels out over this stretch, relative to the finish. */
const FLARE_FROM = -16;
const LANDING = 3;
const LANE = 4;
/** Where the forest opens into the meadow, before the finish. */
const CLEARING = 78;

/** A see-through ribbon of moving air, so the lane shows without a floor. */
function airRibbon(path: TrainingPath, to: number): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const v = new Vector3();
  const xs = [-LANE - 0.25, -LANE + 0.35, -1.6, 1.6, LANE - 0.35, LANE + 0.25];
  const glow = [0.5, 0.17, 0.1, 0.1, 0.17, 0.5];
  const step = 3;
  for (let d = 2, b = 0; d < to; d += step, b++) {
    const end = Math.min(to, d + step);
    // Fades out toward the ground.
    const fade = (k: number) => Math.min(1, Math.max(0, (to - k) / 24));
    const dim = b % 2 ? 0.55 : 1;
    for (let i = 1; i < xs.length; i++)
      for (const [k, at] of [
        [i - 1, d],
        [i, d],
        [i, end],
        [i - 1, d],
        [i, end],
        [i - 1, end],
      ] as const) {
        path.place(v, xs[k] ?? 0, at, -0.25);
        pos.push(v.x, v.y, v.z);
        col.push(1, 1, 1, (glow[k] ?? 0) * dim * fade(at));
      }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 4));
  return g;
}

export function createGlide(
  length: number,
  obstacles: readonly Obstacle[],
  look: WorldLook,
): Setting {
  const { theme } = look;
  const flare = length + FLARE_FROM;
  const landing = length + LANDING;
  const path = createPath(length, (d) => ({
    yaw: 0,
    pitch:
      d < 0
        ? 0
        : -SLOPE *
          (1 - Math.min(1, Math.max(0, (d - flare) / (landing - flare)))),
  }));
  const work = new Workshop(path);
  const rnd = sceneryRandom(3307);
  const v = new Vector3();
  const landY = path.place(new Vector3(), 0, landing, 0).y - 0.02;
  /** Height of the lane above the land. */
  const above = (d: number) => path.place(v, 0, d, 0).y - landY;
  /** 0 in the forest, 1 in the meadow; it opens in the middle first. */
  const open = (x: number, d: number) => {
    const t = (d - (length - CLEARING) - Math.abs(x) * 0.9) / 16;
    return Math.min(1, Math.max(0, t));
  };

  // The land: dark under the trees, bright meadow at the end.
  const W = 78;
  const from = -60;
  const to = length + 80;
  for (let a = from; a < to; a += 70) {
    const p = new Paint();
    p.level = true;
    const cell = 5.2;
    const b = Math.min(to, a + 70);
    const nd = Math.ceil((b - a) / cell);
    const nx = Math.ceil((W * 2) / cell);
    const at = (i: number, j: number): { v: V3; c: ReturnType<typeof mix> } => {
      const x = -W + (i * 2 * W) / nx;
      const d = a + ((b - a) * j) / nd;
      const n = noise2(x * 0.09, d * 0.09);
      const hill = Math.max(0, Math.abs(x) - 24) * 0.12 * n;
      const wood = mix(...look.floor, n);
      const field = mix(
        theme.ground.a,
        theme.ground.b,
        noise2(x * 0.3, d * 0.3),
      );
      return { v: [x, landY + hill, -d], c: mix(wood, field, open(x, d)) };
    };
    for (let j = 0; j < nd; j++)
      for (let i = 0; i < nx; i++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const [k0, k1, k2, k3] = q;
        if (k0 && k1 && k2 && k3)
          p.quad(k0.v, k1.v, k2.v, k3.v, k0.c, k1.c, k2.c, k3.c);
      }
    // Earth sides down to the sea.
    p.level = false;
    for (const s of [-1, 1]) {
      const e0 = at(s < 0 ? 0 : nx, 0).v;
      const e1 = at(s < 0 ? 0 : nx, nd).v;
      p.quad(
        e0,
        e1,
        [e1[0], landY - 9, e1[2]],
        [e0[0], landY - 9, e0[2]],
        theme.ground.layers[0],
        theme.ground.layers[0],
        theme.ground.layers[2],
        theme.ground.layers[2],
      );
    }
    work.mesh(p);
  }

  // The forest: simple crowns seen from above, three kinds.
  const [dark1, light1, pine1] = look.canopy;
  const round = new Paint();
  round.add(SHAPES.bead, [0, 3.2, 0], [2.3, 2.1, 2.3], ...dark1);
  round.add(SHAPES.bead, [1.1, 2.4, 0.8], [1.4, 1.3, 1.4], ...dark1);
  const light = new Paint();
  light.add(SHAPES.bead, [0, 3, 0], [2, 2.4, 2], ...light1);
  light.add(SHAPES.bead, [-1, 2.2, 0.7], [1.3, 1.2, 1.3], ...light1);
  const pine = new Paint();
  pine.add(SHAPES.cone, [0, 0.8, 0], [2, 3.4, 2], ...pine1);
  pine.add(SHAPES.cone, [0, 2.8, 0], [1.5, 3, 1.5], ...pine1);
  const woods: [Paint, Spot[]][] = [
    [round, []],
    [light, []],
    [pine, []],
  ];
  const stand = (x: number, d: number, size: number) => {
    const list = woods[Math.min(2, Math.floor(rnd() * 3.2))]?.[1];
    list?.push({
      x,
      d,
      h: landY - path.place(v, 0, d, 0).y,
      size,
      turn: rnd() * 6,
    });
  };
  for (let d = from + 4; d < to - 6; d += 5)
    for (let x = -62; x <= 62; x += 5.4) {
      const px = x + (rnd() - 0.5) * 3.6;
      const pd = d + (rnd() - 0.5) * 3.6;
      const size = 0.95 + rnd() * 0.6;
      if (open(px, pd) > 0.15 || rnd() < 0.08) continue;
      // Never as high as the lane, unless it is an obstacle.
      if (Math.abs(px) < 14 && above(pd) < 5.6 * size + 7) continue;
      stand(px, pd, size);
    }
  for (const [shape, spots] of woods) work.scatter(shape, spots, false);

  // The meadow at the end.
  const field = (d: number) => landY - path.place(v, 0, d, 0).y;
  const decor = (
    kind: Parameters<typeof createProp>[0],
    n: number,
    near: number,
    size: number,
    shadow: boolean,
  ) => {
    const spots: Spot[] = [];
    for (let i = 0; i < n; i++) {
      const d = length - 46 + rnd() * 84;
      const x = (i % 2 ? 1 : -1) * (near + rnd() * 13);
      spots.push({
        x,
        d,
        h: field(d),
        size: size * (0.8 + rnd() * 0.5),
        turn: rnd(),
      });
    }
    const { lit, glow } = createProp(kind, theme);
    work.scatter(lit, spots, shadow);
    work.scatter(glow, spots, false, work.shine);
  };
  decor(look.small[0] ?? "flowers", 110, 0.4, 1.3, false);
  decor(look.small[1] ?? "tuft", 70, 0.6, 1.2, false);
  decor(look.mid[0] ?? "bush", 18, 7.5, 1, true);
  decor(look.trees[0] ?? "tree", 26, 10, 1.3, true);

  const arch = new Paint();
  paintArch(arch, {
    half: 5,
    look,
    foot: landY - path.place(v, 0, length, 0).y - 0.1,
  });
  work.stand(arch, length);

  // The treetop it leaps from: a leafy crown with a springy branch.
  const perch = new Paint();
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const r = 1 + Math.sqrt(i) * 1.15;
    const b = 2.1 + rnd() * 0.8;
    perch.add(
      SHAPES.ball,
      [Math.cos(a) * r, -2.3 - rnd() * 0.5 - r * 0.12, 5 + Math.sin(a) * r],
      [b, b * 0.8, b],
      ...look.leaf,
    );
  }
  perch.add(
    SHAPES.post,
    [0, -0.42, 6],
    [0.5, 7.6, 0.5],
    look.bark[1],
    look.bark[2],
    [-Math.PI / 2, 0, 0],
  );
  work.stand(perch, 0);

  // Soft streaks of wind along both edges of the lane.
  const air = work.own(
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: 2,
      fog: false,
    }),
  );
  const ribbon = work.mesh(airRibbon(path, length - 2), false, air);
  ribbon.receiveShadow = false;
  const streakPaint = work.own(
    new MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      side: 2,
    }),
  );
  const STREAKS = 44;
  const SPACING = 5;
  const streaks = work.own(
    new InstancedMesh(
      work.own(new PlaneGeometry(0.13, 2.4).rotateX(-Math.PI / 2)),
      streakPaint,
      STREAKS,
    ),
  );
  streaks.frustumCulled = false;
  work.group.add(streaks);

  // Treetops in the way stand on long trunks.
  const post = new Paint().add(
    SHAPES.post,
    [0, 0, 0],
    [0.62, 1, 0.62],
    0x4f3324,
    0x8a5a3a,
  );
  const tall = obstacles.filter((o) => o.kind === "bush");
  const posts = work.own(
    new InstancedMesh(
      work.own(post.build()),
      work.lit,
      Math.max(1, tall.length),
    ),
  );
  posts.count = tall.length;
  posts.frustumCulled = false;
  const m = new Matrix4();
  tall.forEach((o, i) => {
    const y = path.place(v, o.x, o.distance, 0).y;
    m.makeScale(1, y - landY, 1).setPosition(o.x, landY, -o.distance);
    posts.setMatrixAt(i, m);
  });
  work.group.add(posts);

  const dark = new Paint();
  for (const [x, y, z, a, b, c] of [
    [0, 0.8, 0, 0.75, 0.52, 0.5],
    [-0.75, 0.72, 0.05, 0.5, 0.38, 0.42],
    [0.78, 0.7, 0, 0.48, 0.36, 0.4],
    [0.35, 0.95, -0.15, 0.45, 0.38, 0.38],
    [-0.35, 0.95, -0.1, 0.42, 0.34, 0.36],
  ] as const)
    dark.add(SHAPES.ball, [x, y, z], [a, b, c], ...look.storm);
  const face = theme.id === "night" ? 0x3f3c6e : 0xffffff;
  // A sleepy, grumpy little face, turned to the camera.
  for (const s of [-1, 1])
    dark.add(SHAPES.bead, [s * 0.26, 1, 0.45], [0.08, 0.11, 0.06], face);
  const crown = new Paint();
  for (const [x, y, z, r] of [
    [0, 0.9, 0, 0.72],
    [0.38, 0.45, 0.25, 0.48],
    [-0.38, 0.45, 0.2, 0.48],
    [0, 0.4, -0.35, 0.48],
    [0.05, 1.45, 0, 0.42],
  ] as const)
    crown.add(SHAPES.ball, [x, y, z], [r, r * 0.92, r], ...look.tower);
  // Wider tiers below the lane, so it reads as the top of a tall tree.
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    const y = -0.7 - (i % 3) * 1.1;
    const r = 0.45 + (i % 3) * 0.42;
    const b = 0.85 + (i % 3) * 0.12;
    crown.add(
      SHAPES.bead,
      [Math.cos(a) * r, y, Math.sin(a) * r],
      [b, b * 0.8, b],
      mix(look.tower[0], 0x000000, 0.2),
      mix(...look.tower, 0.75),
    );
  }

  const clouds: CloudSpot[] = [];
  for (let d = 0; d < length - 30; d += 7 + rnd() * 6) {
    const s = rnd() < 0.5 ? -1 : 1;
    clouds.push({
      x: s * (13 + rnd() * 24),
      y: path.place(v, 0, d, 0).y - 5 + rnd() * 9,
      z: -d,
      size: 1.8 + rnd() * 2.4,
    });
  }

  const q = new Quaternion();
  const one = new Vector3(1, 1, 1);
  return {
    path,
    theme,
    work,
    environment: {
      floorY: landY - 8,
      cloudY: landY - 6,
      zRange: [30, -length - 60],
      clouds,
    },
    obstacles: {
      log: {
        shape: dark,
        h: 0,
        bob: 0.06,
        puff: { kind: "dust", colour: mix(...look.storm, 0.8).getHex() },
      },
      bush: {
        shape: crown,
        h: 0,
        bob: 0,
        puff: { kind: "leaves" },
      },
    },
    pickup: { h: 0.95, bob: 0.1 },
    cameraHeight: 1,
    phase: (d, waiting) => (waiting || d > landing + 1 ? "run" : "glide"),
    // The streaks show the wind; puffs would hide the lane.
    trail() {},
    update(_dt, { d, time }) {
      // The streaks drift back a little as the lane rushes by.
      const first = Math.floor((d - 8) / SPACING);
      const drift = (time * 5) % SPACING;
      for (let i = 0; i < STREAKS; i++) {
        const s = i % 2 ? 1 : -1;
        const row = first + Math.floor(i / 2);
        const at = row * SPACING + SPACING - drift + (s > 0 ? 2.2 : 0);
        path.place(v, s * (LANE + 0.35), at, 0.3 + 0.25 * Math.sin(row * 2.1));
        path.turn(q, at);
        m.compose(v, q, one);
        if (at > length - 6 || at < 1) m.makeScale(0, 0, 0);
        streaks.setMatrixAt(i, m);
      }
      streaks.instanceMatrix.needsUpdate = true;
    },
  };
}
