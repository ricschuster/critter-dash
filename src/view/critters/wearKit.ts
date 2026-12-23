/** Building blocks shared by all things to wear, and by gadgets and props. */
import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  BufferGeometry as Geometry,
  LatheGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { ball, blend, skin, type V3 } from "./sculpt";

export type Tint = Color | ((x: number, y: number, z: number) => Color);

/** Give a stock geometry our attributes: colour in, uv out. */
export function tint(g: BufferGeometry, c: Tint): BufferGeometry {
  const p = g.getAttribute("position");
  const out: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = c instanceof Color ? c : c(p.getX(i), p.getY(i), p.getZ(i));
    out.push(k.r, k.g, k.b);
  }
  g.setAttribute("color", new Float32BufferAttribute(out, 3));
  g.deleteAttribute("uv");
  return g;
}

/** A turned shape from [radius, height] pairs. */
export const turned = (pts: [number, number][], c: Tint, seg = 20) =>
  tint(
    new LatheGeometry(
      pts.map((p) => new Vector2(p[0], p[1])),
      seg,
    ),
    c,
  );
export const hoop = (r: number, thick: number, y: number, c: Tint) =>
  tint(
    new TorusGeometry(r, thick, 6, 20).rotateX(Math.PI / 2).translate(0, y, 0),
    c,
  );
export const bead = (at: V3, r: V3 | number, c: Color, detail = 1) =>
  skin(ball(at, r), detail, c, at);

/** A bead so flat that `bead` would fray at its rim: a ball pressed to shape. */
export const flat = (at: V3, r: V3, c: Color, detail = 2) =>
  bead([0, 0, 0], 1, c, detail)
    .scale(...r)
    .translate(...at);

export const pompom = (at: V3, r: number, c: Color) =>
  skin(
    blend(
      0.015,
      ball(at, r),
      ...Array.from({ length: 12 }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / 12;
        const a = i * 2.39996;
        const s = Math.sqrt(1 - y * y) * r * 0.72;
        return ball(
          [
            at[0] + Math.cos(a) * s,
            at[1] + y * r * 0.72,
            at[2] + Math.sin(a) * s,
          ],
          r * 0.45,
        );
      }),
    ),
    3,
    c,
    at,
  );

/** An outline [x, y] of `n` points, from an angle (0 is up, then to +x). */
export const outline = (n: number, r: (a: number) => number): Outline =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a) * r(a), Math.cos(a) * r(a)];
  });
export type Outline = [number, number][];

export const starOutline = (r: number, inner = 0.5): Outline =>
  outline(10, (a) => (Math.round((a / Math.PI) * 5) % 2 === 0 ? r : r * inner));
export const heartOutline = (r: number, n = 24): Outline =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [
      Math.sin(a) ** 3 * r * 1.08,
      ((13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a)) /
        15) *
        r,
    ];
  });

/**
 * A flat shape facing -z with a soft edge; the middle, which must see the
 * whole outline, stands out by `puff` on both sides.
 */
export function plate(
  shape: Outline,
  thick: number,
  c: Tint,
  puff = 0,
  middle: [number, number] = [0, 0],
): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const n = shape.length;
  // An outline may turn either way; faces must look outward.
  const area = shape.reduce((sum, [x, y], i) => {
    const [u, v] = shape[(i + 1) % n] as [number, number];
    return sum + (x * v - u * y);
  }, 0);
  const tri = (a: number, b: number, d: number, flip: boolean) =>
    index.push(...(flip === area > 0 ? [a, b, d] : [a, d, b]));
  for (const side of [-1, 1]) {
    const base = pos.length / 3;
    pos.push(...middle, side * (thick / 2 + puff));
    for (const [k, z] of [
      [0.55, thick / 2 + puff * 0.8],
      [0.93, thick / 2],
      [1, 0],
    ] as const)
      for (const [x, y] of shape)
        pos.push(
          middle[0] + (x - middle[0]) * k,
          middle[1] + (y - middle[1]) * k,
          side * z,
        );
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      tri(base, base + 1 + i, base + 1 + k, side > 0);
      for (const row of [0, 1]) {
        const a = base + 1 + row * n;
        tri(a + i, a + n + i, a + n + k, side > 0);
        tri(a + i, a + n + k, a + k, side > 0);
      }
    }
  }
  const g = new Geometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return tint(g, c);
}

export interface LoopOptions {
  /** Points round the tube. */
  segments?: number;
  /** Colours change sharply from one stretch to the next. */
  crisp?: boolean;
}

/**
 * A closed tube along points in a plane with the given normal. `across` is its
 * radius in that plane, `along` the one along the normal; `paint` gets the way
 * round, 0 to 1, and the angle in the tube (0 outward, pi/2 along the normal).
 */
export function loop(
  points: V3[],
  normal: V3,
  across: number,
  along: number,
  paint: Color | ((t: number, a: number) => Color),
  { segments = 7, crisp = false }: LoopOptions = {},
): BufferGeometry {
  const n = points.length;
  const at = (i: number) => new Vector3(...(points[(i + n) % n] as V3));
  const up = new Vector3(...normal);
  const mid = points
    .reduce((sum, p) => sum.add(new Vector3(...p)), new Vector3())
    .divideScalar(n);
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const ring = (i: number, t: number) => {
    const p = at(i);
    const side = at(i + 1)
      .sub(at(i - 1))
      .normalize()
      .cross(up);
    if (side.dot(p.clone().sub(mid)) < 0) side.negate();
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      p.clone()
        .addScaledVector(side, c * across)
        .addScaledVector(up, s * along)
        .toArray(pos, pos.length);
      side
        .clone()
        .multiplyScalar(c / across)
        .addScaledVector(up, s / along)
        .normalize()
        .toArray(nor, nor.length);
      const k = paint instanceof Color ? paint : paint(t, a);
      col.push(k.r, k.g, k.b);
    }
  };
  const turn = at(0).sub(mid).cross(at(1).sub(mid)).dot(up) > 0;
  const join = (a: number, b: number) => {
    for (let j = 0; j < segments; j++) {
      const k = (j + 1) % segments;
      const quad = [a + j, a + k, b + k, b + j];
      if (turn) quad.reverse();
      const [p, q, r, s] = quad as [number, number, number, number];
      index.push(p, q, r, p, r, s);
    }
  };
  for (let i = 0; i < n; i++) {
    const base = pos.length / 3;
    if (crisp) {
      ring(i, (i + 0.5) / n);
      ring(i + 1, (i + 0.5) / n);
      join(base, base + segments);
    } else {
      ring(i, i / n);
      join(base, ((i + 1) % n) * segments);
    }
  }
  const g = new Geometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

/** Points of a flat circle at a height, for `loop`. */
export const circle = (r: number, y: number, n: number): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a) * r, y, -Math.cos(a) * r];
  });

/** Moves every point of a geometry; its normals turn along. */
export function bend(
  g: BufferGeometry,
  move: (x: number, y: number, z: number) => V3,
): BufferGeometry {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const e = 1e-3;
  const at = new Vector3();
  const up = new Vector3();
  const u = new Vector3();
  const v = new Vector3();
  const go = (q: Vector3) => new Vector3(...move(q.x, q.y, q.z));
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i);
    up.fromBufferAttribute(n, i);
    u.set(up.y, up.z, up.x).cross(up).normalize();
    v.crossVectors(up, u);
    const to = go(at);
    const du = go(at.clone().addScaledVector(u, e)).sub(to);
    const dv = go(at.clone().addScaledVector(v, e)).sub(to);
    du.cross(dv);
    if (du.lengthSq() > 0) up.copy(du.normalize());
    p.setXYZ(i, to.x, to.y, to.z);
    n.setXYZ(i, up.x, up.y, up.z);
  }
  g.computeBoundingSphere();
  return g;
}
