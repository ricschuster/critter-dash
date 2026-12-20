import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  Vector2,
} from "three";
import type { Track } from "../core/types";
import {
  at,
  LANE_COUNT,
  LANE_WIDTH,
  type PathSection,
  type PathVertex,
  type TrackPath,
} from "./trackPath";

/** Half width of the ground: six lanes plus a wide margin each side. */
export const GROUND_HALF_WIDTH = 14;
const W = GROUND_HALF_WIDTH * 2;
const TRACK_HALF = (LANE_COUNT * LANE_WIDTH) / 2;

const GRASS = 0xc8e08a;
const SAND = 0xe3cf94;

/** Baseline height above the start ground that counts as a raised block. */
const RAISED_MIN = 0.3;
/** Thickness of the top layer on a raised block. */
const CAP = 0.3;

type Pt = readonly [number, number];
interface Raised {
  body: number;
  cap: number;
}

export function createTrackMeshes(path: TrackPath, _track: Track): Group {
  const group = new Group();
  const mats = new Map<string, MeshStandardMaterial>();
  const mat = (
    color: number,
    opts: {
      opacity?: number;
      side?: typeof DoubleSide;
      lit?: boolean;
    } = {},
  ): MeshStandardMaterial => {
    const key = `${color}-${opts.opacity ?? 1}-${opts.side ?? 0}-${opts.lit ?? 0}`;
    let m = mats.get(key);
    if (!m) {
      m = new MeshStandardMaterial({
        color,
        flatShading: true,
        transparent: opts.opacity !== undefined,
        opacity: opts.opacity ?? 1,
        depthWrite: opts.opacity === undefined,
        // Block sides: a self-lit tint so shaded faces still read as earth.
        ...(opts.lit ? { emissive: color, emissiveIntensity: 0.5 } : {}),
        ...(opts.side !== undefined ? { side: opts.side } : {}),
      });
      mats.set(key, m);
    }
    return m;
  };

  const lastSection = at(path.sections, path.sections.length - 1);
  const finalZ = lastSection.zEnd;
  const finalY = path.baselineAt(finalZ - 1);
  let minY = 0;
  for (const p of path.points) minY = Math.min(minY, p.y);
  const bottom = minY - 40;

  const add = (
    geo: BufferGeometry,
    color: number,
    y = 0,
    z = 0,
    x = 0,
    lit = false,
  ) => {
    const m = new Mesh(geo, mat(color, { lit }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  /** Solid across the full ground width from a polygon in (z, y). */
  const slab = (
    poly: readonly Pt[],
    color: number,
    extra = 0,
    lit = false,
  ): Mesh => {
    const shape = new Shape(poly.map(([z, y]) => new Vector2(-z, y)));
    const geo = new ExtrudeGeometry(shape, {
      depth: W + extra,
      bevelEnabled: false,
      curveSegments: 1,
    });
    geo.rotateY(Math.PI / 2);
    geo.translate(-GROUND_HALF_WIDTH - extra / 2, 0, 0);
    return add(geo, color, 0, 0, 0, lit);
  };

  // Every climb leaves the same abstract raised block under the rest of the track.
  const BLOCK: Raised = { body: 0xd9a066, cap: GRASS };
  const styles: (Raised | undefined)[] = [];
  let cur: Raised | undefined;
  for (const sec of path.sections) {
    // A glide's ground is level at its end baseline.
    const h = sec.kind === "glide" ? sec.yEnd : sec.yStart;
    styles.push(h > RAISED_MIN ? cur : undefined);
    if (sec.kind === "climb") cur = BLOCK;
  }
  const lastEnd = at(path.sections, path.sections.length - 1).yEnd;
  let style: Raised | undefined = lastEnd > RAISED_MIN ? cur : undefined;

  /**
   * Ground top follows a polyline, down to the bottom. Above the start
   * ground it is the raised block of the climb: body colour with a cap.
   */
  const groundOver = (pts: readonly PathVertex[], color: number) => {
    const low = Math.min(...pts.map((p) => p.y));
    const bottomPts: Pt[] = [
      [at(pts, pts.length - 1).z, bottom],
      [at(pts, 0).z, bottom],
    ];
    if (!style || low < RAISED_MIN) {
      return slab([...pts.map((p): Pt => [p.z, p.y]), ...bottomPts], color);
    }
    slab(
      [...pts.map((p): Pt => [p.z, p.y]), ...bottomPts],
      style.body,
      0,
      true,
    );
    // The cap stands 1 cm proud of the body so the two tops do not z-fight.
    const cap = [
      ...pts.map((p): Pt => [p.z, p.y + 0.01]),
      ...[...pts].reverse().map((p): Pt => [p.z, p.y - CAP]),
    ];
    return slab(cap, color === GRASS ? style.cap : color, 0.04);
  };
  const level = (z0: number, z1: number, y: number): PathVertex[] => [
    { z: z0, y },
    { z: z1, y },
  ];

  // Aprons before the start and after the finish.
  groundOver(level(14, 0, 0), GRASS);
  groundOver(level(finalZ, finalZ - 40, finalY), GRASS);
  style = undefined;

  const lineSegments: PathVertex[][] = [level(0, 0, 0)];

  const water = (s: PathSection, color: number, opacity: number) => {
    // A box filling the basin, so the side view also shows the water.
    const geo = new BoxGeometry(W + 0.02, 1.0, s.zStart - s.zEnd);
    const m = new Mesh(geo, mat(color, { opacity }));
    m.position.set(0, s.yStart - 1.1, (s.zStart + s.zEnd) / 2);
    group.add(m);
  };

  for (const s of path.sections) {
    style = styles[s.index];
    const { zStart, zEnd, yStart: y0 } = s;
    const X = zStart - zEnd;
    switch (s.kind) {
      case "run":
        groundOver(s.points, GRASS);
        lineSegments.push(s.points);
        break;
      case "glide": {
        // The ground drops away at the edge (the previous block's side) and
        // stays level at the end baseline; the critter flies above it.
        const flat = level(zStart, zEnd, s.yEnd);
        groundOver(flat, GRASS);
        lineSegments.push(flat);
        break;
      }
      case "swim": {
        const d = (u: number, dy: number): Pt => [zStart - u, y0 + dy];
        slab(
          [
            d(0, 0),
            d(0.8, -0.6),
            d(2.4, -1.6),
            d(X - 2.4, -1.6),
            d(X - 0.8, -0.6),
            d(X, 0),
            [zEnd, bottom],
            [zStart, bottom],
          ],
          SAND,
        );
        water(s, 0x4fc3f7, 0.72);
        break;
      }
      case "climb": {
        // The face meets the raised level: a solid block from the ground up.
        const top = s.yEnd;
        slab(
          [
            [zStart, top],
            [zEnd, top],
            [zEnd, bottom],
            [zStart, bottom],
          ],
          BLOCK.body,
          0,
          true,
        ).castShadow = true;
        slab(
          [
            [zStart, top],
            [zEnd, top],
            [zEnd, top - CAP],
            [zStart, top - CAP],
          ],
          BLOCK.cap,
          0.04,
        );
        lineSegments.push(level(zStart, zEnd, top));
        break;
      }
    }
  }

  // Lane lines, flat ribbons following the ground.
  const pos: number[] = [];
  const lineW = 0.07;
  for (let i = 0; i <= LANE_COUNT; i++) {
    const x = (i - LANE_COUNT / 2) * LANE_WIDTH;
    for (const pts of lineSegments) {
      for (let k = 1; k < pts.length; k++) {
        const a = at(pts, k - 1);
        const b = at(pts, k);
        const x0 = x - lineW / 2;
        const x1 = x + lineW / 2;
        const ya = a.y + 0.03;
        const yb = b.y + 0.03;
        pos.push(x0, ya, a.z, x1, ya, a.z, x0, yb, b.z);
        pos.push(x1, ya, a.z, x1, yb, b.z, x0, yb, b.z);
      }
    }
  }
  const lines = new BufferGeometry();
  lines.setAttribute("position", new Float32BufferAttribute(pos, 3));
  lines.computeVertexNormals();
  const lineMesh = new Mesh(lines, mat(0xffffff, { side: DoubleSide }));
  lineMesh.receiveShadow = true;
  group.add(lineMesh);

  // Start line and finish line with a simple arch.
  add(new BoxGeometry(TRACK_HALF * 2, 0.02, 0.35), 0xffffff, 0.04, 0);
  add(
    new BoxGeometry(TRACK_HALF * 2, 0.02, 0.6),
    0xffffff,
    finalY + 0.04,
    finalZ,
  );
  for (const sx of [-1, 1]) {
    const post = add(
      new BoxGeometry(0.35, 4, 0.35),
      0xff5a5f,
      finalY + 2,
      finalZ,
      sx * (TRACK_HALF + 0.5),
    );
    post.castShadow = true;
  }
  const beam = add(
    new BoxGeometry(TRACK_HALF * 2 + 1.4, 0.6, 0.4),
    0xff5a5f,
    finalY + 4,
    finalZ,
  );
  beam.castShadow = true;
  add(new BoxGeometry(TRACK_HALF * 2, 0.4, 0.42), 0xffffff, finalY + 4, finalZ);

  // Cheap props well off the track sides.
  const trunk = new CylinderGeometry(0.25, 0.35, 1.4, 6);
  const canopy = new IcosahedronGeometry(1.4, 0);
  const rock = new IcosahedronGeometry(0.7, 0);
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let z = 6, n = 0; z > finalZ - 30; z -= 9 + rnd() * 6, n++) {
    const sec = path.sections.find((s) => z <= s.zStart && z >= s.zEnd);
    if (sec && !["run", "glide"].includes(sec.kind)) continue;
    const x = (n % 2 === 0 ? -1 : 1) * (TRACK_HALF + 4 + rnd() * 4);
    const y = z > 0 ? 0 : z < finalZ ? finalY : path.baselineAt(z);
    if (rnd() < 0.65) {
      const t = new Mesh(trunk, mat(0x7a4e2a));
      t.position.set(x, y + 0.7, z);
      const c = new Mesh(canopy, mat(0x4fa84a));
      const k = 0.8 + rnd() * 0.6;
      c.scale.set(k, k, k);
      c.position.set(x, y + 1.9 * k + 0.3, z);
      t.castShadow = c.castShadow = true;
      group.add(t, c);
    } else {
      const r = new Mesh(rock, mat(0x9a9aa6));
      const k = 0.7 + rnd() * 0.8;
      r.scale.set(k * 1.3, k * 0.8, k);
      r.position.set(x, y + 0.3, z);
      r.castShadow = true;
      group.add(r);
    }
  }

  return group;
}
