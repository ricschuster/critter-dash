/** Run: a sunny woodland trail on a long floating island. */
import type { Paint as PaintType } from "../paint";
import { mix, noise2, Paint, SHAPES, sceneryRandom } from "../paint";
import { createProp, type PropKind } from "../props";
import { THEMES } from "../themes";
import { type Edge, paintArch, paintLog, type Spot, Workshop } from "./kit";
import { createPath } from "./path";
import type { Setting } from "./setting";

/** Half the trail, and of the whole island. */
const TRAIL = 4.2;
const LAND = 17;
const FROM = -34;
/** Length of one light or dark band of the trail. */
const BAND = 2.5;

const theme = THEMES.meadow;
const G = theme.ground;

/** The meadow rises gently away from the trail. */
export function bankHeight(x: number, d: number, from: number): number {
  const t = Math.min(1, Math.max(0, (Math.abs(x) - from) / 7));
  return t * t * (3 - 2 * t) * (0.9 + noise2(d * 0.07, x > 0 ? 3 : 8) * 1.3);
}

/** Outer edge of the island: wavy, with bright turf over layered earth. */
export function islandEdge(d: number, side: number, half: number): number {
  return half + noise2(d * 0.12, side * 5) * 2.4 - 1.2;
}

export function skirt(x: number, h: number): Edge[] {
  const s = Math.sign(x);
  const [L0, L1, L2] = G.layers;
  return [
    [x, h, G.rim],
    [x + s * 0.12, h - 0.5, mix(G.rim, G.a, 0.6)],
    [x, h - 0.55, L1],
    [x - s * 0.3, h - 2.2, L0],
    [x - s * 1.6, h - 5, L2],
    [x - s * 5, h - 9, L0],
  ];
}

export const grass = (x: number, d: number) =>
  mix(
    G.a,
    G.b,
    Math.min(1, Math.max(0, noise2(x * 0.4 + 9, d * 0.4) * 1.7 - 0.35)),
  );

interface Planting {
  kinds: readonly PropKind[];
  /** Metres between two of them on one side, on average. */
  every: number;
  near: number;
  far: number;
  size: number;
  shadow: boolean;
}

/** Plants both sides of a course, never nearer to it than `near`. */
export function plant(
  work: Workshop,
  rnd: () => number,
  from: number,
  to: number,
  height: (x: number, d: number) => number,
  list: readonly Planting[],
): void {
  const spots = new Map<PropKind, { list: Spot[]; shadow: boolean }>();
  for (const p of list)
    for (const s of [-1, 1])
      for (
        let d = from + rnd() * p.every;
        d < to;
        d += p.every * (0.6 + rnd() * 0.8)
      ) {
        const kind = p.kinds[Math.floor(rnd() * p.kinds.length)] as PropKind;
        const x = s * (p.near + (p.far - p.near) * rnd());
        const set = spots.get(kind) ?? { list: [], shadow: p.shadow };
        set.list.push({
          x,
          d,
          h: height(x, d) - 0.05,
          size: p.size * (0.8 + rnd() * 0.45),
          turn: 0.5 + (rnd() - 0.5) * 2,
        });
        spots.set(kind, set);
      }
  for (const [kind, { list: l, shadow }] of spots)
    work.scatter(createProp(kind, theme).lit, l, shadow);
}

/** Packed earth in soft wavy bands, so speed shows. */
function paintTrail(p: PaintType, from: number, to: number): void {
  const cols = 12;
  const wave = (x: number, b: number) =>
    b * BAND + 0.42 * Math.sin(x * 1.25 + b * 1.9);
  p.level = true;
  for (let b = Math.floor(from / BAND); b * BAND < to; b++) {
    const c = b % 2 ? theme.track.a : theme.track.b;
    for (let i = 0; i < cols; i++) {
      const x0 = -TRAIL + (i * 2 * TRAIL) / cols;
      const x1 = x0 + (2 * TRAIL) / cols;
      // Darker, trodden-in borders.
      const side = i === 0 || i === cols - 1;
      const k = side ? mix(c, theme.shore.wet, 0.55) : mix(c, 0xffffff, 0.05);
      p.quad(
        [x0, 0.03, -wave(x0, b)],
        [x1, 0.03, -wave(x1, b)],
        [x1, 0.03, -wave(x1, b + 1)],
        [x0, 0.03, -wave(x0, b + 1)],
        k,
      );
    }
  }
  p.level = false;
}

/** The round bush in the way: darker than any scenery, with big pink blooms. */
function paintBush(): PaintType {
  const p = new Paint();
  const lo = 0x1c7a4e;
  const hi = 0x3fb257;
  p.add(SHAPES.ball, [0, 0.55, 0], [0.76, 0.72, 0.72], lo, hi);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    p.add(
      SHAPES.ball,
      [Math.cos(a) * 0.45, 0.35, Math.sin(a) * 0.42],
      [0.4, 0.42, 0.4],
      lo,
      hi,
    );
  }
  for (const [x, y, z] of [
    [0, 1.26, 0.1],
    [0.45, 0.95, 0.42],
    [-0.42, 1, 0.4],
    [0.05, 0.75, 0.72],
    [-0.66, 0.6, 0.35],
    [0.7, 0.6, 0.2],
    [0.3, 1.05, -0.4],
  ] as const) {
    p.add(SHAPES.bead, [x, y, z], [0.19, 0.15, 0.19], 0xff4f8b, 0xff9cc0);
    p.add(SHAPES.dot, [x, y + 0.12, z + 0.06], 0.08, 0xffe45c);
  }
  return p;
}

export function createTrail(length: number): Setting {
  const path = createPath(length, () => ({ yaw: 0, pitch: 0 }));
  const work = new Workshop(path);
  const to = length + 60;
  const rnd = sceneryRandom(2212);
  const height = (x: number, d: number) => bankHeight(x, d, 5);

  const across = [16, 13, 10.5, 8.2, 6.4, 5, 4.05];
  const sides = (s: number) =>
    work.ground(
      FROM,
      to,
      2.2,
      () => new Paint(),
      (d) => {
        const end = islandEdge(d, s, LAND);
        const row: Edge[] = [
          ...skirt(s * end, height(end, d)).reverse(),
          ...across.map((x): Edge => {
            const at = s * Math.min(x, end - 0.2);
            // A bright lip of turf along the trail.
            const c = x < 5 ? mix(grass(at, d), G.rim, 0.55) : grass(at, d);
            return [at, height(at, d) + (x < 5 ? 0.09 : 0), c];
          }),
          [s * 4, 0, mix(G.a, 0x000000, 0.25)],
        ];
        return s < 0 ? row : row.reverse();
      },
    );
  sides(-1);
  sides(1);
  for (let d = FROM; d < to; d += 45) {
    const p = new Paint();
    paintTrail(p, d, Math.min(to, d + 45) - 0.01);
    work.mesh(p);
  }
  // Pale stones along the edge: steady marks that show the speed.
  const stone = new Paint().add(
    SHAPES.bead,
    [0, 0.06, 0],
    [0.3, 0.2, 0.24],
    0xcfc3ae,
    0xfffaf0,
  );
  const stones: Spot[] = [];
  for (let d = FROM; d < to; d += 1.5)
    for (const s of [-1, 1])
      stones.push({
        x: s * (4.32 + rnd() * 0.12),
        d: d + rnd() * 0.5,
        h: 0,
        size: 0.75 + rnd() * 0.55,
        turn: rnd() * 3,
      });
  work.scatter(stone, stones, false);

  plant(work, rnd, FROM + 2, to - 4, height, [
    {
      kinds: ["tree", "birch", "tree"],
      every: 4.6,
      near: 7.2,
      far: 9.4,
      size: 1.12,
      shadow: true,
    },
    {
      kinds: ["birch", "tree"],
      every: 4.2,
      near: 11,
      far: 15,
      size: 1.4,
      shadow: true,
    },
    {
      kinds: ["bush", "rock", "mushroom"],
      every: 7,
      near: 6.6,
      far: 9,
      size: 0.8,
      shadow: false,
    },
    {
      kinds: ["flowers", "tuft", "flowers"],
      every: 1.7,
      near: 5,
      far: 7.6,
      size: 1,
      shadow: false,
    },
  ]);

  const arch = new Paint();
  paintArch(arch, {
    half: 5,
    post: 0x8a5230,
    postLight: 0xc98a52,
    leafLow: 0x2f9a3a,
    leafHigh: 0x9ae650,
    foot: 0,
  });
  work.stand(arch, length);

  const log = new Paint();
  paintLog(log, 0x7a3f22, 0xa9623a, 0xffdca0);
  for (const [x, c] of [
    [-0.5, 0xff4b3e],
    [0.75, 0xff4b3e],
  ] as const) {
    log.add(SHAPES.post, [x, 0.74, 0.05], [0.1, 0.28, 0.1], 0xfff3dc);
    log.add(SHAPES.ball, [x, 1.06, 0.05], [0.27, 0.19, 0.27], 0xc42b22, c);
    for (const [dx, dz] of [
      [0.1, 0.12],
      [-0.12, 0.06],
      [0, -0.12],
    ] as const)
      log.add(SHAPES.dot, [x + dx, 1.22, 0.05 + dz], 0.055, 0xffffff);
  }

  return {
    path,
    theme,
    work,
    environment: { floorY: -16, cloudY: -7, zRange: [30, -length - 60] },
    obstacles: {
      log: { shape: log, h: 0, bob: 0, puff: { kind: "dust" } },
      bush: {
        shape: paintBush(),
        h: 0,
        bob: 0,
        puff: { kind: "leaves", colour: 0x5cc552 },
      },
    },
    pickup: { h: 0.72, bob: 0.07 },
    cameraHeight: 1,
    phase: () => "run",
    trail: (fx, at, dt) => fx.trail("dust", at, dt * 1.6),
    update() {},
  };
}
