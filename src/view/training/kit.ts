/** Building helpers shared by the four training settings. */
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  Euler,
  Group,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from "three";
import { mix, type Paint, SHAPES, type Tint, tint, type V3 } from "../paint";
import type { TrainingPath } from "./path";
import type { WorldLook } from "./worlds";

/** Scenery is drawn in stretches this long, so what is off screen is skipped. */
const STRETCH = 95;

export interface Spot {
  x: number;
  d: number;
  h: number;
  size: number;
  /** Turn about the upright axis. */
  turn?: number;
  /** Lean along the course (x) and across it (z). */
  lean?: readonly [number, number];
}

/** One point of a cross-section: across, off the surface, colour. */
export type Edge = readonly [number, number, Tint];

/** Sorts things by stretch; keys only matter for grouping. */
function byStretch<T extends { d: number }>(list: readonly T[]): T[][] {
  const out = new Map<number, T[]>();
  for (const s of list) {
    const k = Math.floor(s.d / STRETCH);
    const group = out.get(k);
    if (group) group.push(s);
    else out.set(k, [s]);
  }
  return [...out.values()];
}

/** Holds the meshes of a setting and frees them all at once. */
export class Workshop {
  readonly group = new Group();
  readonly lit = new MeshLambertMaterial({ vertexColors: true, side: 2 });
  readonly shine = new MeshBasicMaterial({ vertexColors: true });
  /** For the shells of `outline`. */
  readonly line = new MeshBasicMaterial({ vertexColors: true, side: 1 });
  private readonly owned: { dispose(): void }[] = [
    this.lit,
    this.shine,
    this.line,
  ];

  constructor(readonly path: TrainingPath) {}

  own<T extends { dispose(): void }>(thing: T): T {
    this.owned.push(thing);
    return thing;
  }

  /** A mesh in world coordinates; it takes shadows and may cast them. */
  mesh(shape: Paint | BufferGeometry, shadow = false, material?: Material) {
    const geo = this.own("build" in shape ? shape.build() : shape);
    const mesh = new Mesh(geo, material ?? this.lit);
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    this.group.add(mesh);
    return mesh;
  }

  /** A mesh built about one point of the course (y off the surface). */
  stand(shape: Paint, d: number, shadow = true): Mesh {
    const mesh = this.mesh(shape, shadow);
    this.path.place(mesh.position, 0, d, 0);
    this.path.turn(mesh.quaternion, d);
    return mesh;
  }

  /** Ground between d0 and d1: `row` gives the cross-section, left to right. */
  sweep(
    p: Paint,
    d0: number,
    d1: number,
    step: number,
    row: (d: number) => readonly Edge[],
  ): void {
    const n = Math.max(1, Math.round((d1 - d0) / step));
    const v = new Vector3();
    const line = (d: number) =>
      row(d).map(([x, h, c]) => {
        this.path.place(v, x, d, h);
        return { v: [v.x, v.y, v.z] as V3, c };
      });
    let near = line(d0);
    for (let i = 1; i <= n; i++) {
      const far = line(d0 + ((d1 - d0) * i) / n);
      for (let k = 1; k < near.length; k++) {
        const a = near[k - 1];
        const b = near[k];
        const c = far[k];
        const d = far[k - 1];
        if (a && b && c && d) p.quad(a.v, b.v, c.v, d.v, a.c, b.c, c.c, d.c);
      }
      near = far;
    }
  }

  /** The same sweep in pieces, one mesh each. */
  ground(
    d0: number,
    d1: number,
    step: number,
    make: () => Paint,
    row: (d: number) => readonly Edge[],
  ): void {
    for (let d = d0; d < d1; d += STRETCH) {
      const p = make();
      this.sweep(p, d, Math.min(d1, d + STRETCH), step, row);
      this.mesh(p);
    }
  }

  /** Copies of one shape along the course. */
  scatter(
    shape: Paint,
    spots: readonly Spot[],
    shadow = true,
    material: Material = this.lit,
  ): void {
    if (shape.empty || spots.length === 0) return;
    const geo = this.own(shape.build());
    const m = new Matrix4();
    for (const list of byStretch(spots)) {
      const mesh = this.own(new InstancedMesh(geo, material, list.length));
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      list.forEach((s, i) => {
        mesh.setMatrixAt(i, spotMatrix(m, this.path, s));
      });
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const o of this.owned) o.dispose();
  }
}

const pos = new Vector3();
const size = new Vector3();
const quat = new Quaternion();
const own = new Quaternion();
const eul = new Euler(0, 0, 0, "YXZ");

export function spotMatrix(m: Matrix4, path: TrainingPath, s: Spot): Matrix4 {
  path.place(pos, s.x, s.d, s.h);
  path.turn(quat, s.d);
  const [lx, lz] = s.lean ?? [0, 0];
  quat.multiply(own.setFromEuler(eul.set(lx, s.turn ?? 0, lz)));
  return m.compose(pos, quat, size.setScalar(s.size));
}

/**
 * One white arrow on a see-through band with white edges, to repeat along the
 * course; it points to larger v. `edge` and `arrow` are how solid they are.
 */
export function arrowTexture(look: {
  back: readonly [number, number, number, number];
  edge: number;
  arrow: number;
}): DataTexture {
  const w = 64;
  const h = 64;
  const [r, g, b, a] = look.back;
  const data = new Uint8Array(w * h * 4);
  const soft = (v: number) => Math.min(1, Math.max(0, v));
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = Math.abs((i + 0.5) / w - 0.5) * 2;
      const y = (j + 0.5) / h;
      // A chevron: its middle line falls away from the point to the sides.
      const off = Math.abs(y - (0.72 - x * 0.62));
      const arrow = soft((0.13 - off) * 22) * soft((0.62 - x) * 16);
      const edge = soft((x - 0.9) * 24);
      const white = Math.max(arrow, edge);
      const solid = Math.max(arrow * look.arrow, edge * look.edge);
      const k = (j * w + i) * 4;
      data[k] = r + (255 - r) * white;
      data[k + 1] = g + (255 - g) * white;
      data[k + 2] = b + (255 - b) * white;
      data[k + 3] = Math.max(a, solid);
    }
  const t = new DataTexture(data, w, h);
  t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/**
 * Shells round a shape, seen from the inside only, so each shows as a line round
 * it: how thick they are, and their colours.
 */
export function outline(
  shape: BufferGeometry,
  shells: readonly (readonly [number, Tint])[],
): BufferGeometry {
  const P = shape.getAttribute("position");
  const N = shape.getAttribute("normal");
  const v = new Vector3();
  // Corners shared by flat faces move as one, or the shell would tear there.
  const keys: string[] = [];
  const ways = new Map<string, Vector3>();
  for (let i = 0; i < P.count; i++) {
    const key = [P.getX(i), P.getY(i), P.getZ(i)]
      .map((k) => Math.round(k * 500))
      .join();
    keys.push(key);
    const way = ways.get(key) ?? new Vector3();
    ways.set(key, way.add(v.fromBufferAttribute(N, i)));
  }
  for (const way of ways.values()) way.normalize();
  const pos = new Float32Array(P.count * 3 * shells.length);
  const col = new Float32Array(pos.length);
  shells.forEach(([thick, colour], s) => {
    const { r, g, b } = tint(colour);
    keys.forEach((key, i) => {
      const at = (s * P.count + i) * 3;
      v.fromBufferAttribute(P, i);
      v.addScaledVector(ways.get(key) as Vector3, thick).toArray(pos, at);
      col.set([r, g, b], at);
    });
  });
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(pos, 3));
  out.setAttribute("color", new BufferAttribute(col, 3));
  return out;
}

/** The line round everything to keep away from, in every world. */
const DANGER = 0xf0123c;
const DANGER_THICK = 0.075;

/** Draws the danger line round all copies of a shape; it moves with them. */
export function markDanger(
  work: Workshop,
  mesh: InstancedMesh,
  shape: BufferGeometry,
): void {
  const line = new InstancedMesh(
    work.own(outline(shape, [[DANGER_THICK, DANGER]])),
    work.line,
    mesh.count,
  );
  line.instanceMatrix = mesh.instanceMatrix;
  line.frustumCulled = false;
  mesh.add(work.own(line));
}

export interface ArchLook {
  /** Half the distance between the posts. */
  half: number;
  /** Colours of the posts and the garland. */
  look: Pick<WorldLook, "bark" | "leaf" | "bloom">;
  /** Bottom of the posts; below 0 for posts that stand in something. */
  foot: number;
}

/** The finish: two log posts, a garland of leaves and a checkered banner. */
export function paintArch(p: Paint, look: ArchLook): void {
  const { half, foot } = look;
  const [, post, postLight] = look.look.bark;
  const [leafLow, leafHigh] = look.look.leaf;
  const H = 4.4;
  for (const s of [-1, 1]) {
    p.add(
      SHAPES.post,
      [s * half, foot, 0],
      [0.42, H - foot, 0.42],
      post,
      postLight,
    );
    p.add(SHAPES.ball, [s * half, 0.1, 0], [0.8, 0.45, 0.8], leafLow);
  }
  const n = 13;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1;
    const r = 0.55 + 0.2 * Math.abs(Math.sin(i * 2.3));
    p.add(
      SHAPES.ball,
      [t * (half + 0.1), H + 0.95 * (1 - t * t), 0],
      [r, r * 0.85, r],
      leafLow,
      leafHigh,
    );
    if (i % 2)
      p.add(
        SHAPES.dot,
        [t * half, H + 0.95 * (1 - t * t) + 0.35, 0.42],
        0.2,
        [0xffffff, look.look.bloom[0], 0xffd23f][i % 3] ?? 0xffffff,
      );
  }
  // The banner leans back to face the high camera.
  const cols = 14;
  const w = (half * 2 - 0.9) / cols;
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < cols; i++) {
      const x = -half + 0.45 + i * w;
      const y0 = H - 0.85 + r * 0.5;
      const z0 = 0.75 - r * 0.32;
      p.quad(
        [x, y0, z0],
        [x + w, y0, z0],
        [x + w, y0 + 0.5, z0 - 0.32],
        [x, y0 + 0.5, z0 - 0.32],
        (i + r) % 2 ? 0x2b2d42 : 0xffffff,
      );
    }
}

/** A log 2.4 m long lying across the course, cut ends showing. */
export function paintLog(
  p: Paint,
  low: Tint,
  high: Tint,
  cut: number,
  radius = 0.42,
): void {
  const r = radius;
  p.add(SHAPES.post, [-1.2, r, 0], [r, 2.4, r], low, high, [0, 0, -1.5708]);
  for (const s of [-1, 1]) {
    const k = s < 0 ? r : r * 0.8;
    p.add(SHAPES.ball, [s * 1.2, r, 0], [0.05, k * 0.92, k * 0.92], cut);
    p.add(
      SHAPES.ball,
      [s * 1.24, r, 0],
      [0.03, k * 0.5, k * 0.5],
      mix(cut, low, 0.45),
    );
  }
  // Bark ridges along the top.
  for (let i = 0; i < 5; i++)
    p.add(
      SHAPES.bead,
      [-0.85 + i * 0.42, r * 1.85, (i % 2 ? 0.14 : -0.12) * 1.1],
      [0.26, 0.05, 0.07],
      mix(low, 0x000000, 0.18),
    );
}
