/**
 * The eight hats. Origin on top of a skull of radius 0.25 (centre at y = -0.2),
 * +y up, -z forward; critterModels.ts fits them to each head.
 */
import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  LatheGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { hex } from "./palette";
import { ball, blend, fuse, place, skin, sweep, type V3 } from "./sculpt";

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

const pompom = (at: V3, r: number, c: Color) =>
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

const HATS: Record<string, () => BufferGeometry> = {
  "party-hat": () => {
    const cols = [hex(0xff5fa2), hex(0xffe14d), hex(0x3ec9f0)];
    const bands = Array.from({ length: 6 }, (_, i) => {
      const r = (k: number) => 0.125 * (1 - k / 6.4);
      const y = (k: number) => -0.03 + k * 0.05;
      return turned(
        [
          [r(i), y(i)],
          [r(i + 1), y(i + 1)],
        ],
        cols[i % 3] as Color,
      );
    });
    return place(
      fuse(
        ...bands,
        hoop(0.125, 0.013, -0.03, hex(0xffffff)),
        pompom([0, 0.29, 0], 0.045, hex(0xffffff)),
      ),
      [0.02, 0, 0],
      [0, 0, -0.14],
    );
  },
  "flower-crown": () => {
    const petals = [hex(0xff7fb0), hex(0xffffff), hex(0xffc53d), hex(0xb68cff)];
    const flowers = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const c = petals[i % 4] as Color;
      const g = fuse(
        ...Array.from({ length: 5 }, (_, j) => {
          const b = (j / 5) * Math.PI * 2;
          return bead(
            [Math.sin(b) * 0.032, Math.cos(b) * 0.032, 0],
            [0.026, 0.026, 0.013],
            c,
            0,
          );
        }),
        bead(
          [0, 0, -0.01],
          0.016,
          i % 4 === 2 ? hex(0xff7a3c) : hex(0xffcf3d),
          1,
        ),
      );
      return place(g.rotateX(0.55).rotateY(a), [
        -Math.sin(a) * 0.188,
        -0.035,
        -Math.cos(a) * 0.188,
      ]);
    });
    return place(
      fuse(hoop(0.18, 0.018, -0.05, hex(0x4fae4a)), ...flowers),
      [0, 0, 0],
      [0.06, 0, 0],
    );
  },
  beanie: () => {
    const a = hex(0x2fb6a8);
    const b = hex(0xffd35c);
    const dome = turned(
      [
        [0.222, -0.085],
        [0.215, -0.03],
        [0.18, 0.045],
        [0.115, 0.095],
        [0.05, 0.115],
        [0, 0.118],
      ],
      a,
    );
    return fuse(
      dome,
      hoop(0.219, 0.014, -0.02, b),
      hoop(0.219, 0.036, -0.085, hex(0xfff4dc)),
      pompom([0, 0.15, 0], 0.062, b),
    );
  },
  "straw-hat": () => {
    const straw = hex(0xf4cf73);
    const weave = hex(0xe3b550);
    return place(
      fuse(
        turned(
          [
            [0.34, -0.055],
            [0.335, -0.035],
            [0.27, -0.03],
            [0.19, -0.02],
          ],
          straw,
        ),
        hoop(0.336, 0.011, -0.047, weave),
        hoop(0.255, 0.006, -0.027, weave),
        turned(
          [
            [0.175, -0.03],
            [0.17, 0.06],
            [0.145, 0.105],
            [0.08, 0.122],
            [0, 0.125],
          ],
          straw,
        ),
        turned(
          [
            [0.184, -0.022],
            [0.182, 0.028],
          ],
          hex(0xe8483f),
        ),
        // A daisy in the band.
        ...Array.from({ length: 6 }, (_, j) => {
          const b = (j / 6) * Math.PI * 2;
          return bead(
            [0.09 + Math.sin(b) * 0.027, 0.015 + Math.cos(b) * 0.027, -0.17],
            [0.02, 0.02, 0.011],
            hex(0xffffff),
            0,
          );
        }),
        bead([0.09, 0.015, -0.179], 0.014, hex(0xffb52e), 1),
      ),
      [0, 0, 0],
      [0.08, 0, 0],
    );
  },
  headphones: () => {
    const shell = hex(0x7a5cff);
    const band = sweep(
      [
        [-0.262, -0.18, 0.02],
        [-0.225, -0.02, 0.02],
        [0, 0.055, 0.02],
        [0.225, -0.02, 0.02],
        [0.262, -0.18, 0.02],
      ],
      () => [0.017, 0.03],
      shell,
      { rings: 18, segments: 10 },
    );
    const cups = [-1, 1].flatMap((s) => [
      bead([s * 0.262, -0.2, 0.01], [0.034, 0.082, 0.082], hex(0x2f2a4a), 2),
      bead([s * 0.288, -0.2, 0.01], [0.03, 0.066, 0.066], shell, 2),
      bead([s * 0.31, -0.2, 0.01], [0.014, 0.034, 0.034], hex(0x5ff0d0), 1),
    ]);
    return fuse(band, ...cups);
  },
  "pirate-hat": () => {
    const felt = hex(0x2e2b45);
    const gold = hex(0xffc93c);
    const segs = 40;
    // The brim folds up high at the front and back and dips at the sides.
    const rise = (a: number) => 0.045 + 0.15 * Math.sin(a) ** 2;
    const reach = (a: number) => 0.31 - 0.11 * Math.sin(a) ** 2;
    const brim = turned(
      [
        [0.15, 0],
        [0.6, 0],
        [1, 0],
      ],
      felt,
      segs,
    );
    const p = brim.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const t = (r - 0.15) / 0.85;
      const d = 0.17 + (reach(a) - 0.17) * Math.min(1, t * 1.6);
      p.setXYZ(i, Math.cos(a) * d, -0.045 + rise(a) * t, Math.sin(a) * d);
    }
    brim.computeVertexNormals();
    const loop = Array.from({ length: 25 }, (_, i): V3 => {
      const a = (i / 24) * Math.PI * 2;
      return [Math.cos(a) * reach(a), -0.045 + rise(a), Math.sin(a) * reach(a)];
    });
    const paw = [
      bead([0, 0.045, -0.207], [0.034, 0.028, 0.012], hex(0xffffff), 2),
      ...[-1, -0.35, 0.35, 1].map((i) =>
        bead(
          [i * 0.037, 0.09 - Math.abs(i) * 0.014, -0.21],
          [0.013, 0.016, 0.01],
          hex(0xffffff),
          1,
        ),
      ),
    ];
    return fuse(
      brim,
      turned(
        [
          [0.185, -0.04],
          [0.175, 0.04],
          [0.12, 0.1],
          [0, 0.12],
        ],
        felt,
      ),
      sweep(loop, () => [0.013, 0.013], gold, { rings: 32, segments: 5 }),
      ...paw,
    );
  },
  "wizard-hat": () => {
    const cloth = hex(0x4b3fc4);
    const star = hex(0xffdf5a);
    const cone: V3[] = [
      [0, -0.04, 0],
      [0, 0.1, 0.0],
      [0.01, 0.22, 0.025],
      [0.045, 0.32, 0.075],
      [0.1, 0.36, 0.12],
    ];
    const spots: V3[] = [
      [-0.05, 0.06, -0.137],
      [0.075, 0.12, -0.085],
      [-0.03, 0.2, -0.062],
      [0.12, 0.05, 0.075],
      [-0.11, 0.07, 0.07],
      [0.0, 0.15, 0.13],
    ];
    return fuse(
      turned(
        [
          [0.315, -0.075],
          [0.305, -0.055],
          [0.22, -0.035],
          [0.14, -0.03],
        ],
        cloth,
      ),
      hoop(0.311, 0.011, -0.067, star),
      sweep(
        cone,
        (t) => [0.158 * (1 - t) + 0.014, 0.158 * (1 - t) + 0.014],
        cloth,
        {
          rings: 14,
          segments: 20,
        },
      ),
      hoop(0.152, 0.016, -0.015, star),
      ...spots.map((s) => bead(s, 0.019, star, 1)),
      bead([0.108, 0.365, 0.126], 0.026, star, 2),
    );
  },
  crown: () => {
    const gold = hex(0xffc62e);
    const segs = 40;
    const band = turned(
      [
        [0.172, -0.06],
        [0.178, 0],
        [0.196, 1],
      ],
      gold,
      segs,
    );
    const p = band.getAttribute("position");
    const peak = (a: number) =>
      0.03 +
      0.095 * (1 - Math.abs((((a / (Math.PI * 2)) * 5 + 10.25) % 1) - 0.5) * 2);
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > 0.5) p.setY(i, peak(Math.atan2(p.getZ(i), p.getX(i))));
    band.computeVertexNormals();
    const gems = [hex(0xff4f6d), hex(0x35c4ff), hex(0x55dd7a)];
    const tops = Array.from({ length: 5 }, (_, i) => {
      // Peaks sit where the wave above is highest.
      const a = ((i + 0.25) / 5) * Math.PI * 2;
      return bead(
        [Math.cos(a) * 0.194, 0.135, Math.sin(a) * 0.194],
        0.021,
        hex(0xfff0a8),
      );
    });
    const jewels = Array.from({ length: 10 }, (_, i) => {
      const a = ((i + 0.5) / 10) * Math.PI * 2;
      return bead(
        [Math.cos(a) * 0.181, -0.015, Math.sin(a) * 0.181],
        0.017,
        gems[i % 3] as Color,
        1,
      );
    });
    return fuse(
      band,
      hoop(0.175, 0.016, -0.055, hex(0xffdc6b)),
      ...tops,
      ...jewels,
    );
  },
};

export const HAT_IDS: readonly string[] = Object.keys(HATS);

const cache = new Map<string, BufferGeometry>();

export const builtHats = (): BufferGeometry[] => [...cache.values()];

/** Shared geometry for a hat, or null for an unknown id. */
export function hatGeometry(id: string): BufferGeometry | null {
  let g = cache.get(id);
  if (!g) {
    const make = HATS[id];
    if (!make) return null;
    g = make();
    cache.set(id, g);
  }
  return g;
}
