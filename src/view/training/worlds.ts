/**
 * The look of a training run in the world of a cup. Sky, light, ground, water
 * and scenery come from the race themes; this adds what only training has:
 * foliage, bark, the things in the way and the ball that rolls. All four
 * settings paint with the same few colours, so a new world is one entry here.
 */
import type { SpecialRun } from "../../core/training";
import type { ThemeId } from "../../core/types";
import type { Paint, Tint } from "../paint";
import { mix, SHAPES } from "../paint";
import type { PropKind } from "../props";
import { golden, moonlit, THEMES, type Theme } from "../themes";

/** Dark and light end of a shape. */
export type Shade = readonly [number, number];

export type RollerKind =
  | "pinecone"
  | "straw"
  | "beachball"
  | "coconut"
  | "pumpkin"
  | "tumbleweed"
  | "snowball"
  | "moon";

export interface WorldLook {
  theme: Theme;
  /** Garlands, twigs and crowns; the second is the sunny side, higher up. */
  leaf: Shade;
  leafHigh: Shade;
  /** The giant trunk, from its cracks to its lit bark, and all posts. */
  bark: readonly [number, number, number];
  /** Logs in the way, and their cut ends. */
  wood: Shade;
  cut: number;
  /** Round bushes in the way, with blooms. */
  shrub: Shade;
  bloom: Shade;
  /** Rocks in the water. */
  rock: Shade;
  /** Lies on top of rocks and logs: moss, sand or snow. */
  cap: Shade;
  /** Hop pads; never the colour of the ground. */
  pad: Shade;
  /** Treetops far below a flyer, three kinds, and the ground between them. */
  canopy: readonly [Shade, Shade, Shade];
  floor: Shade;
  /** The tall treetops and the grumpy clouds in a flyer's way. */
  tower: Shade;
  storm: Shade;
  /** Tall trees beside a trail, and what stands between and before them. */
  trees: readonly PropKind[];
  mid: readonly PropKind[];
  small: readonly PropKind[];
  /** What rolls down a trail, and down a trunk. */
  roller: RollerKind;
  climbRoller: RollerKind;
  /** Little things on a log. */
  topper: "mushrooms" | "starfish" | "cactus" | "snow" | "glow" | "acorns";
}

type Colours = Omit<WorldLook, "theme">;

const RED_TOWER: Shade = [0xc22a1c, 0xff8a3c];
const GREY_STORM: Shade = [0x3f3c6e, 0x7d78b8];
const BLUE_PAD: Shade = [0x1257b0, 0x2a86f0];

const WORLDS: Record<ThemeId, Colours> = {
  meadow: {
    leaf: [0x2f9a3a, 0x9ae650],
    leafHigh: [0x5cb63c, 0xcdf26a],
    bark: [0x6d3d22, 0x9a5c34, 0xd9a468],
    wood: [0x7a3f22, 0xa9623a],
    cut: 0xffdca0,
    shrub: [0x1c7a4e, 0x3fb257],
    bloom: [0xff4f8b, 0xff9cc0],
    rock: [0x5c6391, 0xb9c0de],
    cap: [0x4fa045, 0x9be04f],
    pad: BLUE_PAD,
    canopy: [
      [0x1f7f3a, 0x6fcf45],
      [0x4a9f35, 0xb4e650],
      [0x14694a, 0x58c088],
    ],
    floor: [0x2f8a3c, 0x4fae3e],
    tower: RED_TOWER,
    storm: GREY_STORM,
    trees: ["tree", "birch", "tree"],
    mid: ["bush", "rock", "mushroom"],
    small: ["flowers", "tuft", "flowers"],
    roller: "straw",
    climbRoller: "pinecone",
    topper: "mushrooms",
  },
  beach: {
    leaf: [0x1f9a5a, 0x8fe06a],
    leafHigh: [0x35b56a, 0xc4f07a],
    bark: [0x8a5a36, 0xb98550, 0xf0cf98],
    wood: [0x5f3a26, 0x8f5c3a],
    cut: 0xffe6b8,
    shrub: [0x0b7566, 0x2cbf8c],
    bloom: [0xff4f6f, 0xffd0d8],
    rock: [0x5c6391, 0xc4cae4],
    cap: [0xe0b873, 0xfff0c4],
    pad: BLUE_PAD,
    canopy: [
      [0x1f8f52, 0x7fdc5e],
      [0x35a56a, 0xb8ec70],
      [0x0f7a5e, 0x48c08c],
    ],
    floor: [0xe8c074, 0xffe4a3],
    tower: RED_TOWER,
    storm: GREY_STORM,
    trees: ["palm", "palm", "palm"],
    mid: ["umbrella", "sandcastle", "rock"],
    small: ["starfish", "tuft", "shell"],
    roller: "beachball",
    climbRoller: "coconut",
    topper: "starfish",
  },
  autumn: {
    leaf: [0xd13a22, 0xff9a34],
    leafHigh: [0xe88a1c, 0xffe05a],
    bark: [0x4f2f22, 0x7d4f34, 0xc08f5e],
    wood: [0x5a3020, 0x8c5030],
    cut: 0xffd08a,
    shrub: [0x8a1f2c, 0xdc4030],
    bloom: [0xffb52e, 0xffe58a],
    rock: [0x5f5f86, 0xbfbbd2],
    cap: [0xe8662e, 0xffc04a],
    pad: BLUE_PAD,
    canopy: [
      [0xb83420, 0xf6782e],
      [0xd08018, 0xffd743],
      [0x8a5a24, 0xd0a03a],
    ],
    floor: [0xb08428, 0xd8a83a],
    tower: [0x0b5f66, 0x3fc4b0],
    storm: GREY_STORM,
    trees: ["maple", "mapleGold", "maple"],
    mid: ["pumpkin", "leafpile", "rock"],
    small: ["mushroom", "tuft", "leafpile"],
    roller: "pumpkin",
    climbRoller: "pinecone",
    topper: "acorns",
  },
  canyon: {
    leaf: [0x2a8f5a, 0x86d86a],
    leafHigh: [0x4fa860, 0xd0ec7a],
    bark: [0x7a2c18, 0xb0492a, 0xf0935a],
    wood: [0x5e2c1e, 0x94492c],
    cut: 0xffd9a0,
    shrub: [0x14744a, 0x46b866],
    bloom: [0xff4f8b, 0xffa3c4],
    rock: [0x96391f, 0xf08a4b],
    cap: [0xf08a4b, 0xffc27a],
    pad: BLUE_PAD,
    canopy: [
      [0xb84a2c, 0xf5a060],
      [0x2a8f5a, 0x74d070],
      [0x96391f, 0xe8763e],
    ],
    floor: [0xc8562e, 0xee8a4c],
    tower: [0x4a2a8a, 0xb884f0],
    storm: [0x2f3f7a, 0x7f9ae0],
    trees: ["cactus", "mesa", "cactus"],
    mid: ["barrel", "rock", "cactus"],
    small: ["tuft", "barrel", "tuft"],
    roller: "tumbleweed",
    climbRoller: "tumbleweed",
    topper: "cactus",
  },
  snow: {
    leaf: [0x1f7f6a, 0x5cc0a0],
    leafHigh: [0xbcdcf4, 0xffffff],
    bark: [0x4a5f94, 0x7f9ccc, 0xdcecfb],
    wood: [0x5a3324, 0x8c5638],
    cut: 0xffdca0,
    shrub: [0x0f5f4a, 0x2f9a78],
    bloom: [0xe8304a, 0xff7a80],
    rock: [0x46588c, 0x93a8d4],
    cap: [0xd6e9fb, 0xffffff],
    pad: [0xc42b4a, 0xff5a6a],
    canopy: [
      [0x1f7f6a, 0xf4fbff],
      [0x2f8f8a, 0xffffff],
      [0x14694a, 0xdcf0ff],
    ],
    floor: [0xc4dcf2, 0xf4faff],
    tower: RED_TOWER,
    storm: GREY_STORM,
    trees: ["pine", "pine", "pine"],
    mid: ["snowman", "mound", "crystal"],
    small: ["mound", "berries", "mound"],
    roller: "snowball",
    climbRoller: "snowball",
    topper: "snow",
  },
  night: {
    leaf: [0x2a5fa8, 0x5fe0c8],
    leafHigh: [0x7a5fd8, 0xff9fe0],
    bark: [0x3a2c7a, 0x6a58b8, 0xb8a6f4],
    wood: [0x2f2468, 0x5a46a8],
    cut: 0xffd36a,
    shrub: [0x1f2f78, 0x4658c0],
    bloom: [0x4ff0d0, 0xd8fff4],
    rock: [0x2f2c74, 0x7f78d0],
    cap: [0x2fb8a8, 0x8ff5e0],
    pad: [0xb8307a, 0xff6ab0],
    canopy: [
      [0x2a4fa0, 0x4fc0b8],
      [0x4a3f9a, 0x9f7fe8],
      [0x1f5f90, 0x5fe0c8],
    ],
    floor: [0x27608c, 0x3f9ea8],
    tower: RED_TOWER,
    storm: [0xa79af0, 0xffffff],
    trees: ["nightTree", "glowshroom", "nightTree"],
    mid: ["glowshroom", "lantern", "crystal"],
    small: ["glowbuds", "tuft", "glowbuds"],
    roller: "moon",
    climbRoller: "moon",
    topper: "glow",
  },
};

export function worldLook(
  world: ThemeId,
  special: SpecialRun | null = null,
): WorldLook {
  const theme = THEMES[world];
  return {
    ...WORLDS[world],
    theme:
      special === "night"
        ? moonlit(theme)
        : special === "rush"
          ? golden(theme)
          : theme,
  };
}

const spots = (
  p: Paint,
  r: number,
  size: number,
  count: number,
  low: Tint,
  high: Tint = low,
) => {
  // Evenly round a ball: a spiral from pole to pole.
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const a = i * 2.4;
    const k = Math.sqrt(1 - y * y);
    p.add(
      SHAPES.dot,
      [Math.cos(a) * k * r, y * r, Math.sin(a) * k * r],
      size,
      low,
      high,
    );
  }
};

/** The ball itself, about 0.66 m in radius; it rolls about its x axis. */
export function paintRoller(p: Paint, kind: RollerKind): void {
  const { ball, bead, dot, post } = SHAPES;
  switch (kind) {
    case "pinecone": {
      const dark = 0x5a2a18;
      p.add(ball, [0, 0, 0], [0.84, 0.56, 0.56], dark, 0x8a4626);
      const rows = 6;
      for (let r = 0; r < rows; r++) {
        const x = -0.68 + (r * 1.36) / (rows - 1);
        const around = 0.57 * Math.sqrt(Math.max(0.12, 1 - (x / 0.86) ** 2));
        for (let i = 0; i < 7; i++) {
          const a = ((i + (r % 2) / 2) / 7) * Math.PI * 2;
          const at = (k: number) =>
            [x, Math.cos(a) * around * k, Math.sin(a) * around * k] as const;
          p.add(dot, at(1), [0.2, 0.2, 0.2], mix(dark, 0xb86a38, 0.7));
          p.add(dot, at(1.22), [0.09, 0.09, 0.09], 0xe8b478);
        }
      }
      for (const [y, z] of [
        [0.2, 0],
        [-0.12, 0.17],
        [-0.12, -0.17],
      ] as const)
        p.add(bead, [0.92, y, z], [0.24, 0.13, 0.13], 0x3fa83f, 0x9ae24c);
      break;
    }
    case "straw":
      // A roll of hay: a thick wheel with darker rings on its ends.
      p.add(
        post,
        [-0.7, 0, 0],
        [0.7, 1.4, 0.7],
        0xd9962a,
        0xe8ae3c,
        [0, 0, -1.5708],
      );
      p.add(ball, [0, 0, 0], [0.5, 0.7, 0.7], 0xe8ae3c, 0xffd96a);
      for (const s of [-1, 1])
        for (const [r, c] of [
          [0.6, 0xfff0a8],
          [0.4, 0xc87f1c],
          [0.2, 0xfff0a8],
        ] as const)
          p.add(
            ball,
            [s * (0.72 - r * 0.02), 0, 0],
            [0.08 - r * 0.05, r, r],
            c,
          );
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        p.add(
          SHAPES.box,
          [0, Math.cos(a) * 0.68, Math.sin(a) * 0.68],
          [1.2, 0.07, 0.07],
          0xb8701c,
        );
      }
      break;
    case "beachball": {
      // Six stripes from side to side.
      const colours = [
        0xff4f5e, 0xffffff, 0x1f9fe0, 0xffffff, 0xffc93c, 0xffffff,
      ];
      const n = 18;
      const at = (t: number, a: number) => {
        const b = -Math.PI / 2 + t * Math.PI;
        const r = 0.7 * Math.cos(b);
        return [0.7 * Math.sin(b), Math.cos(a) * r, Math.sin(a) * r] as const;
      };
      for (let i = 0; i < n; i++) {
        const c = colours[Math.floor(i / 3)] ?? 0xffffff;
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        for (let j = 0; j < 8; j++)
          p.quad(
            at(j / 8, a0),
            at((j + 1) / 8, a0),
            at((j + 1) / 8, a1),
            at(j / 8, a1),
            c,
          );
      }
      for (const s of [-1, 1])
        p.add(ball, [s * 0.66, 0, 0], [0.08, 0.2, 0.2], 0xff4f5e);
      break;
    }
    case "coconut":
      p.add(ball, [0, 0, 0], [0.7, 0.62, 0.62], 0x4a2a1a, 0x7d4c2c);
      spots(p, 0.6, 0.12, 22, 0xa87446);
      for (const [y, z] of [
        [0.2, 0],
        [-0.12, 0.2],
        [-0.12, -0.2],
      ] as const)
        p.add(dot, [0.6, y, z], 0.13, 0x24120a);
      break;
    case "pumpkin":
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785;
        p.add(
          ball,
          [0, Math.cos(a) * 0.34, Math.sin(a) * 0.34],
          [0.58, 0.34, 0.34],
          i % 2 ? 0xd8541a : 0xf07a22,
          i % 2 ? 0xf07a22 : 0xffa238,
        );
      }
      p.add(
        post,
        [0.5, 0, 0],
        [0.12, 0.36, 0.12],
        0x3f7a30,
        0x6fae3f,
        [0, 0, -1.5708],
      );
      break;
    case "tumbleweed": {
      p.add(ball, [0, 0, 0], 0.44, 0x6b3a1c, 0x9a5a2c);
      for (let i = 0; i < 9; i++)
        p.add(
          SHAPES.ring,
          [0, 0, 0],
          [0.6, 0.6, 0.24],
          i % 2 ? 0xb8783a : 0x8a4f24,
          i % 2 ? 0xf0c078 : 0xd89a50,
          [i * 1.3, i * 0.7, i * 0.4],
        );
      break;
    }
    case "snowball":
      // The runaway head of a snowman.
      p.add(ball, [0, 0, 0], 0.7, 0xb4d2f2, 0xffffff);
      p.add(SHAPES.cone, [0, 0, 0.62], [0.13, 0.46, 0.13], 0xff7a1c, 0xffa23c, [
        Math.PI / 2,
        0,
        0,
      ]);
      for (const s of [-1, 1]) p.add(dot, [s * 0.24, 0.22, 0.6], 0.1, 0x2b2d42);
      p.add(SHAPES.ring, [0, -0.36, 0], [0.62, 0.62, 0.5], 0xc42b3a, 0xf0485a, [
        Math.PI / 2,
        0,
        0,
      ]);
      break;
    case "moon":
      p.add(ball, [0, 0, 0], 0.7, 0xf0b428, 0xfff2a0);
      spots(p, 0.62, 0.15, 14, 0xd8941c, 0xf4c448);
      break;
  }
}

/** Little things on a log 2.4 m long whose top is `top` metres up. */
export function paintTopper(p: Paint, look: WorldLook, top: number): void {
  const { ball, bead, dot, post } = SHAPES;
  const caps = (stem: Shade, cap: Shade, dots: number) => {
    for (const x of [-0.5, 0.75]) {
      p.add(post, [x, top - 0.02, 0.05], [0.1, 0.28, 0.1], ...stem);
      p.add(ball, [x, top + 0.3, 0.05], [0.27, 0.19, 0.27], ...cap);
      for (const [dx, dz] of [
        [0.1, 0.12],
        [-0.12, 0.06],
        [0, -0.12],
      ] as const)
        p.add(dot, [x + dx, top + 0.46, 0.05 + dz], 0.055, dots);
    }
  };
  switch (look.topper) {
    case "mushrooms":
      caps([0xfff3dc, 0xfff3dc], [0xc42b22, 0xff4b3e], 0xffffff);
      break;
    case "glow":
      caps([0xcfc4ff, 0xf0eaff], [0x1fc8b0, 0x9ffff0], 0xffffff);
      break;
    case "acorns":
      caps([0xffe8c0, 0xfff3dc], [0xe88a1c, 0xffd743], 0xfff6d8);
      break;
    case "starfish":
      for (const [x, c] of [
        [-0.55, 0xff5f6e],
        [0.65, 0xffd23f],
      ] as const)
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + 0.3;
          p.add(
            bead,
            [x + Math.cos(a) * 0.16, top + 0.06, 0.12 + Math.sin(a) * 0.16],
            [0.17, 0.08, 0.09],
            c,
            mix(c, 0xffffff, 0.4),
            [0, -a, 0],
          );
        }
      break;
    case "cactus":
      for (const [x, s] of [
        [-0.55, 1],
        [0.7, 0.75],
      ] as const) {
        p.add(ball, [x, top + 0.2 * s, 0], 0.27 * s, 0x1f8a4e, 0x7ad872);
        p.add(dot, [x, top + 0.48 * s, 0.03], 0.13 * s, 0xff4f8b, 0xffa3c4);
      }
      break;
    case "snow":
      for (const [x, w] of [
        [-0.65, 0.5],
        [0.1, 0.6],
        [0.78, 0.4],
      ] as const)
        p.add(ball, [x, top, 0], [w, 0.2, 0.36], 0xd6e9fb, 0xffffff);
      p.add(bead, [-0.2, top + 0.24, 0.14], 0.11, 0xe8304a, 0xff7a80);
      p.add(bead, [0.02, top + 0.22, 0.2], 0.11, 0xe8304a, 0xff7a80);
      break;
  }
}
