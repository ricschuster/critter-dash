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
  PlaneGeometry,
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
const MUD = 0x8b5a2b;
const SAND = 0xe3cf94;
const EARTH = 0x8a6a45;

type Pt = readonly [number, number];

export function createTrackMeshes(path: TrackPath, _track: Track): Group {
  const group = new Group();
  const mats = new Map<string, MeshStandardMaterial>();
  const mat = (
    color: number,
    opts: { opacity?: number; side?: typeof DoubleSide } = {},
  ): MeshStandardMaterial => {
    const key = `${color}-${opts.opacity ?? 1}-${opts.side ?? 0}`;
    let m = mats.get(key);
    if (!m) {
      m = new MeshStandardMaterial({
        color,
        flatShading: true,
        transparent: opts.opacity !== undefined,
        opacity: opts.opacity ?? 1,
        depthWrite: opts.opacity === undefined,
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

  const add = (geo: BufferGeometry, color: number, y = 0, z = 0, x = 0) => {
    const m = new Mesh(geo, mat(color));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  /** Solid across the full ground width from a polygon in (z, y). */
  const slab = (poly: readonly Pt[], color: number): Mesh => {
    const shape = new Shape(poly.map(([z, y]) => new Vector2(-z, y)));
    const geo = new ExtrudeGeometry(shape, {
      depth: W,
      bevelEnabled: false,
      curveSegments: 1,
    });
    geo.rotateY(Math.PI / 2);
    geo.translate(-GROUND_HALF_WIDTH, 0, 0);
    return add(geo, color);
  };

  /** Ground top follows a polyline, down to the bottom. */
  const groundOver = (pts: readonly PathVertex[], color: number) =>
    slab(
      [
        ...pts.map((p): Pt => [p.z, p.y]),
        [at(pts, pts.length - 1).z, bottom],
        [at(pts, 0).z, bottom],
      ],
      color,
    );
  const level = (z0: number, z1: number, y: number): PathVertex[] => [
    { z: z0, y },
    { z: z1, y },
  ];

  // Aprons before the start and after the finish.
  groundOver(level(14, 0, 0), GRASS);
  groundOver(level(finalZ, finalZ - 40, finalY), GRASS);

  const lineSegments: PathVertex[][] = [level(0, 0, 0)];

  const water = (s: PathSection, color: number, opacity: number) => {
    // A box filling the basin, so the side view also shows the water.
    const geo = new BoxGeometry(W + 0.02, 1.0, s.zStart - s.zEnd);
    const m = new Mesh(geo, mat(color, { opacity }));
    m.position.set(0, s.yStart - 1.1, (s.zStart + s.zEnd) / 2);
    group.add(m);
  };

  for (const s of path.sections) {
    const { zStart, zEnd, yStart: y0 } = s;
    const X = zStart - zEnd;
    const L = s.length;
    switch (s.kind) {
      case "flat":
        groundOver(s.points, GRASS);
        lineSegments.push(s.points);
        break;
      case "hill":
        groundOver(s.points, 0xb4d86f);
        lineSegments.push(s.points);
        break;
      case "mud":
        groundOver(s.points, MUD);
        lineSegments.push(s.points);
        break;
      case "slide":
        groundOver(s.points, 0xf0c878);
        lineSegments.push(s.points);
        break;
      case "pool":
      case "river": {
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
          s.kind === "river" ? 0xb9a878 : SAND,
        );
        if (s.kind === "pool") {
          water(s, 0x4fc3f7, 0.72);
        } else {
          water(s, 0x1f6fa8, 0.8);
          // Flow stripes: a few pale streaks along the water surface.
          const stripe = new BoxGeometry(0.16, 0.02, 2.4);
          for (let i = 0; i < 14; i++) {
            const m = new Mesh(stripe, mat(0xcfefff));
            m.position.set(
              -TRACK_HALF + ((i * 5) % 11) * 0.9 + 0.3,
              y0 - 0.58,
              zStart - 2 - ((i + 0.5) / 14) * (X - 4),
            );
            group.add(m);
          }
        }
        break;
      }
      case "wall":
      case "tree":
      case "cliff": {
        groundOver(level(zStart, zEnd, y0), GRASS);
        const [a, b, c, e] = [0, 1, 2, 3].map((i) => at(s.points, i)) as [
          PathVertex,
          PathVertex,
          PathVertex,
          PathVertex,
        ];
        const block = (poly: readonly Pt[], color: number) => {
          slab(poly, color).castShadow = true;
        };
        if (s.kind === "tree") {
          // Trunk under the face and top, a green wedge for the back slope.
          block(
            [
              [a.z, a.y],
              [b.z, b.y],
              [c.z, c.y],
              [c.z, y0],
            ],
            0x7a4e2a,
          );
          block(
            [
              [c.z, y0],
              [c.z, c.y],
              [e.z, e.y],
            ],
            0x4fa84a,
          );
        } else {
          block(
            [
              [a.z, a.y],
              [b.z, b.y],
              [c.z, c.y],
              [e.z, e.y],
            ],
            s.kind === "wall" ? 0xd9a066 : 0x8d8d99,
          );
        }
        break;
      }
      case "gap": {
        const na = 0.12 * X;
        const nb = 0.88 * X;
        const d = (u: number, dy: number): Pt => [zStart - u, y0 + dy];
        slab(
          [
            d(0, 0),
            d(na, 0),
            d(na, -8),
            d(nb, -8),
            d(nb, 0),
            d(X, 0),
            [zEnd, bottom],
            [zStart, bottom],
          ],
          EARTH,
        );
        for (const [u0, u1] of [
          [0, na],
          [nb, X],
        ] as const) {
          add(
            new BoxGeometry(W, 0.1, u1 - u0),
            GRASS,
            y0 + 0.02,
            zStart - (u0 + u1) / 2,
          );
        }
        const floor = new PlaneGeometry(W, nb - na);
        floor.rotateX(-Math.PI / 2);
        add(floor, 0x1d1610, y0 - 7.98, zStart - (na + nb) / 2);
        // Lane lines stop at the chasm; carry them over the near and far lips.
        lineSegments.push(level(zStart, zStart - na, y0));
        lineSegments.push(level(zStart - nb, zEnd, y0));
        break;
      }
      case "updraft": {
        groundOver(level(zStart, zEnd, y0), GRASS);
        lineSegments.push(level(zStart, zEnd, y0));
        const h = 0.2 * L;
        const sheet = new PlaneGeometry(TRACK_HALF * 2, h);
        for (let i = 0; i < 5; i++) {
          const m = new Mesh(
            sheet,
            mat(0xffffff, { opacity: 0.16, side: DoubleSide }),
          );
          m.position.set(0, y0 + h / 2, zStart - X * (0.04 + i * 0.1));
          group.add(m);
        }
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
    if (sec && !["flat", "updraft", "slide"].includes(sec.kind)) continue;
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
