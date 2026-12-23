/**
 * The home meadow while a festival runs (docs/design/11_playtest_wishes.md, E):
 * its light, its plants and the decor. Things stand at the front corners and
 * far to the sides, and the string hangs behind all else, so that nothing
 * covers a habitat spot, the critter, its friends or the visitor.
 */
import {
  CatmullRomCurve3,
  Color,
  type Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three";
import type { FestivalId } from "../../core/season";
import { isCalm } from "../calm";
import { Clay, type V3 } from "../habitat/clay";
import { bucket, egg, gift, pumpkin, scallop, tulip } from "../habitat/festive";
import { createHabitatArt, Kit } from "../habitat/kit";
import { groundY } from "../habitat/layout";
import type { PropKind } from "../props";
import { THEMES, type Theme } from "../themes";
import { FESTIVE } from "./colours";
import {
  createFlakes,
  createHalos,
  type FlakeOptions,
  type Halo,
} from "./flakes";

/** The meadow's sky and light, and the plants of the islets far off. */
export function festiveMeadow(festival: FestivalId | null): Theme {
  const theme = THEMES.meadow;
  const big = (...kinds: PropKind[]) => ({ ...theme.props, big: kinds });
  switch (festival) {
    case null:
      return theme;
    case "winter":
      return {
        ...theme,
        sky: { top: 0x5aa6ec, mid: 0xaed9f8, horizon: 0xeef7ff, stars: false },
        sun: { color: 0xffeeda, intensity: 2.25 },
        hemi: { sky: 0xd3e6ff, ground: 0xd3e2f6, intensity: 1.6 },
        floor: { ...theme.floor, base: 0x3f9fd6, second: 0x74c2ea },
        ground: THEMES.snow.ground,
        props: big("pine", "pine"),
      };
    case "spring":
      return {
        ...theme,
        sky: { top: 0x4fb0f5, mid: 0xa9dcfb, horizon: 0xffeaf2, stars: false },
      };
    case "summer":
      return {
        ...theme,
        sky: { top: 0x168cf0, mid: 0x5ccdfb, horizon: 0xfff3d0, stars: false },
        floor: THEMES.beach.floor,
        ground: {
          ...theme.ground,
          rim: 0xfff0bd,
          layers: THEMES.beach.ground.layers,
        },
        props: big("palm", "palm"),
      };
    case "lantern":
      return {
        ...theme,
        sky: { top: 0x4a3f9c, mid: 0xc7749c, horizon: 0xffc27a, stars: false },
        fog: { near: 45, far: 260 },
        sun: { color: 0xffc48c, intensity: 2.35 },
        hemi: { sky: 0xd9b8f5, ground: 0xc99a62, intensity: 1.35 },
        floor: {
          kind: "sea",
          base: 0x5a62b8,
          second: 0x9a78c4,
          light: 0xffd9b0,
        },
        cloud: 0xffc4b0,
        ground: { ...theme.ground, a: 0x5fae48, b: 0x8cc452, rim: 0xe0c65c },
        props: big("maple", "mapleGold"),
      };
  }
}

/** What grows on the meadow instead of its usual plants. */
const PLANTS: Record<FestivalId, Partial<Record<PropKind, PropKind>>> = {
  winter: {
    tree: "pine",
    birch: "pine",
    mushroom: "mound",
    flowers: "mound",
  },
  spring: {},
  summer: { tree: "palm", birch: "palm" },
  lantern: {
    tree: "maple",
    birch: "mapleGold",
    flowers: "tuft",
  },
};

export const plantOf = (
  kind: PropKind,
  festival: FestivalId | null,
): PropKind => (festival && PLANTS[festival][kind]) || kind;

/** The two free places at the front, left and right of the critter's feet. */
export const FRONT = { left: [-1.3, 1.25], right: [1.22, 1.25] } as const;
/** Nothing there may be taller than this, or it covers the pond (metres). */
export const FRONT_HEIGHT = 0.62;
/** The larger thing, seen on wide screens only. */
export const SIDE = [3.2, -3.1] as const;

const on = (x: number, z: number, up = 0): V3 => [x, groundY(x, z) + up, z];
/** A place near one of the front ones. */
const by = (side: "left" | "right", dx = 0, dz = 0): V3 =>
  on(FRONT[side][0] + dx, FRONT[side][1] + dz);

/** A snowman with a scarf, about 1.75 high at size 1. */
function snowman(c: Clay, at: V3, size: number, turn: number): void {
  const one = new Clay()
    .ball([0, 0.46, 0], [0.56, 0.5, 0.54], 0xc9def5, 0xffffff)
    .ball([0, 1.13, 0], [0.42, 0.4, 0.4], 0xd6e8fa, 0xffffff)
    .ring([0, 0.85, 0], 0.3, 0.09, 0xe8364c, [Math.PI / 2, 0, 0])
    .box(
      [0.2, 0.68, 0.38],
      [0.15, 0.36, 0.07],
      0.03,
      0xe8364c,
      0xff5a68,
      [-0.35, 0.3, 0.1],
    )
    .cone([0, 1.13, 0.36], 0.065, 0.36, 0xff7a22, 0xffa04a, [
      Math.PI / 2 - 0.1,
      0,
      0,
    ])
    .post([0, 1.44, 0], 0.38, 0.38, 0.05, 0x2f3a58, 0x3f4c70)
    .post([0, 1.46, 0], 0.25, 0.27, 0.32, 0x2f3a58, 0x4a5a84)
    .post([0, 1.49, 0], 0.262, 0.265, 0.08, 0xe8364c);
  for (const s of [-1, 1]) {
    one
      .ball([s * 0.14, 1.22, 0.36], 0.045, 0x20233a)
      .ball([s * 0.14 + 0.013, 1.237, 0.396], 0.014, 0xffffff)
      .ball([s * 0.23, 1.09, 0.32], [0.05, 0.035, 0.03], 0xffa3b5)
      .tube(
        [
          [s * 0.46, 0.66, 0],
          [s * 0.72, 0.86, 0.05],
          [s * 0.86, 1.06, 0.05],
        ],
        [0.035, 0.022],
        0x7d4a2a,
      );
  }
  for (const [x, y] of [
    [-0.12, 1.02],
    [-0.045, 0.985],
    [0.045, 0.985],
    [0.12, 1.02],
  ] as const)
    one.ball([x, y, 0.385], 0.018, 0x20233a);
  for (const y of [0.42, 0.6])
    one.ball([0, y, 0.52 - (y - 0.46) * 0.2], 0.045, 0x20233a);
  c.add(one, at, size, turn);
  one.drop();
}

/** A striped cane with its hook to the left. */
function candyCane(c: Clay, at: V3, h: number, lean: number): void {
  const one = new Clay();
  const n = 13;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const straight = Math.min(1, u / 0.62);
    const a = Math.max(0, (u - 0.62) / 0.38) * Math.PI;
    one.ball(
      [-0.13 + 0.13 * Math.cos(a), straight * 0.78 + 0.13 * Math.sin(a), 0],
      0.066,
      i % 2 ? 0xffffff : 0xf0394f,
    );
  }
  c.add(one, at, h, [0, 0, lean]);
  one.drop();
}

const PARASOL = [0xff6f61, 0xffffff] as const;

/** A parasol, `h` high. */
function parasol(c: Clay, at: V3, h: number, lean: number): void {
  const one = new Clay().post([0, 0, 0], 0.022, 0.022, 0.98, 0xffffff);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const colour = PARASOL[i % 2] as number;
    one.ball(
      [Math.sin(a) * 0.25, 0.8, Math.cos(a) * 0.25],
      [0.145, 0.035, 0.29],
      colour,
      colour,
      [0.5, a, 0],
    );
  }
  one.ball([0, 0.95, 0], [0.09, 0.05, 0.09], 0xffd84a);
  c.add(one, at, h, [0.12, 0, lean]);
  one.drop();
}

/** A ball in six colours. */
function beachBall(c: Clay, at: V3, r: number): void {
  const one = new Clay().ball([0, 0, 0], 1, 0xffffff);
  const colours = [0xff5f6d, 0xffd23f, 0x22b8e0];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    // A bulging slice, proud of the white.
    one.ball(
      [Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09],
      [0.52, 0.985, 0.94],
      colours[i] as number,
      colours[i] as number,
      [0, a, 0],
    );
  }
  one.ball([0, 0.97, 0], [0.2, 0.06, 0.2], 0xffffff);
  c.add(one, [at[0], at[1] + r, at[2]], r, [0.45, 0.3, -0.35]);
  one.drop();
}

function decorate(k: Kit, festival: FestivalId): Halo[] {
  const { still, candle } = k;
  const { party } = FESTIVE[festival];
  const warm = ([x, y, z]: V3, r: number): Halo => ({
    x,
    y: y + r * 0.8,
    z: z + r * 0.4,
    r: r * 3.4,
    colour: 0xff9a3a,
  });
  switch (festival) {
    case "winter":
      snowman(still, by("left", -0.02), 0.35, 0.35);
      gift(still, by("right", 0.02, -0.05), 0.34, 0xf0394f, 0xffe08a, 0.3);
      gift(still, by("right", -0.3, 0.12), 0.22, 0x35b865, 0xffffff, -0.35);
      candyCane(still, by("right", 0.27, 0.08), 0.48, -0.15);
      snowman(still, on(...SIDE), 0.8, -0.25);
      gift(still, on(SIDE[0] + 0.75, SIDE[1] + 0.35), 0.45, 0x58b8f0, 0xffffff);
      return [];
    case "spring": {
      const eggs: [V3, number, number, number, number, number][] = [
        [by("left", 0, 0), 0.19, 0, 3, 4, 0.12],
        [by("left", 0.33, 0.14), 0.145, 1, 0, 2, -0.2],
        [by("left", -0.26, 0.22), 0.13, 4, 3, 1, 0.1],
        [by("right", 0, 0), 0.19, 3, 1, 0, -0.1],
        [by("right", -0.33, 0.12), 0.14, 2, 0, 3, 0.2],
        [on(-0.72, 1.85), 0.12, 0, 1, 2, 0.15],
        [on(-2.45, 0.35), 0.2, 2, 1, 0, 0.1],
        [on(2.5, -0.45), 0.2, 4, 1, 0, -0.12],
        [on(...SIDE), 0.52, 0, 1, 4, 0.08],
        [on(SIDE[0] + 0.8, SIDE[1] + 0.4), 0.34, 1, 0, 3, -0.14],
        [on(-3.4, -2.4), 0.42, 3, 1, 0, -0.1],
      ];
      for (const [at, r, base, band, dots, lean] of eggs)
        egg(
          still,
          at,
          r,
          party[base] as number,
          band === 1 ? 0xffffff : (party[band] as number),
          party[dots] as number,
          [0, 0, lean],
        );
      tulip(still, by("right", 0.27, 0.02), 0.42, 0xff7fb0);
      tulip(still, by("right", 0.16, -0.2), 0.5, 0xffc93a);
      tulip(still, by("left", -0.2, -0.12), 0.5, 0xff7fb0);
      return [];
    }
    case "summer":
      bucket(still, by("left", -0.08, 0.1), 0.36, 0x22b8e0);
      scallop(still, by("left", 0.26, 0.2), 0.22, 0xff8fa8, -0.3);
      parasol(still, by("left", 0.06, -0.12), FRONT_HEIGHT, 0.12);
      beachBall(still, by("right"), 0.25);
      scallop(still, by("right", -0.36, 0.2), 0.17, 0xffb46a, 0.3);
      parasol(still, on(...SIDE), 1.75, -0.1);
      beachBall(still, on(SIDE[0] + 0.7, SIDE[1] + 0.9), 0.36);
      return [];
    case "lantern": {
      const lit: [V3, number, number, boolean][] = [
        [by("left", -0.02), 0.29, 0.35, false],
        [by("left", 0.34, 0.2), 0.14, 0.2, true],
        [by("right", 0.02), 0.27, -0.35, true],
        [by("right", -0.33, 0.16), 0.15, -0.2, false],
        [on(...SIDE), 0.62, -0.3, false],
        [on(SIDE[0] - 0.35, SIDE[1] + 0.95), 0.3, 0, true],
        [on(-3.3, -2.2), 0.5, 0.35, false],
      ];
      for (const [at, r, turn, wink] of lit)
        pumpkin(still, candle, at, r, turn, wink);
      return lit.map(([at, r]) => warm(at, r));
    }
  }
}

/** Behind the sky spot, from post to post: x, height and z. */
const LINE: readonly V3[] = [
  [-3.5, 2.85, -8],
  [-1.75, 2.35, -10.1],
  [0, 2.72, -10.4],
  [1.75, 2.35, -10.1],
  [3.5, 2.85, -8],
];

function string(k: Kit, festival: FestivalId): void {
  const { post } = FESTIVE[festival];
  k.still.tube([...LINE], 0.022, 0x6a5a5a, 0x6a5a5a, 40);
  for (const [x, y, z] of [LINE[0], LINE.at(-1)] as V3[]) {
    const low = groundY(x, z);
    const n = 6;
    const h = (y - low) / n;
    for (let i = 0; i < n; i++)
      k.still.post([x, low + i * h, z], 0.08, 0.08, h, i % 2 ? 0xffffff : post);
    k.still.ball([x, y + 0.08, z], 0.15, 0xffd23f, 0xfff0a0);
  }
}

/** What hangs on the string: its top at 0, coloured later. */
function hanging(festival: FestivalId): {
  clay: Clay;
  n: number;
  own: boolean;
} {
  const c = new Clay();
  switch (festival) {
    case "winter":
      c.ball([0, -0.16, 0], [0.11, 0.155, 0.11], 0xffffff);
      return { clay: c, n: 27, own: false };
    case "spring":
      c.ball([0, -0.2, 0], [0.125, 0.165, 0.125], 0xffffff)
        .ring([0, -0.2, 0], 0.122, 0.022, 0xffffff, [Math.PI / 2, 0, 0])
        .box([0, -0.02, 0], [0.012, 0.06, 0.012], 0.005, 0xffffff);
      return { clay: c, n: 21, own: false };
    case "summer":
      c.put(
        new Clay().cone([0, 0, 0], 0.17, 0.36, 0xffffff).build(),
        [0, 0, 0],
        0xffffff,
        0xffffff,
        [Math.PI, 0, 0],
        [1, 1, 0.12],
      );
      return { clay: c, n: 23, own: false };
    case "lantern":
      // A paper bat with a smile, not a sharp tooth in sight.
      c.ball([0, -0.24, 0], [0.12, 0.13, 0.05], 0x4a3480, 0x6a4cb0)
        .cone([-0.07, -0.16, 0], 0.045, 0.11, 0x4a3480, 0x6a4cb0)
        .cone([0.07, -0.16, 0], 0.045, 0.11, 0x4a3480, 0x6a4cb0)
        .box([0, -0.07, 0], [0.012, 0.14, 0.012], 0.005, 0x6a5a5a);
      for (const s of [-1, 1])
        c.ball([s * 0.2, -0.21, 0], [0.13, 0.085, 0.022], 0x4a3480, 0x6a4cb0, [
          0,
          0,
          s * 0.35,
        ])
          .ball([s * 0.32, -0.21, 0], [0.09, 0.055, 0.02], 0x4a3480, 0x6a4cb0, [
            0,
            0,
            -s * 0.25,
          ])
          .ball([s * 0.045, -0.22, 0.045], 0.032, 0xffffff)
          .ball([s * 0.043, -0.222, 0.073], 0.015, 0x1a1030)
          .ball([s * 0.075, -0.27, 0.042], [0.018, 0.012, 0.01], 0xff9ab0);
      return { clay: c, n: 11, own: true };
  }
}

const AIR: Partial<Record<FestivalId, FlakeOptions>> = {
  winter: { kind: "snow", count: 230, box: [13, 8, 14], size: [0.05, 0.12] },
  spring: { kind: "petals", count: 60, box: [12, 7, 13], size: [0.11, 0.18] },
};
/** All behind the critter's face but for a few, which are small. */
const AIR_CENTRE = { x: 0, y: 2.6, z: -4.4 };

export interface HomeDecor {
  readonly object: Group;
  update(time: number, dt: number): void;
  dispose(): void;
}

export function createHomeDecor(festival: FestivalId): HomeDecor {
  const art = createHabitatArt();
  const kit = new Kit(art);
  const halos = decorate(kit, festival);
  string(kit, festival);
  kit.finish();
  const object = kit.root;

  const { clay, n, own } = hanging(festival);
  const shape = clay.build();
  const material =
    festival === "winter"
      ? new MeshBasicMaterial({ vertexColors: true })
      : new MeshLambertMaterial({ vertexColors: true, side: 2 });
  const hung = new InstancedMesh(shape, material, n);
  hung.frustumCulled = false;
  const curve = new CatmullRomCurve3(LINE.map((at) => new Vector3(...at)));
  const spots = Array.from({ length: n }, (_, i) =>
    curve.getPointAt((i + 1) / (n + 1)),
  );
  const { party } = FESTIVE[festival];
  const colours = party.map((c) => new Color(c));
  const c = new Color();
  const paint = (time: number, calm: boolean) => {
    for (let i = 0; i < n; i++) {
      c.copy(colours[i % colours.length] as Color);
      if (own) c.set(0xffffff);
      // Each bulb rests for a moment when its turn comes.
      if (
        festival === "winter" &&
        !calm &&
        (i + Math.floor(time * 1.6)) % 3 === 0
      )
        c.multiplyScalar(0.55);
      hung.setColorAt(i, c);
    }
    if (hung.instanceColor) hung.instanceColor.needsUpdate = true;
  };
  paint(0, true);
  const m = new Matrix4();
  const q = new Quaternion();
  const axis = new Vector3(0, 0, 1);
  const one = new Vector3(1, 1, 1);
  const swing = (time: number) => {
    spots.forEach((at, i) => {
      const wide = festival === "winter" ? 0.06 : 0.17;
      q.setFromAxisAngle(axis, wide * Math.sin(time * 1.7 + i * 0.9));
      m.compose(at, q, one);
      hung.setMatrixAt(i, m);
    });
    hung.instanceMatrix.needsUpdate = true;
  };
  swing(0);
  object.add(hung);

  const shining = halos.length ? createHalos(halos) : null;
  if (shining) object.add(shining.object);
  const air = AIR[festival];
  const flakes = air ? createFlakes(air) : null;
  if (flakes) object.add(flakes.object);

  let step = -1;
  return {
    object,
    update(time, dt) {
      const calm = isCalm();
      art.update(time);
      flakes?.update(dt, AIR_CENTRE, calm);
      swing(calm ? 0 : time);
      const now = calm ? 0 : Math.floor(time * 1.6) + 1;
      if (now !== step) {
        step = now;
        paint(time, calm);
      }
      if (festival === "lantern")
        shining?.setStrength(calm ? 0.85 : 0.82 + 0.1 * Math.sin(time * 6.1));
    },
    dispose() {
      flakes?.dispose();
      shining?.dispose();
      shape.dispose();
      material.dispose();
      hung.dispose();
      kit.dispose();
      art.dispose();
    },
  };
}
