/**
 * The eight hats of the shop and four of the sticker album. Origin on top of a skull of radius 0.25 (centre at y = -0.2),
 * +y up, -z forward; critterModels.ts fits them to each head.
 */
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  LatheGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { hex } from "./palette";
import { ball, blend, fuse, place, rod, skin, sweep, type V3 } from "./sculpt";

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
const flat = (at: V3, r: V3, c: Color, detail = 2) =>
  bead([0, 0, 0], 1, c, detail)
    .scale(...r)
    .translate(...at);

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
      // Its round end stays above the brim, also where a brow leaves a gap.
      [0, 0.035, 0],
      [0, 0.12, 0.0],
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
        (t) => [0.15 * (1 - t) + 0.014, 0.15 * (1 - t) + 0.014],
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
  "winners-wreath": () => {
    const golds = [hex(0xffc62e), hex(0xffdf73), hex(0xf0a91c)];
    // Two branches from a bow at the back that nearly meet over the brow.
    const leaves = [-1, 1].flatMap((side) =>
      Array.from({ length: 9 }, (_, i) => {
        const a = side * (0.3 + (i / 8) * 2.5);
        return [-1, 1].map((row) =>
          place(
            flat([0, 0.036, 0], [0.024, 0.05, 0.011], golds[i % 3] as Color, 1)
              // Outward, then along the branch towards the brow.
              .rotateX(-0.5 * row - 0.15)
              .rotateZ(side * (0.95 - 0.12 * row))
              .rotateY(a),
            [-Math.sin(a) * 0.186, -0.045 + 0.016 * row, -Math.cos(a) * 0.186],
          ),
        );
      }).flat(),
    );
    const berries = Array.from({ length: 8 }, (_, i) => {
      const a = (i < 4 ? -1 : 1) * (0.62 + (i % 4) * 0.62);
      return bead(
        [-Math.sin(a) * 0.21, -0.045, -Math.cos(a) * 0.21],
        0.014,
        hex(0xe8483f),
        1,
      );
    });
    const red = hex(0xe8483f);
    const bow = [-1, 1].flatMap((side) => [
      bead([side * 0.042, -0.045, 0.205], [0.04, 0.026, 0.016], red, 2),
      sweep(
        [
          [side * 0.012, -0.05, 0.205],
          [side * 0.04, -0.1, 0.25],
          [side * 0.055, -0.16, 0.262],
        ],
        () => [0.018, 0.005],
        red,
        { rings: 8, segments: 6 },
      ),
    ]);
    return place(
      fuse(
        hoop(0.182, 0.011, -0.05, hex(0xc98a12)),
        ...leaves,
        ...berries,
        ...bow,
        bead([0, -0.045, 0.21], 0.02, hex(0xc93228), 1),
      ),
      [0, 0, 0],
      [0.1, 0, 0],
    );
  },
  "propeller-cap": () => {
    const cols = [hex(0xff4f5e), hex(0xffd23f), hex(0x37a9f5), hex(0x45c554)];
    // Eight wedges, each its own strip so that the colours meet sharply.
    const wedges = Array.from({ length: 8 }, (_, i) =>
      tint(
        new LatheGeometry(
          [
            [0.224, -0.075],
            [0.216, -0.02],
            [0.183, 0.045],
            [0.118, 0.092],
            [0.05, 0.111],
            [0, 0.114],
          ].map(([r, y]) => new Vector2(r, y)),
          4,
          (i / 8) * Math.PI * 2,
          Math.PI / 4,
        ),
        cols[i % 4] as Color,
      ),
    );
    const blades = [-1, 1].map((side) =>
      place(
        flat(
          [side * 0.085, 0, 0],
          [0.088, 0.009, 0.034],
          side < 0 ? (cols[0] as Color) : (cols[1] as Color),
          2,
        ).rotateX(side * 0.38),
        [0, 0.205, 0],
      ).rotateY(0.35),
    );
    return fuse(
      ...wedges,
      hoop(0.222, 0.016, -0.075, hex(0xffffff)),
      // The peak, over the eyes.
      flat([0, -0.075, -0.215], [0.17, 0.014, 0.12], cols[2] as Color, 3),
      sweep(
        [
          [0, 0.1, 0],
          [0, 0.15, 0],
          [0, 0.2, 0],
        ],
        () => [0.011, 0.011],
        hex(0xf2f2f7),
        { rings: 3, segments: 8 },
      ),
      bead([0, 0.114, 0], [0.034, 0.018, 0.034], hex(0xffffff), 1),
      ...blades,
      bead([0, 0.21, 0], 0.024, hex(0xffffff), 2),
    );
  },
  "heart-boppers": () => {
    const pink = hex(0xff5f9e);
    const band = sweep(
      [
        [-0.232, -0.16, 0],
        [-0.2, -0.03, 0],
        [0, 0.05, 0],
        [0.2, -0.03, 0],
        [0.232, -0.16, 0],
      ],
      () => [0.013, 0.022],
      hex(0xffffff),
      { rings: 18, segments: 8 },
    );
    const boppers = [-1, 1].flatMap((side) => {
      const foot: V3 = [side * 0.085, 0.032, 0];
      const top: V3 = [side * 0.155, 0.215, 0];
      const coil = Array.from({ length: 41 }, (_, i): V3 => {
        const t = i / 40;
        const a = t * Math.PI * 2 * 5;
        return [
          foot[0] + (top[0] - foot[0]) * t + Math.cos(a) * 0.016,
          foot[1] + (top[1] - foot[1]) * t,
          Math.sin(a) * 0.016,
        ];
      });
      const heart = skin(
        blend(
          0.012,
          rod([-0.03, 0.028, 0], [0, -0.034, 0], 0.036, 0.012),
          rod([0.03, 0.028, 0], [0, -0.034, 0], 0.036, 0.012),
        ),
        3,
        side < 0 ? pink : hex(0xff3d5a),
        [0, 0.01, 0],
      ).scale(1.15, 1.15, 0.8);
      return [
        sweep(coil, () => [0.0055, 0.0055], hex(0xffd23f), {
          rings: 60,
          segments: 5,
        }),
        place(heart, [side * 0.168, 0.255, 0], [0, 0, -side * 0.28]),
        bead([side * 0.085, 0.034, 0], [0.024, 0.014, 0.024], pink, 1),
      ];
    });
    return fuse(band, ...boppers);
  },
  "pancake-hat": () => {
    const top = hex(0xe9a94e);
    const side = hex(0xffe3a6);
    const cake = (y: number, r: number, dx: number, dz: number) =>
      place(
        turned(
          [
            [0, -0.021],
            [r - 0.03, -0.021],
            [r - 0.006, -0.014],
            [r, 0],
            [r - 0.006, 0.014],
            [r - 0.03, 0.021],
            [0, 0.021],
          ],
          (_x, h) => (Math.abs(h) > 0.017 ? top : side),
          28,
        ),
        [dx, y, dz],
      );
    const syrup = hex(0x9c4a16);
    const drips = [0.2, 1.25, 2.2, 3.3, 4.1, 5.2].map((a, i) => {
      const long = [0.075, 0.045, 0.06, 0.05, 0.08, 0.055][i] as number;
      const x = Math.sin(a);
      const z = -Math.cos(a);
      return sweep(
        [
          [x * 0.1, 0.133, z * 0.1],
          [x * 0.172, 0.134, z * 0.172],
          [x * 0.201, 0.108, z * 0.201],
          [x * 0.206, 0.108 - long, z * 0.206],
        ],
        (t) => [0.021 + 0.004 * t, 0.01],
        syrup,
        { rings: 12, segments: 7 },
      );
    });
    return place(
      fuse(
        cake(0.0, 0.215, 0, 0.004),
        cake(0.042, 0.206, 0.01, -0.006),
        cake(0.084, 0.21, -0.008, 0.004),
        cake(0.124, 0.194, 0.004, 0),
        // Syrup on top, running down in drips.
        turned(
          [
            [0.15, 0.141],
            [0.14, 0.151],
            [0, 0.153],
          ],
          syrup,
          28,
        ),
        ...drips,
        // A pat of butter and a strawberry.
        place(
          tint(new BoxGeometry(0.085, 0.032, 0.075), hex(0xfff09a)),
          [-0.035, 0.168, -0.03],
          [0, 0.5, 0],
        ),
        bead([0.055, 0.185, 0.02], [0.037, 0.044, 0.037], hex(0xf0394b), 2),
        ...[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return bead(
            [0.055 + Math.sin(a) * 0.02, 0.226, 0.02 + Math.cos(a) * 0.02],
            [0.015, 0.006, 0.015],
            hex(0x45b04a),
            0,
          );
        }),
      ),
      [0, -0.022, 0],
    );
  },
};

export const HAT_IDS: readonly string[] = Object.keys(HATS);

const cache = new Map<string, BufferGeometry>();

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
