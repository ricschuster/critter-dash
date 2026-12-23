/**
 * Measures a critter, so that things to wear fit it without numbers typed in
 * by hand: how far its skin reaches round the neck, round the back and at the
 * eyes. All of it comes from the geometry of the species' parts, at rest.
 *
 * A `Wrap` looks from an axis: `at(angle, level)` is the distance to the skin.
 * Angle 0 is the frame's -z, pi/2 its +x and pi its +z; level is along its +y.
 */
import {
  type BufferGeometry,
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { TAIL } from "./common";
import type { CritterParts } from "./parts";
import type { V3 } from "./sculpt";

export interface Wrap {
  at(angle: number, level: number): number;
}

/** Corners of all triangles, three by three. */
type Soup = Float32Array;

function soupOf(parts: { geo: BufferGeometry; at?: V3 }[], m: Matrix4): Soup {
  const out: number[] = [];
  const v = new Vector3();
  for (const { geo, at = [0, 0, 0] } of parts) {
    const p = geo.getAttribute("position");
    const ix = geo.getIndex();
    for (let i = 0; i < (ix?.count ?? p.count); i++) {
      v.fromBufferAttribute(p, ix ? ix.getX(i) : i);
      v.add(new Vector3(...at)).applyMatrix4(m);
      out.push(v.x, v.y, v.z);
    }
  }
  return new Float32Array(out);
}

const BINS = 48;
const FULL = Math.PI * 2;

/** The outermost skin round the axis at a level; 0 where there is none. */
function slice(soup: Soup, level: number, bins = BINS): Float32Array {
  const out = new Float32Array(bins);
  const ends: number[] = [];
  for (let i = 0; i < soup.length; i += 9) {
    ends.length = 0;
    for (let e = 0; e < 3; e++) {
      const a = i + e * 3;
      const b = i + ((e + 1) % 3) * 3;
      const ya = (soup[a + 1] as number) - level;
      const yb = (soup[b + 1] as number) - level;
      if (ya > 0 === yb > 0) continue;
      const t = ya / (ya - yb);
      const mix = (k: number) =>
        (soup[a + k] as number) * (1 - t) + (soup[b + k] as number) * t;
      ends.push(mix(0), mix(2));
    }
    if (ends.length < 4) continue;
    const [x1, z1, x2, z2] = ends as [number, number, number, number];
    const a1 = Math.atan2(x1, -z1);
    let turn = Math.atan2(x2, -z2) - a1;
    if (turn > Math.PI) turn -= FULL;
    if (turn < -Math.PI) turn += FULL;
    const from = Math.min(a1, a1 + turn);
    const first = Math.ceil((from / FULL) * bins);
    const last = Math.floor(((from + Math.abs(turn)) / FULL) * bins);
    for (let j = first; j <= last; j++) {
      const a = (j / bins) * FULL;
      const [dx, dz] = [Math.sin(a), -Math.cos(a)];
      // Where the ray at this angle meets the cut through the triangle.
      const det = dx * (z2 - z1) - dz * (x2 - x1);
      if (Math.abs(det) < 1e-9) continue;
      const r = (x1 * (z2 - z1) - z1 * (x2 - x1)) / det;
      const k = ((j % bins) + bins) % bins;
      if (r > (out[k] as number)) out[k] = r;
    }
  }
  return out;
}

/** Evens out single spines and folds. */
function soften(r: Float32Array): Float32Array {
  const n = r.length;
  return r.map((_, i) => {
    const near = [-2, -1, 0, 1, 2].map((d) => r[(i + d + n) % n] as number);
    return (
      ((near[0] as number) +
        2 * (near[1] as number) +
        3 * (near[2] as number) +
        2 * (near[3] as number) +
        (near[4] as number)) /
      9
    );
  });
}

const STEP = 0.02;

function wrapOf(soup: Soup): Wrap {
  const rows = new Map<number, Float32Array>();
  const row = (k: number) => {
    let r = rows.get(k);
    if (!r) {
      r = soften(slice(soup, k * STEP));
      rows.set(k, r);
    }
    return r;
  };
  const read = (r: Float32Array, angle: number) => {
    const x = (((angle / FULL) % 1) + 1) * BINS;
    const i = Math.floor(x);
    const t = x - i;
    return (
      (r[i % BINS] as number) * (1 - t) + (r[(i + 1) % BINS] as number) * t
    );
  };
  return {
    at(angle, level) {
      const x = level / STEP;
      const k = Math.floor(x);
      const t = x - k;
      return read(row(k), angle) * (1 - t) + read(row(k + 1), angle) * t;
    },
  };
}

/** A wrap that is the same everywhere, for things shown on their own. */
export const evenWrap = (r: number): Wrap => ({ at: () => r });

const frameOf = (at: V3, turn: number) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(turn, 0, 0)),
    new Vector3(1, 1, 1),
  );

export interface NeckLine {
  /** From the ring's space (+y to the head, -z to the front) to the torso's. */
  matrix: Matrix4;
  wrap: Wrap;
}

/** The tightest way round between head and body, unless the fit says where. */
function neckOf(parts: CritterParts): NeckLine {
  const { torso, head, fit } = parts;
  const at: V3 = [0, 1, 2].map(
    (i) => (head.at[i] as number) - (torso.at[i] as number),
  ) as V3;
  const both = [{ geo: torso.geo }, { geo: head.geo, at }];
  const flat = soupOf(both, new Matrix4());
  const own = fit.neck;
  let best = { size: Number.POSITIVE_INFINITY, at, tilt: 0 };
  if (!own?.at || own.tilt === undefined) {
    const point = new Float32Array(flat.length);
    // A two-footed body is upright, and its neck level.
    const upright = Math.min(1, Math.max(0, fit.back.tilt / (Math.PI / 2)));
    const steepest = 0.75 * (1 - upright) + 0.15 * upright;
    for (let i = 0; i <= 4; i++) {
      const tilt = own?.tilt ?? steepest * (0.4 + 0.15 * i);
      for (let j = 0; j <= 8; j++) {
        const t = 0.32 + 0.05 * j;
        const c: V3 = own?.at ?? [0, at[1] * t, at[2] * t];
        // Into the frame of `frameOf(c, -tilt)`, written out as it runs often.
        const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
        for (let k = 0; k < flat.length; k += 3) {
          const y = (flat[k + 1] as number) - c[1];
          const z = (flat[k + 2] as number) - c[2];
          point[k] = flat[k] as number;
          point[k + 1] = cos * y - sin * z;
          point[k + 2] = sin * y + cos * z;
        }
        const r = slice(point, 0, 24);
        const size = r.reduce((sum, x) => sum + (x || 1), 0);
        if (size < best.size) best = { size, at: c, tilt };
      }
    }
  }
  const matrix = frameOf(own?.at ?? best.at, -(own?.tilt ?? best.tilt));
  const wrap = wrapOf(soupOf(both, matrix.clone().invert()));
  const grow = own?.grow ?? 0;
  return { matrix, wrap: { at: (a, l) => wrap.at(a, l) + grow } };
}

export interface BackLine {
  /** From the wrap's space (+y to the head, +z out of the back) to the torso's. */
  matrix: Matrix4;
  wrap: Wrap;
  /** Levels of the nape and of the root of the tail. */
  nape: number;
  tail: number;
  /** The back anchor of the species, as for gadgets. */
  anchor: { at: V3; tilt: number; scale: number };
  /** Without a body: a thing for its picture, with no straps in the air. */
  alone?: boolean;
}

function backOf(parts: CritterParts, neck: NeckLine): BackLine {
  const { torso, tail, fit } = parts;
  const matrix = frameOf([0, 0, 0], fit.back.tilt - Math.PI / 2);
  const inverse = matrix.clone().invert();
  const wrap = wrapOf(soupOf([{ geo: torso.geo }], inverse));
  const nape = new Vector3(0, 0, neck.wrap.at(Math.PI, 0))
    .applyMatrix4(neck.matrix)
    .applyMatrix4(inverse);
  // Without a tail, where the others have theirs.
  const at = tail?.at ?? TAIL;
  const root = new Vector3(
    0,
    at[1] - torso.at[1],
    at[2] - torso.at[2],
  ).applyMatrix4(inverse);
  return { matrix, wrap, nape: nape.y, tail: root.y, anchor: fit.back };
}

export interface FaceLine {
  /** Middle of the front of the right eye, in head space. */
  eye: V3;
  /** Half the width and height of an eye. */
  size: [number, number];
  /** How far the eyes look outward and up (radians). */
  turn: number;
  tilt: number;
  /** The skin round the head at the height of the eyes, from its centre. */
  round: Wrap;
  /** Moves the moustache from its usual place. */
  lip?: V3;
  /** Tip of the nose or beak. */
  nose: V3;
  /** The front of the head at a point, looking from the front. */
  front(x: number, y: number): number;
}

function faceOf(parts: CritterParts): FaceLine {
  const { eyes, head, fit } = parts;
  const p = eyes.geo.getAttribute("position");
  const n = eyes.geo.getAttribute("normal");
  const low = new Vector3(9, 9, 9);
  const high = low.clone().negate();
  const look = new Vector3();
  const v = new Vector3();
  const right: number[] = [];
  for (let i = 0; i < p.count; i++) {
    if (p.getX(i) <= 0) continue;
    right.push(i);
    v.fromBufferAttribute(p, i);
    low.min(v);
    high.max(v);
    look.add(v.fromBufferAttribute(n, i));
  }
  look.normalize();
  const mid = low.clone().add(high).multiplyScalar(0.5);
  let reach = 0;
  for (const i of right)
    reach = Math.max(reach, v.fromBufferAttribute(p, i).sub(mid).dot(look));
  const own = fit.face;
  const eye = mid
    .addScaledVector(look, reach)
    .add(new Vector3(...eyes.at))
    .add(new Vector3(...(own?.at ?? [0, 0, 0])));
  const soup = soupOf([{ geo: head.geo }], new Matrix4());
  const front = (x: number, y: number) => {
    let z = 0;
    for (let i = 0; i < soup.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = soup.subarray(
        i,
        i + 9,
      ) as unknown as number[] as [
        ...[number, number, number],
        ...[number, number, number],
        ...[number, number, number],
      ];
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-10) continue;
      const a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det;
      const b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
      if (a < 0 || b < 0 || a + b > 1) continue;
      z = Math.min(z, a * az + b * bz + (1 - a - b) * cz);
    }
    return z;
  };
  let nose: V3 = [0, 0, 0];
  for (let i = 0; i < soup.length; i += 3)
    if (Math.abs(soup[i] as number) < 0.03 && (soup[i + 2] as number) < nose[2])
      nose = [0, soup[i + 1] as number, soup[i + 2] as number];
  const size = own?.scale ?? 1;
  return {
    eye: [eye.x, eye.y, eye.z],
    size: [((high.x - low.x) / 2) * size, ((high.y - low.y) / 2) * size],
    turn: own?.turn ?? Math.atan2(look.x, -look.z),
    tilt: Math.asin(look.y),
    round: wrapOf(soup),
    nose,
    front,
    ...(own?.lip ? { lip: own.lip } : {}),
  };
}

export interface WearLines {
  neck: NeckLine;
  back: BackLine;
  face: FaceLine;
}

const cache = new Map<string, WearLines>();

/** The measures of a species, taken once. Its colour does not matter. */
export function linesFor(speciesId: string, parts: CritterParts): WearLines {
  let lines = cache.get(speciesId);
  if (!lines) {
    const neck = neckOf(parts);
    lines = { neck, back: backOf(parts, neck), face: faceOf(parts) };
    cache.set(speciesId, lines);
  }
  return lines;
}
