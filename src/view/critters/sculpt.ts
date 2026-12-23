/**
 * Small sculpting kit for the critters: smooth shapes blended from balls and
 * rods, crisp patches that hug a surface, and swept tubes. Everything returns
 * an indexed geometry with position, normal and colour, ready to merge.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
export type Paint = Color | ((p: Vector3) => Color);
/** Signed distance to a shape: negative inside. */
export type Shape = (p: Vector3) => number;

const v3 = (a: V3) => new Vector3(...a);
const paintAt = (paint: Paint, p: Vector3) =>
  paint instanceof Color ? paint : paint(p);

/** An ellipsoid with centre c and radii r. */
export function ball(c: V3, r: V3 | number): Shape {
  const [rx, ry, rz] = typeof r === "number" ? [r, r, r] : r;
  return (p) => {
    const x = (p.x - c[0]) / rx;
    const y = (p.y - c[1]) / ry;
    const z = (p.z - c[2]) / rz;
    const k0 = Math.hypot(x, y, z);
    if (k0 < 1e-5) return -Math.min(rx, ry, rz);
    return (k0 * (k0 - 1)) / Math.hypot(x / rx, y / ry, z / rz);
  };
}

/** A rounded rod from a to b with an end radius each. */
export function rod(a: V3, b: V3, ra: number, rb: number): Shape {
  const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  return (p) => {
    const x = p.x - a[0];
    const y = p.y - a[1];
    const z = p.z - a[2];
    const t = clamp01((x * ab[0] + y * ab[1] + z * ab[2]) / l2);
    return (
      Math.hypot(x - ab[0] * t, y - ab[1] * t, z - ab[2] * t) -
      (ra + (rb - ra) * t)
    );
  };
}

/** Smooth union: k is the blend width. */
export function blend(k: number, ...shapes: Shape[]): Shape {
  return (p) => {
    let d = 1e3;
    for (const s of shapes) {
      const e = s(p);
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
    return d;
  };
}

/** A shape and its mirror image across x = 0. */
export const pair = (f: (s: 1 | -1) => Shape): Shape[] => [f(-1), f(1)];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Outermost surface point along a direction from a point inside the shape. */
function cast(shape: Shape, from: Vector3, dir: Vector3): Vector3 {
  let t = 1.2;
  const p = new Vector3();
  for (let i = 0; i < 70; i++) {
    p.copy(from).addScaledVector(dir, t);
    const d = shape(p);
    if (Math.abs(d) < 2e-4) break;
    t -= d * 0.75;
    if (t < 0) {
      t = 0;
      break;
    }
  }
  return p.copy(from).addScaledVector(dir, t);
}

function slope(shape: Shape, p: Vector3): Vector3 {
  const e = 0.004;
  const q = p.clone();
  const at = (x: number, y: number, z: number) =>
    shape(q.set(p.x + x, p.y + y, p.z + z));
  return new Vector3(
    at(e, 0, 0) - at(-e, 0, 0),
    at(0, e, 0) - at(0, -e, 0),
    at(0, 0, e) - at(0, 0, -e),
  ).normalize();
}

function build(
  pos: Vector3[],
  nor: Vector3[],
  col: Color[],
  index: number[],
): BufferGeometry {
  // Make every triangle face the way its normals point.
  const ab = new Vector3();
  const ac = new Vector3();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]] as V3;
    const pa = pos[a] as Vector3;
    ab.subVectors(pos[b] as Vector3, pa);
    ac.subVectors(pos[c] as Vector3, pa);
    ab.cross(ac);
    ac.copy(nor[a] as Vector3)
      .add(nor[b] as Vector3)
      .add(nor[c] as Vector3);
    if (ab.dot(ac) < 0) {
      index[i + 1] = c;
      index[i + 2] = b;
    }
  }
  const flat = (vs: Vector3[]) =>
    new BufferAttribute(
      new Float32Array(vs.flatMap((v) => [v.x, v.y, v.z])),
      3,
    );
  const g = new BufferGeometry();
  g.setAttribute("position", flat(pos));
  g.setAttribute("normal", flat(nor));
  g.setAttribute(
    "color",
    new BufferAttribute(
      new Float32Array(col.flatMap((c) => [c.r, c.g, c.b])),
      3,
    ),
  );
  g.setIndex(index);
  return g;
}

const spheres = new Map<number, { dirs: Vector3[]; index: number[] }>();
function sphere(detail: number) {
  let s = spheres.get(detail);
  if (!s) {
    const raw = new IcosahedronGeometry(1, detail);
    raw.deleteAttribute("uv");
    raw.deleteAttribute("normal");
    const g = mergeVertices(raw, 1e-4);
    const p = g.getAttribute("position");
    const dirs = Array.from({ length: p.count }, (_, i) =>
      new Vector3().fromBufferAttribute(p, i),
    );
    s = { dirs, index: Array.from(g.getIndex()?.array ?? []) };
    spheres.set(detail, s);
  }
  return s;
}

/**
 * Skin over a shape that can be seen whole from `from`. Triangles:
 * 20 * (detail + 1)^2. `aspect` spreads them evenly over a long shape.
 */
export function skin(
  shape: Shape,
  detail: number,
  paint: Paint,
  from: V3 = [0, 0, 0],
  aspect: V3 = [1, 1, 1],
): BufferGeometry {
  const { dirs, index } = sphere(detail);
  const o = v3(from);
  const a = v3(aspect);
  const pos = dirs.map((d) =>
    cast(shape, o, d.clone().multiply(a).normalize()),
  );
  return build(
    pos,
    pos.map((p) => slope(shape, p)),
    pos.map((p) => paintAt(paint, p)),
    [...index],
  );
}

export interface PatchOptions {
  from?: V3;
  /** Which way is "up" on the patch. */
  up?: V3;
  lift?: number;
  rings?: number;
  segments?: number;
}

/**
 * A crisp patch lying on a shape. `size` is the angular radius (radians, seen
 * from `from`) at angle a, where 0 is the critter's right and pi/2 is up; or
 * a [width, height] ellipse.
 */
export function patch(
  shape: Shape,
  dir: V3,
  size: [number, number] | ((a: number) => number),
  paint: Paint,
  opt: PatchOptions = {},
): BufferGeometry {
  const { from = [0, 0, 0], lift = 0.005, rings = 4, segments = 24 } = opt;
  const radius =
    typeof size === "function"
      ? size
      : (a: number) =>
          (size[0] * size[1]) /
          Math.hypot(size[1] * Math.cos(a), size[0] * Math.sin(a));
  const o = v3(from);
  const d = v3(dir).normalize();
  const right = new Vector3().crossVectors(d, v3(opt.up ?? [0, 1, 0]));
  right.normalize();
  const up = new Vector3().crossVectors(right, d);
  const pos: Vector3[] = [];
  const nor: Vector3[] = [];
  const index: number[] = [];
  const add = (r: number, a: number, l: number) => {
    const q = d
      .clone()
      .multiplyScalar(Math.cos(r))
      .addScaledVector(right, Math.cos(a) * Math.sin(r))
      .addScaledVector(up, Math.sin(a) * Math.sin(r));
    const p = cast(shape, o, q);
    const n = slope(shape, p);
    pos.push(p.addScaledVector(n, l));
    nor.push(n);
  };
  add(0, 0, lift);
  for (let i = 1; i <= rings; i++) {
    // The last ring tucks under the surface so the edge is closed.
    const t = i === rings ? 1 : (i / (rings - 1)) * 0.95;
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      add(radius(a) * t, a, i === rings ? -0.004 : lift);
      const k = (j + 1) % segments;
      const row = 1 + (i - 1) * segments;
      if (i === 1) index.push(0, row + j, row + k);
      else {
        const prev = row - segments;
        index.push(prev + j, row + j, row + k, prev + j, row + k, prev + k);
      }
    }
  }
  return build(
    pos,
    nor,
    pos.map((p) => paintAt(paint, p)),
    index,
  );
}

export interface SweepOptions {
  rings?: number;
  segments?: number;
  /** Colour changes at these t values are sharp. */
  crisp?: boolean;
  /** Part of the path to use, for tails cut into two bones. */
  span?: [number, number];
  /** Length of the round end caps as a share of the end radius. */
  cap?: number;
  /** No twist where the path runs along x, for curls in any plane. */
  carry?: boolean;
}

/**
 * A tube along a smooth path. `radius(t)` gives [across, thick]; `paint` gets
 * t from 0 to 1 and the angle round the tube (0 right, pi/2 top).
 */
export function sweep(
  path: V3[],
  radius: (t: number) => [number, number],
  paint: Color | ((t: number, a: number) => Color),
  opt: SweepOptions = {},
): BufferGeometry {
  const { rings = 8, segments = 12, span = [0, 1], cap = 1 } = opt;
  const curve = new CatmullRomCurve3(path.map(v3));
  const list: { c: Vector3; q: Quaternion; r: [number, number]; t: number }[] =
    [];
  const m = new Matrix4();
  let before: Vector3 | null = null;
  const ring = (t: number, along: number, shrink: number) => {
    const tan = curve.getTangent(t);
    const side = new Vector3(1, 0, 0);
    if (before) side.copy(before);
    else if (Math.abs(tan.x) > 0.95) side.set(0, 0, 1);
    side.addScaledVector(tan, -side.dot(tan)).normalize();
    if (opt.carry) before = side;
    const top = new Vector3().crossVectors(tan, side);
    m.makeBasis(side, top, tan);
    const r = radius(t);
    list.push({
      c: curve
        .getPoint(t)
        .addScaledVector(tan, along * Math.min(r[0], r[1]) * cap),
      q: new Quaternion().setFromRotationMatrix(m),
      r: [r[0] * shrink, r[1] * shrink],
      t,
    });
  };
  for (const f of [0.02, 0.66])
    ring(span[0], -Math.sqrt(1 - f * f), Math.max(f, 0.02));
  for (let i = 0; i <= rings; i++)
    ring(span[0] + ((span[1] - span[0]) * i) / rings, 0, 1);
  for (const f of [0.66, 0.02]) ring(span[1], Math.sqrt(1 - f * f), f);

  const pos: Vector3[] = [];
  const angle = (j: number) => (j / segments) * Math.PI * 2;
  for (const { c, q, r } of list)
    for (let j = 0; j < segments; j++)
      pos.push(
        new Vector3(Math.cos(angle(j)) * r[0], Math.sin(angle(j)) * r[1], 0)
          .applyQuaternion(q)
          .add(c),
      );
  const quads: V3[] = [];
  for (let i = 0; i + 1 < list.length; i++)
    for (let j = 0; j < segments; j++) quads.push([i, j, (j + 1) % segments]);

  const nor = pos.map(() => new Vector3());
  const at = (i: number, j: number) => i * segments + j;
  const e1 = new Vector3();
  const e2 = new Vector3();
  for (const [i, j, k] of quads) {
    const ids = [at(i, j), at(i, k), at(i + 1, k), at(i + 1, j)];
    const p = ids.map((n) => pos[n] as Vector3) as [
      Vector3,
      Vector3,
      Vector3,
      Vector3,
    ];
    e1.subVectors(p[2], p[0]);
    e2.subVectors(p[3], p[1]);
    e1.cross(e2);
    for (const n of ids) (nor[n] as Vector3).add(e1);
  }
  nor.forEach((n, i) => {
    const l = list[Math.floor(i / segments)] as (typeof list)[number];
    n.normalize();
    // Tip rings have no size, so their normal is the end of the tube.
    if (l === list[0] || l === list[list.length - 1])
      n.copy(curve.getTangent(l.t)).multiplyScalar(l === list[0] ? -1 : 1);
  });
  // Consistent winding: test one side face and flip all normals if needed.
  const mid = at(2, 0);
  const out = (pos[mid] as Vector3).clone();
  out.sub((list[2] as (typeof list)[number]).c);
  if ((nor[mid] as Vector3).dot(out) < 0)
    nor.forEach((n, i) => {
      if (i >= segments && i < nor.length - segments) n.negate();
    });

  const colour = (t: number, a: number) =>
    paint instanceof Color ? paint : paint(t, a);
  if (!opt.crisp) {
    const index = quads.flatMap(([i, j, k]) => [
      ...[at(i, j), at(i, k), at(i + 1, k)],
      ...[at(i, j), at(i + 1, k), at(i + 1, j)],
    ]);
    const col = pos.map((_, n) =>
      colour(
        (list[Math.floor(n / segments)] as (typeof list)[number]).t,
        angle(n % segments),
      ),
    );
    return build(pos, nor, col, index);
  }
  // Sharp bands: each row of faces has its own two rings and one colour.
  const p2: Vector3[] = [];
  const n2: Vector3[] = [];
  const c2: Color[] = [];
  const index: number[] = [];
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i] as (typeof list)[number];
    const b = list[i + 1] as (typeof list)[number];
    const base = p2.length;
    for (const row of [i, i + 1])
      for (let j = 0; j < segments; j++) {
        p2.push(pos[at(row, j)] as Vector3);
        n2.push(nor[at(row, j)] as Vector3);
        c2.push(colour((a.t + b.t) / 2, angle(j)));
      }
    for (let j = 0; j < segments; j++) {
      const k = (j + 1) % segments;
      index.push(base + j, base + k, base + segments + k);
      index.push(base + j, base + segments + k, base + segments + j);
    }
  }
  return build(p2, n2, c2, index);
}

/**
 * A thin soft-edged skin hanging in the plane x = 0, for wings. `outline` holds
 * [y, z] points round `centre`, which must see them all; `bow` bends it in x.
 */
export function sheet(
  outline: [number, number][],
  centre: [number, number],
  thick: number,
  paint: Paint,
  bow: (y: number, z: number) => number = () => 0,
): BufferGeometry {
  const pos: Vector3[] = [];
  const nor: Vector3[] = [];
  const index: number[] = [];
  const n = outline.length;
  const rows = [0.45, 0.85, 1];
  for (const side of [-1, 1]) {
    const base = pos.length;
    const add = (y: number, z: number, r: number) => {
      const half = (thick / 2) * Math.sqrt(Math.max(0, 1 - r ** 6));
      pos.push(new Vector3(bow(y, z) + side * half, y, z));
      nor.push(new Vector3(side, 0, 0));
    };
    add(centre[0], centre[1], 0);
    rows.forEach((r, i) => {
      const row = base + 1 + i * n;
      outline.forEach(([y, z], j) => {
        add(
          centre[0] + (y - centre[0]) * r,
          centre[1] + (z - centre[1]) * r,
          r,
        );
        const k = (j + 1) % n;
        if (i === 0) index.push(base, row + j, row + k);
        else
          index.push(
            ...[row - n + j, row + j, row + k],
            ...[row - n + j, row + k, row - n + k],
          );
      });
    });
  }
  const g = build(
    pos,
    nor,
    pos.map((p) => paintAt(paint, p)),
    index,
  );
  g.computeVertexNormals();
  return g;
}

/** A thin round line drawn on a shape through the given directions. */
export function stroke(
  shape: Shape,
  dirs: V3[],
  width: number,
  colour: Color,
  from: V3 = [0, 0, 0],
  rings = 6,
): BufferGeometry {
  const o = v3(from);
  const path = dirs.map((d): V3 => {
    const p = cast(shape, o, v3(d).normalize());
    p.addScaledVector(slope(shape, p), width * 0.3);
    return [p.x, p.y, p.z];
  });
  return sweep(path, () => [width, width], colour, { rings, segments: 5 });
}

/** Surface point of a shape along a direction, pushed out by `lift`. */
export function on(shape: Shape, dir: V3, lift = 0, from: V3 = [0, 0, 0]): V3 {
  const p = cast(shape, v3(from), v3(dir).normalize());
  p.addScaledVector(slope(shape, p), lift);
  return [p.x, p.y, p.z];
}

export interface Quill {
  /** Direction of its root from `from`. */
  dir: V3;
  length: number;
  radius: number;
}

/**
 * Soft chunky spines standing on a shape and leaning along `lean`; 30
 * triangles each. `paint` gets t from 0 at the root to 1 at the tip.
 */
export function quills(
  shape: Shape,
  list: readonly Quill[],
  lean: V3,
  paint: (t: number) => Color,
  from: V3 = [0, 0, 0],
): BufferGeometry {
  const o = v3(from);
  const pos: Vector3[] = [];
  const nor: Vector3[] = [];
  const col: Color[] = [];
  const index: number[] = [];
  const segments = 6;
  const rows = [
    [0, 1],
    [0.5, 0.82],
    [0.86, 0.42],
  ] as const;
  for (const { dir, length, radius } of list) {
    const root = cast(shape, o, v3(dir).normalize());
    const out = slope(shape, root);
    const axis = out.clone().add(v3(lean)).normalize();
    root.addScaledVector(out, -radius * 0.6);
    const side = new Vector3(0, 1, 0).cross(axis);
    if (side.lengthSq() < 1e-3) side.set(1, 0, 0);
    side.normalize();
    const top = new Vector3().crossVectors(axis, side);
    const base = pos.length;
    rows.forEach(([t, k], i) => {
      for (let j = 0; j < segments; j++) {
        const a = (j / segments) * Math.PI * 2;
        const n = side
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(top, Math.sin(a));
        pos.push(
          root
            .clone()
            .addScaledVector(axis, length * t)
            .addScaledVector(n, radius * k),
        );
        nor.push(n.addScaledVector(axis, 0.2 + 0.4 * i).normalize());
        col.push(paint(t));
        const row = base + i * segments;
        const next = row + ((j + 1) % segments);
        if (i < rows.length - 1)
          index.push(
            ...[row + j, next, next + segments],
            ...[row + j, next + segments, row + j + segments],
          );
        else index.push(row + j, next, base + rows.length * segments);
      }
    });
    pos.push(root.clone().addScaledVector(axis, length));
    nor.push(axis);
    col.push(paint(1));
  }
  return build(pos, nor, col, index);
}

/** Directions spread evenly over a ball. */
export const spread = (n: number): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - y * y);
    return [Math.cos(a) * s, y, Math.sin(a) * s];
  });

export function mirror(g: BufferGeometry): BufferGeometry {
  const m = g.clone();
  for (const name of ["position", "normal"]) {
    const a = m.getAttribute(name);
    for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
  }
  const ix = m.getIndex();
  if (ix)
    for (let i = 0; i < ix.count; i += 3) {
      const b = ix.getX(i + 1);
      ix.setX(i + 1, ix.getX(i + 2));
      ix.setX(i + 2, b);
    }
  return m;
}

export const both = (g: BufferGeometry): BufferGeometry[] => [g, mirror(g)];

/** Turn then move a geometry (x, then y, then z turns), in place. */
export function place(
  g: BufferGeometry,
  move: V3,
  turn: V3 = [0, 0, 0],
): BufferGeometry {
  if (turn[0]) g.rotateX(turn[0]);
  if (turn[1]) g.rotateY(turn[1]);
  if (turn[2]) g.rotateZ(turn[2]);
  return g.translate(...move);
}

export function fuse(...parts: BufferGeometry[]): BufferGeometry {
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  g.computeBoundingSphere();
  return g;
}
