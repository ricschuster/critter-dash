/**
 * Clay: smooth, rounded, vertex-coloured shapes merged into one geometry, so
 * a whole habitat item draws in a call or two. Colours run from `low` at a
 * shape's own bottom to `high` at its top.
 */
import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { blend, skin, ball as solidBall, sweep } from "../critters/sculpt";

export type V3 = [number, number, number];
const ZERO: V3 = [0, 0, 0];

function gradient(g: BufferGeometry, low: number, high: number): void {
  const p = g.getAttribute("position");
  g.computeBoundingBox();
  const y0 = g.boundingBox?.min.y ?? 0;
  const span = Math.max(1e-6, (g.boundingBox?.max.y ?? 1) - y0);
  const a = new Color(low);
  const b = new Color(high);
  const k = new Color();
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++)
    k.lerpColors(a, b, (p.getY(i) - y0) / span).toArray(out, i * 3);
  g.setAttribute("color", new BufferAttribute(out, 3));
}

export class Clay {
  private readonly parts: BufferGeometry[] = [];

  get empty(): boolean {
    return this.parts.length === 0;
  }

  /** Takes over a geometry with position and normal, and colours it. */
  put(
    g: BufferGeometry,
    at: V3,
    low: number,
    high = low,
    turn: V3 = ZERO,
    size: V3 = [1, 1, 1],
  ): this {
    g.deleteAttribute("uv");
    let whole = g;
    if (!g.index) {
      whole = mergeVertices(g);
      g.dispose();
    }
    gradient(whole, low, high);
    whole.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...turn)),
        new Vector3(...size),
      ),
    );
    this.parts.push(whole);
    return this;
  }

  ball(at: V3, r: V3 | number, low: number, high = low, turn: V3 = ZERO): this {
    const s: V3 = typeof r === "number" ? [r, r, r] : r;
    const big = Math.max(...s) > 0.3;
    return this.put(
      new SphereGeometry(1, big ? 20 : 12, big ? 14 : 8),
      at,
      low,
      high,
      turn,
      s,
    );
  }

  /** A box with soft edges, centred on `at`. */
  box(
    at: V3,
    size: V3,
    round: number,
    low: number,
    high = low,
    turn: V3 = ZERO,
  ): this {
    const r = Math.min(round, Math.min(...size) * 0.49);
    return this.put(new RoundedBoxGeometry(...size, 2, r), at, low, high, turn);
  }

  /** A round post standing on `at`. */
  post(
    at: V3,
    bottom: number,
    top: number,
    height: number,
    low: number,
    high = low,
    turn: V3 = ZERO,
  ): this {
    const g = new CylinderGeometry(top, bottom, height, 16);
    return this.put(g.translate(0, height / 2, 0), at, low, high, turn);
  }

  /** A cone standing on `at`. */
  cone(
    at: V3,
    r: number,
    height: number,
    low: number,
    high = low,
    turn: V3 = ZERO,
  ): this {
    const g = new ConeGeometry(r, height, 18);
    return this.put(g.translate(0, height / 2, 0), at, low, high, turn);
  }

  /** A ring facing +z. */
  ring(at: V3, r: number, thick: number, colour: number, turn: V3 = ZERO) {
    return this.put(
      new TorusGeometry(r, thick, 8, 28),
      at,
      colour,
      colour,
      turn,
    );
  }

  /** An outline of [radius, height] points, bottom to top, spun about y. */
  spin(
    at: V3,
    outline: readonly (readonly [number, number])[],
    low: number,
    high = low,
    turn: V3 = ZERO,
  ): this {
    const points = outline.map(([x, y]) => new Vector2(x, y));
    return this.put(new LatheGeometry(points, 28), at, low, high, turn);
  }

  /** A round tube along a smooth path; `r` at the start and at the end. */
  tube(
    path: V3[],
    r: number | [number, number],
    low: number,
    high = low,
    rings = 12,
  ): this {
    const [r0, r1] = typeof r === "number" ? [r, r] : r;
    const a = new Color(low);
    const b = new Color(high);
    this.parts.push(
      sweep(
        path,
        (t) => {
          const k = r0 + (r1 - r0) * t;
          return [k, k];
        },
        (t) => a.clone().lerp(b, t),
        { rings, segments: 8 },
      ),
    );
    return this;
  }

  /** Balls melted into one soft lump, such as the leaves of a tree. */
  lump(
    at: V3,
    balls: readonly (readonly [number, number, number, number])[],
    low: number,
    high: number,
    soft = 0.16,
  ): this {
    const shape = blend(
      soft,
      ...balls.map(([x, y, z, r]) => solidBall([x, y, z], r)),
    );
    const g = skin(shape, 11, new Color(high));
    return this.put(g, at, low, high);
  }

  /** Copies another clay in, scaled evenly, turned (a number: about y) and moved. */
  add(o: Clay, at: V3, size = 1, turn: number | V3 = 0): this {
    const euler =
      typeof turn === "number" ? new Euler(0, turn, 0) : new Euler(...turn);
    const m = new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(euler),
      new Vector3(size, size, size),
    );
    for (const g of o.parts) this.parts.push(g.clone().applyMatrix4(m));
    return this;
  }

  /** One geometry of it all; the clay is empty afterwards. */
  build(): BufferGeometry {
    const g = mergeGeometries(this.parts);
    this.drop();
    g.computeBoundingSphere();
    return g;
  }

  drop(): void {
    for (const p of this.parts) p.dispose();
    this.parts.length = 0;
  }
}
