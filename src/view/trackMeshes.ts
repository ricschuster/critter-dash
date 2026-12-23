/**
 * The race course: a floating island in blocks, with tiled lanes, pools,
 * climb walls, runways, gates, props and spectators, in a theme's colours.
 * Ground shapes follow docs/design/04_race_slice.md, "Path shapes".
 */
import {
  Color,
  Euler,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three";
import type { FestivalId } from "../core/season";
import type { RuleId, Track } from "../core/types";
import type { CloudSpot } from "./environment";
import { FESTIVE } from "./festival/colours";
import { festiveShapes, festiveSign } from "./festival/track";
import { GATE } from "./finishSwing";
import {
  mix,
  noise2,
  Paint,
  SHAPES,
  sceneryRandom,
  type Tint,
  type V3,
} from "./paint";
import {
  bakeProps,
  createPropMaterial,
  type PropPlace,
  type ShapeCache,
} from "./propBake";
import { createBird, createProp, type PropKind, type PropShape } from "./props";
import type { Theme } from "./themes";
import {
  at,
  LANE_COUNT,
  LANE_WIDTH,
  laneX,
  type PathSection,
  type TrackPath,
} from "./trackPath";
import {
  createPoolMaterial,
  createRippleTexture,
  POOL_CORNER,
  type Pool,
  poolGeometry,
} from "./water";

/** Half width of the floating course: six lanes plus a prop margin each side. */
export const GROUND_HALF_WIDTH = 9.8;
const TRACK_HALF = (LANE_COUNT * LANE_WIDTH) / 2;
const KERB = 0.42;
/** Inner edge of the margins beside runs, and half width of a pool basin. */
const INNER = TRACK_HALF + KERB;
const POOL_HALF = 5.9;
/** Metres between the floats that part the lanes of a pool. */
const FLOATS_EVERY = 2;
/** Ground before the start line and after the finish. */
const APRON_START = 17;
const APRON_END = 30;
/** Metres of runway before a drop. */
const RUNWAY = 3.6;
/** Height of one earth layer. */
const LAYER = 1.15;
/** Depth of the rounded-off underside below the course bottom. */
const KEEL = 5;
/** Its width part way down and at the end, as shares of the top. */
const KEEL_MID = 0.86;
const KEEL_END = 0.45;

/** Props are drawn in stretches of track this long (metres). */
const STRETCH = 16;

/** Decor of a festival: metres from one to the next, and its half width. */
const DECOR_EVERY = 10;
const DECOR_REACH = 0.9;

const DARK = 0x2b2d42;
const WHITE = 0xffffff;
const MUD = 0x8a5a34;
const MUD_WET = 0x7a4f30;
const MUD_EDGE = 0x9a6a44;
const MUD_SHINE = 0xd9c3a8;

export interface TrackWorld {
  readonly group: Group;
  /** Lowest solid ground, before the underside tapers off. */
  readonly bottom: number;
  /** Cloud spots under the glide gaps, for the environment. */
  readonly gapClouds: readonly CloudSpot[];
  update(dt: number, excited?: number): void;
  dispose(): void;
}

/** A level stretch of ground, z0 the near end. */
interface Ground {
  z0: number;
  z1: number;
  y: number;
  /** Inner edge of the free margin for props. */
  inner: number;
}

export function createTrackMeshes(
  path: TrackPath,
  _track: Track,
  theme: Theme,
  rule?: RuleId,
  festival: FestivalId | null = null,
): TrackWorld {
  const group = new Group();
  const lit = new MeshLambertMaterial({ vertexColors: true, side: 2 });
  const shine = new MeshBasicMaterial({ vertexColors: true });
  const owned: { dispose(): void }[] = [lit, shine];

  const last = at(path.sections, path.sections.length - 1);
  const finalZ = last.zEnd;
  const finalY = path.baselineAt(finalZ - 1);
  const zMax = APRON_START;
  const zMin = finalZ - APRON_END;
  let bottom = 0;
  for (const p of path.points) bottom = Math.min(bottom, p.y);
  bottom -= 3;

  const G = theme.ground;
  const [L0, L1, L2] = G.layers;
  const layers = [L0, L1, L2, L1] as const;

  /** Outer edge of the island at z: gently wavy, rounded at both ends. */
  const edge = (side: number, z: number): number => {
    const wave = noise2(z * 0.16, side * 7) * 1.3 - 0.65;
    const d = Math.min(zMax - z, z - zMin, 6) / 6;
    const round = Math.sqrt(Math.max(0, 1 - (1 - d) ** 2));
    return side * (GROUND_HALF_WIDTH + wave) * (0.56 + 0.44 * round);
  };
  const grass = (x: number, z: number): Color =>
    mix(
      G.a,
      G.b,
      Math.min(1, Math.max(0, noise2(x * 0.45 + 9, z * 0.45) * 1.7 - 0.35)),
    );

  const flush = (p: Paint, shadow = false): Mesh => {
    const geo = p.build();
    const mesh = new Mesh(geo, lit);
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    owned.push(geo);
    group.add(mesh);
    return mesh;
  };

  /** Heights where the earth changes colour, between low and high. */
  const bands = (low: number, high: number): [number, number, number][] => {
    const out: [number, number, number][] = [];
    let k = Math.floor((low - bottom) / LAYER);
    for (let y = low; y < high - 1e-3; k++) {
      const top = Math.min(high, bottom + (k + 1) * LAYER);
      if (top - y > 1e-3) out.push([y, top, at(layers, ((k % 4) + 4) % 4)]);
      y = top;
    }
    return out;
  };

  /** Side walls and rim along both edges of a block. */
  const sides = (p: Paint, z0: number, z1: number, y: number) => {
    const n = Math.max(1, Math.ceil((z0 - z1) / 0.6));
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const za = z0 + ((z1 - z0) * i) / n;
        const zb = z0 + ((z1 - z0) * (i + 1)) / n;
        const xa = edge(s, za);
        const xb = edge(s, zb);
        const face = (
          ya: number,
          yb: number,
          insetA: number,
          insetB: number,
          c: Tint,
        ) => {
          const a: V3 = [xa * insetA, ya, za];
          const b: V3 = [xb * insetA, ya, zb];
          const cc: V3 = [xb * insetB, yb, zb];
          const d: V3 = [xa * insetB, yb, za];
          if (s > 0) p.quad(a, b, cc, d, c);
          else p.quad(b, a, d, cc, c);
        };
        for (const [lo, hi, c] of bands(bottom, y)) face(lo, hi, 1, 1, c);
        // Underside: narrows to an uneven keel, only seen from afar.
        face(bottom - KEEL * 0.4, bottom, KEEL_MID, 1, L1);
        face(bottom - KEEL, bottom - KEEL * 0.4, KEEL_END, KEEL_MID, L0);
        // Bright rim with a scalloped lower edge, just proud of the wall.
        const drip = (z: number) => 0.4 + 0.34 * Math.abs(Math.sin(z * 1.7));
        const o = 1.012;
        const a: V3 = [xa * o, y - drip(za), za];
        const b: V3 = [xb * o, y - drip(zb), zb];
        const c: V3 = [xb * o, y + 0.05, zb];
        const d: V3 = [xa * o, y + 0.05, za];
        const lowC = mix(G.rim, G.a, 0.6);
        if (s > 0) p.quad(a, b, c, d, lowC, lowC, G.rim, G.rim);
        else p.quad(b, a, d, c, lowC, lowC, G.rim, G.rim);
        const inA = xa - s * 0.3;
        const inB = xb - s * 0.3;
        if (s > 0)
          p.quad(
            [inA, y + 0.05, za],
            [xa * o, y + 0.05, za],
            [xb * o, y + 0.05, zb],
            [inB, y + 0.05, zb],
            G.rim,
          );
        else
          p.quad(
            [xa * o, y + 0.05, za],
            [inA, y + 0.05, za],
            [inB, y + 0.05, zb],
            [xb * o, y + 0.05, zb],
            G.rim,
          );
      }
    }
  };

  /** Upright face across the course at z; dir 1 looks back to the start. */
  const crossFace = (
    p: Paint,
    z: number,
    low: number,
    high: number,
    dir: 1 | -1,
  ) => {
    if (high - low < 0.01) return;
    const xl = edge(-1, z);
    const xr = edge(1, z);
    const face = (
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      y2: number,
      off: number,
      c0: Tint,
      c1: Tint,
    ) => {
      const zz = z + dir * off;
      const a: V3 = [x0, y0, zz];
      const b: V3 = [x1, y1, zz];
      const c: V3 = [x1, y2, zz];
      const d: V3 = [x0, y2, zz];
      if (dir > 0) p.quad(a, b, c, d, c0, c0, c1, c1);
      else p.quad(b, a, d, c, c0, c0, c1, c1);
    };
    for (const [lo, hi, c] of bands(low, high))
      face(xl, xr, lo, lo, hi, 0, c, c);
    if (low === bottom) {
      const keel = (
        y0: number,
        y1: number,
        k0: number,
        k1: number,
        c: Tint,
      ) => {
        const a: V3 = [xl * k0, y0, z];
        const b: V3 = [xr * k0, y0, z];
        const cc: V3 = [xr * k1, y1, z];
        const d: V3 = [xl * k1, y1, z];
        if (dir > 0) p.quad(a, b, cc, d, c);
        else p.quad(b, a, d, cc, c);
      };
      keel(bottom - KEEL * 0.4, bottom, KEEL_MID, 1, L1);
      keel(bottom - KEEL, bottom - KEEL * 0.4, KEEL_END, KEEL_MID, L0);
    }
    const n = 40;
    const drip = (x: number) => high - 0.4 - 0.34 * Math.abs(Math.sin(x * 1.7));
    for (let i = 0; i < n; i++) {
      const x0 = xl + ((xr - xl) * i) / n;
      const x1 = xl + ((xr - xl) * (i + 1)) / n;
      face(
        x0,
        x1,
        drip(x0),
        drip(x1),
        high + 0.05,
        0.09,
        mix(G.rim, G.a, 0.6),
        G.rim,
      );
    }
  };

  /** Blended ground from |x| = inner out to the edge, on both sides. */
  const margins = (
    p: Paint,
    z0: number,
    z1: number,
    y: number,
    inner: number,
  ) => {
    const nz = Math.max(1, Math.ceil((z0 - z1) / 1.2));
    const nx = inner < 1 ? 9 : 5;
    for (const s of [-1, 1]) {
      const X = (i: number, z: number) => {
        const out = edge(s, z);
        const from = Math.min(inner, Math.abs(out)) * s;
        return from + ((out - from) * i) / nx;
      };
      for (let j = 0; j < nz; j++) {
        const za = z0 + ((z1 - z0) * j) / nz;
        const zb = z0 + ((z1 - z0) * (j + 1)) / nz;
        for (let i = 0; i < nx; i++) {
          const a: V3 = [X(i, za), y, za];
          const b: V3 = [X(i + 1, za), y, za];
          const c: V3 = [X(i + 1, zb), y, zb];
          const d: V3 = [X(i, zb), y, zb];
          const col = (v: V3) => grass(v[0], v[2]);
          if (s > 0) p.quad(a, b, c, d, col(a), col(b), col(c), col(d));
          else p.quad(b, a, d, c, col(b), col(a), col(d), col(c));
        }
      }
    }
  };

  /** Checkered lanes in two tones, about 1.9 m a tile. */
  const lanes = (
    p: Paint,
    z0: number,
    z1: number,
    y: number,
    a: Tint = theme.track.a,
    b: Tint = theme.track.b,
    tile = 1.9,
  ) => {
    const n = Math.max(1, Math.round((z0 - z1) / tile));
    const half = LANE_WIDTH / 2;
    for (let j = 0; j < n; j++) {
      const za = z0 + ((z1 - z0) * j) / n;
      const zb = z0 + ((z1 - z0) * (j + 1)) / n;
      for (let l = 0; l < LANE_COUNT; l++) {
        const x = laneX(l);
        const c = (l + j) % 2 ? b : a;
        p.floor(x - half, x + half, za, zb, y, c);
        // A soft lighter top on each tile, so they read as laid slabs.
        p.floor(
          x - half + 0.09,
          x + half - 0.09,
          za - 0.09,
          zb + 0.09,
          y + 0.012,
          mix(c, WHITE, 0.13),
        );
      }
    }
  };

  /** Wet puddles of all shapes over the lanes, each with a glint. */
  const puddles = (p: Paint, z0: number, z1: number, y: number) => {
    const rnd = sceneryRandom(Math.round(z0 * -13) + 3);
    const blob = (
      x: number,
      z: number,
      r: number,
      h: number,
      phase: number,
      c: Tint,
    ) => {
      const n = 20;
      const point = (i: number): V3 => {
        const a = (i / n) * Math.PI * 2;
        const wide =
          r * (1 + 0.1 * Math.sin(a * 2 + phase) + 0.07 * Math.sin(a * 3));
        return [x + Math.cos(a) * wide, h, z - Math.sin(a) * wide * 1.2];
      };
      for (let i = 0; i < n; i++)
        p.tri([x, h, z], point(i), point((i + 1) % n), c);
    };
    for (let l = 0; l < LANE_COUNT; l++)
      for (
        let z = z0 - 1.2 - rnd() * 1.5;
        z > z1 + 1.1;
        z -= 2.6 + rnd() * 2.8
      ) {
        const x = laneX(l) + (rnd() - 0.5) * 0.7;
        const r = 0.42 + rnd() * 0.36;
        const phase = rnd() * 6.28;
        blob(x, z, r + 0.09, y + 0.025, phase, MUD_EDGE);
        blob(x, z, r, y + 0.04, phase, MUD_WET);
        // Two glints of sky, like on a cartoon puddle.
        blob(x - r * 0.35, z - r * 0.55, r * 0.17, y + 0.055, 0, MUD_SHINE);
        blob(x - r * 0.02, z - r * 0.72, r * 0.08, y + 0.055, 0, MUD_SHINE);
      }
  };

  const kerbs = (p: Paint, z0: number, z1: number, y: number) => {
    const n = Math.max(1, Math.round((z0 - z1) / 1.5));
    const h = 0.24;
    for (const s of [-1, 1]) {
      for (let j = 0; j < n; j++) {
        const za = z0 + ((z1 - z0) * j) / n;
        const zb = z0 + ((z1 - z0) * (j + 1)) / n;
        const c = j % 2 ? theme.track.kerbB : theme.track.kerbA;
        const dark = mix(c, DARK, 0.18);
        const x0 = s > 0 ? TRACK_HALF : -INNER;
        const x1 = x0 + KERB;
        const g = 0.07;
        const T = y + h;
        p.floor(x0 + g, x1 - g, za, zb, T, c);
        p.quad(
          [x0, y, zb],
          [x0, y, za],
          [x0 + g, T, za],
          [x0 + g, T, zb],
          dark,
        );
        p.quad(
          [x1, y, za],
          [x1, y, zb],
          [x1 - g, T, zb],
          [x1 - g, T, za],
          dark,
        );
        if (j === 0)
          p.quad(
            [x0, y, za],
            [x1, y, za],
            [x1 - g, T, za],
            [x0 + g, T, za],
            dark,
          );
      }
    }
  };

  /** Arrow chevrons across every lane, pointing down the track. */
  const chevrons = (p: Paint, z0: number, y: number, c: Tint, rows: number) => {
    const w = 0.52;
    const t = 0.32;
    for (let r = 0; r < rows; r++) {
      const z = z0 - r * 0.85;
      for (let l = 0; l < LANE_COUNT; l++) {
        const x = laneX(l);
        const Y = y + 0.03;
        p.quad(
          [x - w, Y, z],
          [x, Y, z - 0.5],
          [x, Y, z - 0.5 - t],
          [x - w, Y, z - t],
          c,
        );
        p.quad(
          [x, Y, z - 0.5],
          [x + w, Y, z],
          [x + w, Y, z - t],
          [x, Y, z - 0.5 - t],
          c,
        );
      }
    }
  };

  const checker = (p: Paint, z0: number, y: number, rows: number) => {
    const n = 24;
    const s = (TRACK_HALF * 2) / n;
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < n; i++) {
        const x = -TRACK_HALF + i * s;
        const z = z0 - r * s;
        p.floor(x, x + s, z, z - s, y + 0.035, (i + r) % 2 ? DARK : WHITE);
      }
  };

  const flagPole = (p: Paint, x: number, y: number, z: number, c: Tint) => {
    p.add(SHAPES.post, [x, y, z], [0.09, 2.2, 0.09], WHITE);
    p.add(SHAPES.bead, [x, y + 2.25, z], 0.15, theme.accent2);
    const T = y + 2.1;
    p.tri([x, T, z], [x, T - 0.75, z], [x + 0.35, T - 0.38, z - 1.1], c);
  };

  /** Bunting: a sagging string with small flags in party colours. */
  const festive = festival && FESTIVE[festival];
  const party: readonly number[] = festive
    ? festive.party
    : [theme.accent, theme.accent2, 0x4fc3f7, WHITE, 0x7be07b];
  const bunting = (
    p: Paint,
    a: V3,
    b: V3,
    sag: number,
    // Flags lean to the track so the steep camera sees their faces.
    lean: readonly [number, number] = [0, 0.45],
    n = 16,
  ) => {
    const pt = (i: number): V3 => {
      const t = i / n;
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
        a[2] + (b[2] - a[2]) * t,
      ];
    };
    for (let i = 0; i < n; i++) {
      const p0 = pt(i);
      const p1 = pt(i + 1);
      const mid: V3 = [
        (p0[0] + p1[0]) / 2 + lean[0],
        (p0[1] + p1[1]) / 2 - 0.38,
        (p0[2] + p1[2]) / 2 + lean[1],
      ];
      p.tri(p0, mid, p1, at(party, i % party.length));
    }
  };

  const balloons = (p: Paint, x: number, y: number, z: number) => {
    [
      [0, 0.95, 0, 0],
      [0.45, 0.45, 0.15, 1],
      [-0.42, 0.5, 0.2, 2],
      [0.05, 0.4, 0.5, 4],
    ].forEach(([dx = 0, dy = 0, dz = 0, c = 0]) => {
      const col = at(party, c);
      p.add(
        SHAPES.ball,
        [x + dx, y + dy, z + dz],
        [0.36, 0.42, 0.36],
        mix(col, DARK, 0.12),
        mix(col, WHITE, 0.25),
      );
    });
  };

  /** Gate posts, beam and dressing. The finish has a checkered banner. */
  const gate = (z: number, y: number, finish: boolean) => {
    const p = new Paint();
    const X = INNER + 0.35;
    const H = finish ? GATE.height : 4.6;
    const beam = festive?.beam ?? theme.accent2;
    const post = festive?.post ?? (finish ? theme.track.kerbA : theme.accent);
    for (const s of [-1, 1]) {
      p.add(SHAPES.post, [s * X, y, z], [0.62, 0.4, 0.62], WHITE);
      for (let i = 0; i < 5; i++)
        p.add(
          SHAPES.post,
          [s * X, y + 0.3 + i * (H / 5), z],
          [0.36, H / 5, 0.36],
          i % 2 ? WHITE : post,
        );
      balloons(p, s * X, y + H + 0.25, z);
    }
    if (finish) {
      // Leaned back, so the banner faces the high race camera.
      const n = 20;
      const w = (X * 2) / n;
      const lean = 0.75;
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < n; i++) {
          const x = -X + i * w;
          const at0 = (k: number): [number, number] => [
            y + H - 0.55 + k * 0.36,
            z + 0.35 - k * 0.36 * lean,
          ];
          const [y0, z0] = at0(r);
          const [y1, z1] = at0(r + 1);
          p.quad(
            [x, y0, z0],
            [x + w, y0, z0],
            [x + w, y1, z1],
            [x, y1, z1],
            (i + r) % 2 ? DARK : WHITE,
          );
        }
      for (const [dy, dz] of [
        [-0.62, 0.38],
        [0.58, -0.48],
      ] as const)
        p.add(SHAPES.box, [0, y + H + dy, z + dz], [X * 2, 0.16, 0.16], beam);
      bunting(p, [-X, y + H - 0.7, z + 0.4], [X, y + H - 0.7, z + 0.4], 0.25);
    } else {
      p.add(SHAPES.box, [0, y + H, z], [X * 2, 0.3, 0.3], beam);
      bunting(p, [-X, y + H - 0.1, z + 0.2], [X, y + H - 0.1, z + 0.2], 0.4);
    }
    if (festival) {
      // Leaned back like the banner, for the high camera.
      const [up, back] = finish ? [1.45, -0.75] : [0.95, 0.1];
      festiveSign(p, festival, [0, y + H + up, z + back], 0.95, 0.55);
      for (const s of [-1, 1])
        festiveSign(
          p,
          festival,
          [s * X * 0.52, y + H + up * 0.86, z + back],
          0.6,
          0.55,
        );
    }
    flush(p, true);
  };

  /** A climb wall: bricks in two tones, a ladder of ledges, posts and holds. */
  const climbWall = (p: Paint, z: number, low: number, high: number) => {
    const W = theme.wall;
    const rnd = sceneryRandom(Math.round(high * 100) + 5);
    const rows = Math.max(1, Math.round((high - low) / 1.15));
    const h = (high - low) / rows;
    const half = LANE_WIDTH / 2;
    const zf = z + 0.05;
    for (let r = 0; r < rows; r++) {
      const y0 = low + r * h;
      for (let l = 0; l < LANE_COUNT; l++) {
        const x = laneX(l);
        const c = (l + r) % 2 ? W.b : W.a;
        const q = (g: number, dz: number, col: Tint) =>
          p.quad(
            [x - half + g, y0 + g, zf + dz],
            [x + half - g, y0 + g, zf + dz],
            [x + half - g, y0 + h - g, zf + dz],
            [x - half + g, y0 + h - g, zf + dz],
            col,
          );
        q(0, 0, mix(c, DARK, 0.18));
        q(0.06, 0.02, c);
        // Ledge to grab: its bright top is what the high camera sees.
        const skew = (rnd() - 0.5) * 0.3;
        p.add(
          SHAPES.box,
          [x + skew, y0 + h * 0.5, z + 0.17],
          [0.95, 0.17, 0.34],
          mix(W.ledge, W.b, 0.45),
          W.ledge,
        );
        // A round hold beside it, on alternating sides.
        const side = (l + r) % 2 ? 1 : -1;
        p.add(
          SHAPES.bead,
          [x + side * 0.56, y0 + h * 0.95, z + 0.14],
          [0.17, 0.15, 0.17],
          at(W.holds, Math.floor(rnd() * W.holds.length)),
        );
      }
    }
    for (let i = 0; i <= LANE_COUNT; i++) {
      const x = (i - LANE_COUNT / 2) * LANE_WIDTH;
      const outer = i === 0 || i === LANE_COUNT;
      const r = outer ? 0.24 : 0.1;
      p.add(
        SHAPES.post,
        [x, low, z + 0.1],
        [r, high - low + (outer ? 0.35 : 0), r],
        W.post,
        mix(W.post, W.ledge, 0.35),
      );
      if (outer)
        p.add(SHAPES.bead, [x, high + 0.4, z + 0.1], 0.32, theme.accent2);
    }
    // Vines (or icicles) down the side walls.
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const x = s * (INNER + 0.7 + k * 1.15 + rnd() * 0.4);
        if (Math.abs(x) > Math.abs(edge(s, z)) - 0.4) continue;
        const len = Math.min(high - low - 0.3, 2 + rnd() * 5);
        const beads = Math.ceil(len / 0.42);
        for (let i = 0; i < beads; i++) {
          const f = i / beads;
          p.add(
            SHAPES.bead,
            [x + Math.sin(i * 1.3) * 0.13, high - 0.1 - i * 0.42, z + 0.16],
            [0.3 * (1 - f * 0.5), 0.26, 0.17],
            mix(W.vine, DARK, 0.18),
            mix(W.vine, WHITE, 0.18),
          );
        }
      }
  };

  // Ground, section by section. Each section is one mesh, so off-screen
  // parts of the track are skipped.
  const grounds: Ground[] = [];
  const pools: Pool[] = [];
  const gapClouds: CloudSpot[] = [];
  const rand = sceneryRandom(path.sections.length * 97 + Math.round(-finalZ));

  const block = (
    p: Paint,
    z0: number,
    z1: number,
    y: number,
    inner = INNER,
  ) => {
    margins(p, z0, z1, y, inner);
    sides(p, z0, z1, y);
    grounds.push({ z0, z1, y, inner: Math.max(inner, INNER) });
  };

  const apron = new Paint();
  block(apron, zMax, 0, 0);
  lanes(apron, zMax - 5, 0, 0);
  apron.floor(-INNER, INNER, zMax - 1, zMax - 5, 0, G.b);
  kerbs(apron, zMax - 5, 0, 0);
  crossFace(apron, zMax, bottom, 0, 1);
  checker(apron, 0.25, 0, 2);
  flush(apron);

  const basin = (p: Paint, s: PathSection) => {
    const y = s.yStart;
    const hz = (s.zStart - s.zEnd) / 2;
    const cz = (s.zStart + s.zEnd) / 2;
    const steps = [0, 0.25, 0.5, 0.8, 1.15, 1.7, 2.4];
    const line = (half: number, gap: number): number[] => {
      const inner = half - 2.4;
      const n = Math.max(1, Math.round((inner * 2) / gap));
      const mid = Array.from(
        { length: n - 1 },
        (_, i) => -inner + ((i + 1) * inner * 2) / n,
      );
      return [
        ...steps.map((v) => -half + v),
        ...mid,
        ...[...steps].reverse().map((v) => half - v),
      ];
    };
    const xs = line(POOL_HALF, 1.8);
    const zs = line(hz, 3);
    const S = theme.shore;
    p.level = true;
    const vert = (x: number, z: number): { v: V3; c: Color } => {
      const qx = Math.abs(x) - POOL_HALF + POOL_CORNER;
      const qz = Math.abs(z) - hz + POOL_CORNER;
      const d =
        POOL_CORNER -
        Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) -
        Math.min(Math.max(qx, qz), 0);
      const dip =
        d <= 0 ? 0 : d < 0.8 ? -0.75 * d : -0.6 - Math.min(1, (d - 0.8) / 1.6);
      const c =
        d < 0.55
          ? mix(S.dry, S.wet, Math.max(0, d) / 0.8)
          : mix(S.wet, S.bed, Math.min(1, (d - 0.55) / 1.2));
      return { v: [x, y + dip, cz + z], c };
    };
    for (let j = 1; j < zs.length; j++)
      for (let i = 1; i < xs.length; i++) {
        const a = vert(at(xs, i - 1), at(zs, j));
        const b = vert(at(xs, i), at(zs, j));
        const c = vert(at(xs, i), at(zs, j - 1));
        const d = vert(at(xs, i - 1), at(zs, j - 1));
        p.quad(a.v, b.v, c.v, d.v, a.c, b.c, c.c, d.c);
      }
    p.level = false;
    pools.push({
      half: POOL_HALF,
      zStart: s.zStart,
      zEnd: s.zEnd,
      y: y - 0.6,
    });
  };

  const buoys: V3[] = [];
  for (const s of path.sections) {
    const { zStart, zEnd, yStart: y } = s;
    const prev = path.sections[s.index - 1];
    const next = path.sections[s.index + 1];
    const p = new Paint();
    switch (s.kind) {
      case "run": {
        const drop = next?.kind === "glide";
        const end = drop ? zEnd + RUNWAY : zEnd;
        block(p, zStart, zEnd, y);
        if (rule === "mud") {
          const { a, b } = theme.track;
          lanes(p, zStart, end, y, mix(a, MUD, 0.8), mix(b, MUD, 0.95));
          puddles(p, zStart, end, y);
        } else lanes(p, zStart, end, y);
        kerbs(p, zStart, zEnd, y);
        if (drop) {
          const deep = mix(theme.accent, DARK, 0.06);
          lanes(p, end, zEnd, y, theme.accent, deep, RUNWAY / 2);
          chevrons(p, end - 0.35, y, WHITE, 3);
          p.floor(
            -INNER,
            INNER,
            zEnd + 0.45,
            zEnd - 0.12,
            y + 0.07,
            theme.accent2,
          );
          for (const sx of [-1, 1])
            for (const dz of [0.5, RUNWAY - 0.2])
              flagPole(p, sx * (INNER + 0.4), y, zEnd + dz, theme.accent);
          crossFace(p, zEnd, bottom, y, -1);
        }
        flush(p);
        break;
      }
      case "swim": {
        block(p, zStart, zEnd, y, POOL_HALF);
        basin(p, s);
        flush(p);
        const n = Math.floor((zStart - zEnd - 4) / FLOATS_EVERY);
        for (let i = 1; i < LANE_COUNT; i++)
          for (let k = 0; k <= n; k++)
            buoys.push([
              (i - LANE_COUNT / 2) * LANE_WIDTH,
              y - 0.58,
              zStart - 2 - k * FLOATS_EVERY,
            ]);
        break;
      }
      case "climb": {
        const top = s.yEnd;
        block(p, zStart, zEnd, top);
        // After a glide the face runs all the way down to the course bottom.
        const foot = prev?.kind === "glide" ? bottom : y;
        crossFace(p, zStart, foot, top, 1);
        climbWall(p, zStart, prev?.kind === "glide" ? y - 1.2 : y, top);
        lanes(
          p,
          zStart,
          zEnd,
          top,
          theme.accent2,
          mix(theme.accent2, WHITE, 0.3),
        );
        p.floor(
          -INNER,
          INNER,
          zStart + 0.12,
          zStart - 0.28,
          top + 0.06,
          theme.accent,
        );
        p.quad(
          [-INNER, top - 0.25, zStart + 0.12],
          [INNER, top - 0.25, zStart + 0.12],
          [INNER, top + 0.06, zStart + 0.12],
          [-INNER, top + 0.06, zStart + 0.12],
          mix(theme.accent, DARK, 0.12),
        );
        kerbs(p, zStart - 0.3, zEnd, top);
        flush(p, true);
        break;
      }
      case "glide": {
        // Nothing under the glide, only sky. A landing lip (the last
        // segment, level) stands on solid ground; no lip before a climb.
        const n = s.points.length;
        const a = at(s.points, n - 2);
        const b = at(s.points, n - 1);
        const lip = a.y === b.y && a.z !== b.z;
        const zLand = lip ? a.z : zEnd;
        if (lip) {
          block(p, a.z, b.z, b.y);
          crossFace(p, a.z, bottom, b.y, 1);
          lanes(
            p,
            a.z,
            b.z,
            b.y,
            theme.accent2,
            mix(theme.accent2, WHITE, 0.3),
          );
          p.floor(
            -INNER,
            INNER,
            a.z + 0.14,
            a.z - 0.35,
            b.y + 0.07,
            theme.accent,
          );
          kerbs(p, a.z - 0.35, b.z, b.y);
          flush(p, true);
        }
        // Clouds in the gap, well below the flight line.
        const len = zStart - zLand;
        for (let k = 0; k < Math.ceil(len / 3.4) + 1; k++)
          gapClouds.push({
            x: (rand() - 0.5) * 17,
            y: bottom - 5.5 - rand() * 3.5,
            z: zStart - 1.5 - rand() * Math.max(1, len - 3),
            size: 1.5 + rand() * 1.4,
          });
        break;
      }
    }
  }

  // Beyond the finish: a few more tiles, then a meadow to roll out on.
  const outro = new Paint();
  const TILES_END = 9.5;
  block(outro, finalZ, finalZ - TILES_END, finalY);
  lanes(outro, finalZ, finalZ - TILES_END, finalY);
  kerbs(outro, finalZ, finalZ - TILES_END, finalY);
  margins(outro, finalZ - TILES_END, zMin, finalY, 0);
  sides(outro, finalZ - TILES_END, zMin, finalY);
  grounds.push({
    z0: finalZ - TILES_END - 1,
    z1: zMin + 2,
    y: finalY,
    inner: 0.5,
  });
  crossFace(outro, zMin, bottom, finalY, -1);
  checker(outro, finalZ + 0.6, finalY, 3);
  flush(outro);

  gate(-0.7, 0, false);
  // A little past the line, so it never covers a critter stopped on it.
  gate(finalZ - GATE.past, finalY, true);

  if (rule === "gadget-fest") {
    // Party flags along both sides of the whole track, in one draw call.
    const fest = new Paint();
    const H = 1.9;
    for (const g of grounds) {
      const n = Math.max(1, Math.round((g.z0 - g.z1) / 5));
      const x = Math.max(g.inner, INNER) + 0.35;
      for (const s of [-1, 1])
        for (let i = 0; i <= n; i++) {
          const z = g.z0 + ((g.z1 - g.z0) * i) / n;
          fest.add(SHAPES.post, [s * x, g.y, z], [0.07, H, 0.07], WHITE);
          fest.add(
            SHAPES.bead,
            [s * x, g.y + H + 0.08, z],
            0.17,
            at(party, i % party.length),
          );
          if (i < n)
            bunting(
              fest,
              [s * x, g.y + H, z],
              [s * x, g.y + H, z + (g.z1 - g.z0) / n],
              0.35,
              [s * 0.55, 0],
              7,
            );
        }
    }
    flush(fest);
  }

  // Water: every pool in one draw call.
  let waterTime: { value: number } | null = null;
  if (pools.length > 0) {
    const ripple = createRippleTexture();
    const water = createPoolMaterial(theme, ripple, rule === "rain");
    const geo = poolGeometry(pools);
    const mesh = new Mesh(geo, water.material);
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    group.add(mesh);
    owned.push(ripple, water.material, geo);
    waterTime = water.time;
  }

  // Instanced scenery.
  const m = new Matrix4();
  const q = new Quaternion();
  const e = new Euler();
  const v = new Vector3();
  const sc = new Vector3();
  const tintC = new Color();

  const instances = (
    paint: Paint,
    material: Material,
    n: number,
    shadow: boolean,
  ): InstancedMesh | null => {
    if (paint.empty || n === 0) return null;
    const geo = paint.build();
    const mesh = new InstancedMesh(geo, material, n);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    owned.push(geo, mesh);
    group.add(mesh);
    return mesh;
  };

  interface Place {
    x: number;
    y: number;
    z: number;
    size: number;
    turn: number;
  }
  /** Keyed by stretch of track, so off-screen stretches are skipped. */
  const places = new Map<number, (Place & { kind: PropKind })[]>();
  const stretchOf = (z: number) => Math.floor(-z / STRETCH);
  const taken: { x: number; z: number; r: number }[] = [];
  const RADIUS = { big: 1.15, mid: 0.8, small: 0.35 } as const;
  const drop = (
    tier: keyof typeof RADIUS,
    x: number,
    z: number,
    g: Ground,
  ): void => {
    const r = RADIUS[tier];
    const out = Math.abs(edge(Math.sign(x) || 1, z)) - r * 0.75;
    const inner = g.inner + r + (tier === "small" ? 0 : 0.15);
    if (inner > out || z > g.z0 - r * 0.6 || z < g.z1 + r * 0.6) return;
    const px = Math.sign(x) * Math.min(out, Math.max(inner, Math.abs(x)));
    if (taken.some((t) => Math.hypot(t.x - px, t.z - z) < (t.r + r) * 0.85))
      return;
    taken.push({ x: px, z, r });
    const set = theme.props[tier];
    const kind = at(set, Math.floor(rand() * set.length));
    const key = stretchOf(z);
    const spot = places.get(key) ?? [];
    spot.push({
      kind,
      x: px,
      y: g.y,
      z,
      size: (tier === "big" ? 0.85 : 0.8) + rand() * 0.4,
      // Mostly toward the camera, so faces and doors show.
      turn: 0.5 + (rand() - 0.5) * 1.6,
    });
    places.set(key, spot);
  };
  /** Decor of the festival, close to the kerb and baked with the props. */
  const decor = new Map<number, PropPlace[]>();
  if (festival) {
    const shapes = festiveShapes(festival);
    let n = 0;
    for (const g of grounds) {
      const count = Math.max(1, Math.round((g.z0 - g.z1) / DECOR_EVERY));
      for (let i = 0; i < count; i++) {
        const z = g.z0 - ((g.z0 - g.z1) * (i + 0.5)) / count;
        for (const side of [-1, 1]) {
          const x = side * (Math.max(g.inner, INNER) + DECOR_REACH + 0.25);
          if (Math.abs(x) > Math.abs(edge(side, z)) - DECOR_REACH) continue;
          if (g.z0 - g.z1 < DECOR_REACH * 2) continue;
          taken.push({ x, z, r: DECOR_REACH });
          const key = stretchOf(z);
          const list = decor.get(key) ?? [];
          decor.set(key, list);
          list.push({
            shape: at(shapes, n++ % shapes.length),
            x,
            y: g.y,
            z,
            size: 1,
            // Toward the camera, which comes from the start.
            turn: -side * 0.3,
            tone: 1,
            castShadow: true,
          });
        }
      }
    }
  }
  for (const g of grounds) {
    const len = g.z0 - g.z1;
    for (const side of [-1, 1]) {
      const clusters = Math.max(1, Math.round(len / 4.6));
      for (let k = 0; k < clusters; k++) {
        const z = g.z0 - (len * (k + 0.25 + rand() * 0.5)) / clusters;
        const x = side * (Math.max(g.inner, 1) + 1.2 + rand() * 2.8);
        if (rand() < 0.72) drop("big", x, z, g);
        for (let i = 0; i < 2; i++)
          drop("mid", x + (rand() - 0.5) * 3.4, z + (rand() - 0.5) * 3.6, g);
        for (let i = 0; i < 5; i++)
          drop("small", x + (rand() - 0.5) * 4.6, z + (rand() - 0.5) * 4.8, g);
      }
    }
  }
  const shapes = new Map<PropKind, PropShape>();
  const shapeOf = (kind: PropKind): PropShape => {
    const shape = shapes.get(kind) ?? createProp(kind, theme);
    shapes.set(kind, shape);
    return shape;
  };
  const isSmall = (kind: PropKind) =>
    theme.props.small.includes(kind) && !theme.props.mid.includes(kind);
  const propMaterial = createPropMaterial();
  const baked: ShapeCache = new Map();
  owned.push(propMaterial);
  for (const key of new Set([...places.keys(), ...decor.keys()])) {
    const mesh = bakeProps(
      [
        ...(places.get(key) ?? []).map((p, i) => ({
          ...p,
          shape: shapeOf(p.kind),
          tone: 0.9 + ((i * 0.37) % 1) * 0.14,
          castShadow: !isSmall(p.kind),
        })),
        ...(decor.get(key) ?? []),
      ],
      propMaterial,
      baked,
    );
    owned.push(mesh.geometry);
    group.add(mesh);
  }

  if (buoys.length > 0) {
    const float = new Paint().add(
      SHAPES.dot,
      [0, 0, 0],
      [0.15, 0.13, 0.15],
      WHITE,
    );
    const mesh = instances(float, lit, buoys.length, false);
    // Close to the colour of the water, so that only critters stand out on it.
    const pale = mix(theme.water.shallow, WHITE, 0.45);
    const soft = mix(theme.water.shallow, WHITE, 0.15);
    buoys.forEach((b, i) => {
      mesh?.setMatrixAt(i, m.makeTranslation(b[0], b[1], b[2]));
      mesh?.setColorAt(i, tintC.set(i % 2 ? soft : pale));
    });
  }

  // Spectators: little birds in rows just behind the kerbs, hopping.
  const birds: Place[] = [];
  for (const g of grounds) {
    if (g.inner !== INNER || g.z0 - g.z1 < 5) continue;
    for (let z = g.z0 - 2; z > g.z1 + 1.5; z -= 5 + rand() * 5) {
      const side = rand() < 0.68 ? -1 : 1;
      const n = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < n; i++) {
        const bz = z - i * 0.85;
        if (bz < g.z1 + 0.4) continue;
        const bx = side * (INNER + 0.5 + rand() * 0.15);
        if (
          taken.some((t) => t.r > 0.5 && Math.hypot(t.x - bx, t.z - bz) < t.r)
        )
          continue;
        birds.push({
          x: bx,
          y: g.y,
          z: bz,
          size: 0.95 + rand() * 0.35,
          turn: side < 0 ? Math.PI / 2 - 0.4 : -Math.PI / 2 + 0.7,
        });
      }
    }
  }
  const flock = instances(createBird(), lit, birds.length, true);
  if (flock) flock.receiveShadow = false;
  birds.forEach((_, i) => {
    flock?.setColorAt(
      i,
      tintC.set(at(theme.spectators, i % theme.spectators.length)),
    );
  });
  let time = 0;
  /** 1 while the crowd goes wild: they jump much higher. */
  let glee = 0;
  const hop = () => {
    if (!flock) return;
    birds.forEach((b, i) => {
      const s = Math.max(0, Math.sin(time * 6 + i * 2.1));
      const squash = 1 - 0.1 * (1 - s);
      q.setFromEuler(e.set(0, b.turn + Math.sin(time * 1.3 + i) * 0.25, 0));
      m.compose(
        v.set(b.x, b.y + s * (0.3 + 0.7 * glee), b.z),
        q,
        sc.set(b.size / squash, b.size * squash, b.size / squash),
      );
      flock.setMatrixAt(i, m);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
  hop();

  return {
    group,
    bottom,
    gapClouds,
    update(dt, excited = 0) {
      time += dt;
      glee = excited;
      if (waterTime) waterTime.value = time;
      hop();
    },
    dispose() {
      group.removeFromParent();
      for (const o of owned) o.dispose();
    },
  };
}
