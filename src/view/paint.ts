/**
 * Paint: collects vertex-coloured shapes into one geometry, so a whole block,
 * tree or arch draws in a single call with one shared material.
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";

export type V3 = readonly [number, number, number];
export type Tint = Color | number;

const cache = new Map<number, Color>();

/** Shared Color for a hex value: do not change the result in place. */
export function tint(c: Tint): Color {
  if (typeof c !== "number") return c;
  let k = cache.get(c);
  if (!k) {
    k = new Color(c);
    cache.set(c, k);
  }
  return k;
}

export function mix(a: Tint, b: Tint, t: number): Color {
  return tint(a).clone().lerp(tint(b), t);
}

/** Unit shapes, made flat (no index) once and shared; never sent to the GPU. */
const flat = (g: BufferGeometry): BufferGeometry => {
  const out = g.toNonIndexed();
  g.dispose();
  return out;
};
export const SHAPES = {
  ball: flat(new SphereGeometry(1, 10, 7)),
  /** Finer blob for wide round shapes. */
  dome: flat(new SphereGeometry(1, 18, 6)),
  bead: flat(new SphereGeometry(1, 7, 5)),
  /** Coarse blob for petals, spots, berries and floats. */
  dot: flat(new SphereGeometry(1, 6, 3)),
  box: flat(new BoxGeometry(1, 1, 1)),
  /** Radius 1, height 1, base at y = 0. */
  cone: flat(new ConeGeometry(1, 1, 9, 1, true).translate(0, 0.5, 0)),
  /** Radius 1 at the base and 0.8 at the top, height 1, base at y = 0. */
  post: flat(new CylinderGeometry(0.8, 1, 1, 8).translate(0, 0.5, 0)),
  ring: flat(new TorusGeometry(1, 0.3, 5, 12)),
  blade: flat(new ConeGeometry(1, 1, 4, 1, true).translate(0, 0.5, 0)),
  /** Six-sided crystal column with a point. */
  gem: flat(new CylinderGeometry(0.1, 1, 1, 6).translate(0, 0.5, 0)),
};

const m4 = new Matrix4();
const quat = new Quaternion();
const eul = new Euler();
const va = new Vector3();
const vb = new Vector3();
const vc = new Vector3();

export class Paint {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];

  get empty(): boolean {
    return this.pos.length === 0;
  }

  /** While true, flat faces are lit as if level: soft for shallow slopes. */
  level = false;

  tri(a: V3, b: V3, c: V3, ca: Tint, cb: Tint = ca, cc: Tint = ca): void {
    va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    vb.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    vc.crossVectors(va, vb).normalize();
    if (this.level) vc.set(0, 1, 0);
    for (const [p, k] of [
      [a, ca],
      [b, cb],
      [c, cc],
    ] as const) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(vc.x, vc.y, vc.z);
      const q = tint(k);
      this.col.push(q.r, q.g, q.b);
    }
  }

  /** Four corners, counter-clockwise seen from the front. */
  quad(
    a: V3,
    b: V3,
    c: V3,
    d: V3,
    ca: Tint,
    cb: Tint = ca,
    cc: Tint = ca,
    cd: Tint = ca,
  ): void {
    this.tri(a, b, c, ca, cb, cc);
    this.tri(a, c, d, ca, cc, cd);
  }

  /** Level rectangle facing up; z0 is the near (larger) z. */
  floor(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    c: Tint,
  ): void {
    this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c);
  }

  /** A shared unit shape, scaled, turned and moved; colour runs low to high. */
  add(
    shape: BufferGeometry,
    p: V3,
    s: V3 | number,
    low: Tint,
    high: Tint = low,
    r: V3 = [0, 0, 0],
  ): this {
    const sc: V3 = typeof s === "number" ? [s, s, s] : s;
    quat.setFromEuler(eul.set(r[0], r[1], r[2]));
    m4.compose(va.set(p[0], p[1], p[2]), quat, vb.set(sc[0], sc[1], sc[2]));
    const P = shape.getAttribute("position");
    const N = shape.getAttribute("normal");
    shape.computeBoundingBox();
    const y0 = shape.boundingBox?.min.y ?? 0;
    const span = Math.max(1e-6, (shape.boundingBox?.max.y ?? 1) - y0);
    const a = tint(low);
    const b = tint(high);
    for (let i = 0; i < P.count; i++) {
      const t = (P.getY(i) - y0) / span;
      vc.fromBufferAttribute(P, i).applyMatrix4(m4);
      this.pos.push(vc.x, vc.y, vc.z);
      vc.fromBufferAttribute(N, i);
      vc.set(vc.x / sc[0], vc.y / sc[1], vc.z / sc[2])
        .applyQuaternion(quat)
        .normalize();
      this.nor.push(vc.x, vc.y, vc.z);
      this.col.push(
        a.r + (b.r - a.r) * t,
        a.g + (b.g - a.g) * t,
        a.b + (b.b - a.b) * t,
      );
    }
    return this;
  }

  /** Copies another Paint in, moved, scaled evenly and turned about y. */
  merge(o: Paint, p: V3, s: number, turn: number): this {
    const c = Math.cos(turn);
    const n = Math.sin(turn);
    for (let i = 0; i < o.pos.length; i += 3) {
      const [x = 0, y = 0, z = 0] = o.pos.slice(i, i + 3);
      const [u = 0, v = 0, w = 0] = o.nor.slice(i, i + 3);
      this.pos.push(
        p[0] + (x * c + z * n) * s,
        p[1] + y * s,
        p[2] + (z * c - x * n) * s,
      );
      this.nor.push(u * c + w * n, v, w * c - u * n);
      this.col.push(o.col[i] ?? 1, o.col[i + 1] ?? 1, o.col[i + 2] ?? 1);
    }
    return this;
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.col, 3));
    return g;
  }
}

/** Small repeatable random stream for scenery (view only, never gameplay). */
export function sceneryRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Smooth value noise, 0 to 1. */
export function noise2(x: number, y: number): number {
  const h = (i: number, j: number) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  const lo = h(i, j) + (h(i + 1, j) - h(i, j)) * a;
  const hi = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * a;
  return lo + (hi - lo) * b;
}
