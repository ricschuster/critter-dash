/** Climb: a giant trunk going straight up to the treetop. */
import { DirectionalLight } from "three";
import type { CloudSpot } from "../environment";
import { mix, noise2, Paint, SHAPES, sceneryRandom, type V3 } from "../paint";
import { createProp } from "../props";
import { type Edge, paintArch, paintLog, type Spot, Workshop } from "./kit";
import { createPath } from "./path";
import type { Setting } from "./setting";
import type { WorldLook } from "./worlds";

const FROM = -34;
/** The bark is flat to here, then rounds away. */
const FACE = 4.4;
const COLUMNS = 10;
/** Metres past the line where the trunk's top starts, and its curve. */
const LIP = 1.5;
const CURVE = 3.6;
/**
 * Metres before the line where the last bark scale ends and leaves begin: the
 * camera comes down here after the finish, and a scale would fill the picture.
 */
const BARE = 5;

export function createTrunk(length: number, look: WorldLook): Setting {
  const { theme } = look;
  const [dark, low, high] = look.bark;
  const BARK = { dark, low, high };
  const top = length + LIP;
  const path = createPath(length, (d) => ({
    yaw: 0,
    pitch: (Math.PI / 2) * (1 - Math.min(1, Math.max(0, (d - top) / CURVE))),
  }));
  const work = new Workshop(path);
  const rnd = sceneryRandom(5150);
  /** 0 at the foot, 1 at the treetop. */
  const rise = (d: number) => Math.min(1, Math.max(0, d / length));
  const bark = (d: number, k: number) =>
    mix(mix(BARK.dark, BARK.low, k), mix(BARK.low, BARK.high, k), rise(d));

  // The round trunk behind the bark plates, then a leafy deck on top.
  const deck = (d: number) =>
    Math.min(1, Math.max(0, (d - length + BARE) / BARE));
  const leaf = (x: number, d: number) =>
    mix(
      mix(...look.leaf, 0.2),
      mix(...look.leaf, 0.8),
      noise2(x * 0.7, d * 0.7),
    );
  work.ground(
    FROM,
    length + 24,
    1.5,
    () => new Paint(),
    (d) => {
      const t = deck(d);
      const c = (k: number, x: number) => mix(bark(d, k), leaf(x, d), t);
      const half: Edge[] = [
        [6.2 + t * 2, -5, c(0, 9)],
        [6.1 + t * 2, -3, c(0.1, 8)],
        [5.7 + t * 1.5, -1.9, c(0.3, 7)],
        [5.1 + t, -0.95 * (1 - t), c(0.35, 5)],
        [FACE, -0.42 * (1 - t), c(0.05, 4)],
        [2.9, 0, c(0.05, 3)],
      ];
      return [
        ...half.map(([x, h, k]): Edge => [-x, h, k]),
        [0, 0, c(0.05, 0)],
        ...half.reverse(),
      ];
    },
  );

  // Bark in long scales with pointed ends, set between each other like the
  // real thing, and following the round of the trunk at the sides.
  const w = (FACE * 2) / COLUMNS;
  const round = (x: number) => -0.16 * Math.max(0, Math.abs(x) - 2.9) ** 2;
  const LONG = 3.4;
  for (let from = FROM; from < length; from += 45) {
    const p = new Paint();
    const to = Math.min(length + 1, from + 45);
    for (let c = 0; c <= COLUMNS; c++)
      for (let k = Math.ceil((from + 34) / LONG); k * LONG - 34 < to; k++) {
        const x = -FACE + c * w;
        const mid =
          k * LONG - 34 + (c % 2 ? LONG / 2 : 0) + (rnd() - 0.5) * 0.7;
        const half = LONG * (0.44 + rnd() * 0.05);
        const tint = rnd();
        if (mid + half > length - BARE) continue;
        // The face is straight, so plain axes will do: up is y, out is z.
        const v = (dx: number, dy: number, lift: number): V3 => {
          const px = Math.min(FACE, Math.max(-FACE, x + dx * w));
          return [px, mid + dy * half, round(px) + 0.03 + lift];
        };
        const tone = bark(mid, 0.5 + tint * 0.5);
        const lo = mix(tone, 0x000000, 0.16);
        const hi = mix(tone, 0xffe0a8, 0.16);
        const ends = [v(0, -1, 0), v(0, 1, 0)] as const;
        // Two sloping halves with a ridge down the middle catch the light.
        for (const s of [-1, 1]) {
          const a = v(s * 0.46, -0.5, 0);
          const b = v(s * 0.46, 0.5, 0);
          const r0 = v(0, -0.6, 0.13);
          const r1 = v(0, 0.6, 0.13);
          p.quad(r0, a, b, r1, lo, lo, hi, hi);
          p.tri(ends[0], a, r0, lo);
          p.tri(ends[1], r1, b, hi);
        }
      }
    // Moss creeping in from the edges.
    for (let i = 0; i < 9; i++) {
      const s = rnd() < 0.5 ? -1 : 1;
      p.add(
        SHAPES.ball,
        [s * (4.75 + rnd() * 0.5), from + rnd() * (to - from), -0.75],
        [0.5, 0.9 + rnd(), 0.35],
        ...look.cap,
      );
    }
    work.mesh(p);
  }

  // Leafy twigs at the edges, more and lighter toward the top.
  const twig = (low: number, high: number) => {
    const p = new Paint();
    p.add(SHAPES.post, [0, 0, 0], [0.12, 1.6, 0.12], BARK.low, BARK.high);
    for (const [x, y, z, r] of [
      [0, 1.7, 0, 0.62],
      [0.5, 1.25, 0.3, 0.42],
      [-0.48, 1.3, -0.2, 0.46],
      [0.1, 1.35, -0.5, 0.4],
    ] as const)
      p.add(SHAPES.bead, [x, y, z], [r, r * 0.72, r], low, high);
    return p;
  };
  const lowTwigs: Spot[] = [];
  const highTwigs: Spot[] = [];
  for (const s of [-1, 1])
    for (let d = FROM; d < length - 2; d += 4.6 - 2.4 * rise(d) + rnd() * 2)
      (rnd() < rise(d) ? highTwigs : lowTwigs).push({
        x: s * (5.5 + rnd() * 0.4),
        d,
        h: -0.9 - rnd() * 1.2,
        size: 0.95 + rnd() * 0.65,
        // Leaning out to the side, away from the bark face.
        lean: [(rnd() - 0.5) * 0.5, -s * (1.1 + rnd() * 0.3)],
        turn: 0,
      });
  work.scatter(twig(...look.leaf), lowTwigs, false);
  work.scatter(twig(...look.leafHigh), highTwigs, false);

  // Great boughs reach out behind, with crowns of their own.
  const bough = new Paint();
  bough.add(SHAPES.post, [0, 0, 0], [0.8, 9, 0.8], BARK.dark, BARK.low);
  for (const [x, y, z, r] of [
    [0, 9.4, 0, 2.6],
    [1.9, 7.8, 0.6, 1.8],
    [-1.9, 8.2, -0.4, 1.9],
    [0.4, 11, 0.4, 1.8],
  ] as const)
    bough.add(SHAPES.ball, [x, y, z], [r, r * 0.8, r], ...look.leaf);
  const boughs: Spot[] = [];
  for (let i = 0, d = 12; d < length - 14; i++, d += 15 + rnd() * 7) {
    const s = i % 2 ? 1 : -1;
    boughs.push({
      x: s * 4.6,
      d,
      h: -3.4,
      size: 0.75 + rnd() * 0.4,
      lean: [-0.35, -s * 1.25],
    });
  }
  work.scatter(bough, boughs, false);

  // The crown round the finish.
  const puff = new Paint().add(
    SHAPES.ball,
    [0, 0, 0],
    1,
    look.leaf[0],
    look.leafHigh[1],
  );
  const crown: Spot[] = [];
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : -1;
    const d = length - 10 + (i / 46) * 36;
    const size = 1.7 + rnd() * 1.6;
    crown.push({
      x: s * (6.1 + size * 0.75 + rnd() * 2.6),
      d,
      h: d > length ? -0.6 - rnd() : -1.5 - rnd() * 2.4,
      size,
    });
  }
  for (let i = 0; i < 9; i++)
    crown.push({
      x: (i - 4) * 2.4,
      d: length + 25 + rnd() * 2,
      h: -0.4,
      size: 2.2 + rnd(),
    });
  work.scatter(puff, crown, false);

  const blooms: Spot[] = [];
  for (let i = 0; i < 46; i++)
    blooms.push({
      x: (rnd() - 0.5) * 12,
      d: length + 11 + rnd() * 12,
      h: 0,
      size: 1 + rnd() * 0.5,
      turn: rnd() * 6,
    });
  const bloomKind = look.small[0] ?? "flowers";
  const bloom = createProp(bloomKind, theme);
  work.scatter(bloom.lit, blooms, false);
  work.scatter(bloom.glow, blooms, false, work.shine);

  const arch = new Paint();
  paintArch(arch, {
    half: 5,
    look,
    foot: -0.4,
  });
  work.stand(arch, length);

  // A thick stub lying across, pale and cool so it stands off the bark.
  const stub = new Paint();
  paintLog(stub, 0xaaa0cc, 0xeae6ff, 0xbfa8b8, 0.46);
  for (const [x, z, a] of [
    [0.7, -0.3, 0.5],
    [-0.75, -0.25, -0.5],
  ] as const) {
    stub.add(SHAPES.ball, [x, 1.02, z], [0.36, 0.1, 0.2], ...look.cap, [
      0.4,
      a,
      0.2,
    ]);
    stub.add(
      SHAPES.ball,
      [x * 0.62, 1.08, z + 0.26],
      [0.3, 0.09, 0.17],
      ...look.cap,
      [0.4, -a, 0],
    );
  }
  // A shelf mushroom: half a cap growing out of the bark.
  const shelf = new Paint();
  shelf.add(SHAPES.ball, [0, 0.3, -0.14], [0.9, 0.5, 0.42], 0xfff0f8, 0xf0e0f0);
  shelf.add(SHAPES.ball, [0, 0.45, 0.12], [0.84, 0.68, 0.42], ...look.tower);
  for (const [x, y, r] of [
    [0, 1.02, 0.15],
    [0.42, 0.86, 0.11],
    [-0.4, 0.9, 0.12],
    [0.16, 0.58, 0.12],
    [-0.5, 0.42, 0.1],
  ] as const)
    shelf.add(SHAPES.dot, [x, y, 0.5 - y * 0.32], [r, r, r], 0xffffff);

  // The camera looks up at the undersides, so light them as well as the face.
  const fill = new DirectionalLight(
    theme.sun.color,
    theme.sun.intensity * 0.74,
  );
  fill.position.set(-3, -7, 8);
  work.group.add(fill, fill.target);

  const clouds: CloudSpot[] = [];
  for (let d = 10; d < length + 40; d += 8 + rnd() * 6) {
    const s = rnd() < 0.5 ? -1 : 1;
    clouds.push({
      x: s * (15 + rnd() * 22),
      y: d,
      z: -8 - rnd() * 26,
      size: 2.4 + rnd() * 3,
    });
  }

  return {
    path,
    theme,
    work,
    environment: { floorY: -30, zRange: [30, -120], clouds },
    fog: theme.sky.mid,
    obstacles: {
      log: {
        shape: stub,
        h: 0,
        bob: 0,
        puff: { kind: "leaves", colour: look.leaf[1] },
      },
      bush: {
        shape: shelf,
        h: 0,
        bob: 0,
        puff: { kind: "leaves", colour: look.leaf[1] },
      },
    },
    pickup: { h: 0.8, bob: 0.05 },
    cameraHeight: 0.95,
    phase: (d) => (d > top + CURVE * 0.8 ? "run" : "climbUp"),
    trail(fx, at, dt) {
      // Now and then a bit of leaf comes loose.
      if (Math.random() < dt * 2.2) fx.burst("leaves", at, 1, look.leaf[1]);
    },
    update() {},
  };
}
