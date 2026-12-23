/** The six world themes: colours, sky, light and prop sets. */
import type { ThemeId, Track } from "../core/types";
import type { ParticleKind } from "./effects";
import type { PropKind } from "./props";

export interface Theme {
  id: ThemeId;
  sky: { top: number; mid: number; horizon: number; stars: boolean };
  /** Fog fades to the horizon colour between these distances (metres). */
  fog: { near: number; far: number };
  sun: { color: number; intensity: number };
  hemi: { sky: number; ground: number; intensity: number };
  /** What lies far below the island. */
  floor: {
    kind: "sea" | "cloud";
    base: number;
    second: number;
    light: number;
  };
  cloud: number;
  /** Margin ground: two blended tones, the bright rim and the earth layers. */
  ground: {
    a: number;
    b: number;
    rim: number;
    layers: readonly [number, number, number];
  };
  track: { a: number; b: number; kerbA: number; kerbB: number };
  shore: { dry: number; wet: number; bed: number };
  water: { shallow: number; deep: number; foam: number };
  wall: {
    a: number;
    b: number;
    ledge: number;
    post: number;
    holds: readonly number[];
    /** Leaves (or icicles, or glow) hanging at the sides of a climb. */
    vine: number;
  };
  /** Runway, crest and gate colours. */
  accent: number;
  accent2: number;
  props: {
    big: readonly PropKind[];
    mid: readonly PropKind[];
    small: readonly PropKind[];
  };
  spectators: readonly number[];
  /** Drifting particles in the air. */
  ambient: ParticleKind | null;
  dust: number;
}

export const THEMES: Record<ThemeId, Theme> = {
  meadow: {
    id: "meadow",
    sky: { top: 0x2f9bf0, mid: 0x7fd0fb, horizon: 0xd6f3ff, stars: false },
    fog: { near: 60, far: 330 },
    sun: { color: 0xfff0cf, intensity: 2.7 },
    hemi: { sky: 0xd5ecff, ground: 0xb7d58a, intensity: 1.45 },
    floor: { kind: "sea", base: 0x27a5dc, second: 0x49c4ea, light: 0xc9f5ff },
    cloud: 0xffffff,
    ground: {
      a: 0x6cc63f,
      b: 0x8edb4c,
      rim: 0xb4ee5c,
      layers: [0xd98d4f, 0xeda964, 0xc0743f],
    },
    track: { a: 0xffe3a3, b: 0xf7cd7f, kerbA: 0xff6b5e, kerbB: 0xfffaf0 },
    shore: { dry: 0xffe9b0, wet: 0xe0b873, bed: 0x4fc7c0 },
    water: { shallow: 0x4fe3dc, deep: 0x12a9d6, foam: 0xffffff },
    wall: {
      a: 0xe09a58,
      b: 0xcf864a,
      ledge: 0xffd98a,
      post: 0xa5633a,
      holds: [0xff6b5e, 0xffd23f, 0x4fc3f7, 0xb57bee],
      vine: 0x5cba3c,
    },
    accent: 0xff7a45,
    accent2: 0xffd23f,
    props: {
      big: ["tree", "tree", "birch"],
      mid: ["bush", "rock", "mushroom"],
      small: ["flowers", "tuft", "flowers"],
    },
    spectators: [0xffd94a, 0xff8f6b, 0x6ec8ff, 0xffffff],
    ambient: null,
    dust: 0xfff0c8,
  },
  beach: {
    id: "beach",
    sky: { top: 0x1f8df0, mid: 0x6fd6fb, horizon: 0xfff1d2, stars: false },
    fog: { near: 60, far: 330 },
    sun: { color: 0xffedc4, intensity: 2.7 },
    hemi: { sky: 0xd9f2ff, ground: 0xf0d9a0, intensity: 1.45 },
    floor: { kind: "sea", base: 0x10b3cf, second: 0x3fd6d8, light: 0xe2fffa },
    cloud: 0xffffff,
    ground: {
      a: 0xf6d488,
      b: 0xffe4a3,
      rim: 0xfff0bd,
      layers: [0xe0a865, 0xeebf7d, 0xc98d52],
    },
    track: { a: 0xf2a765, b: 0xe39253, kerbA: 0x1fb8c4, kerbB: 0xffffff },
    shore: { dry: 0xfff0c4, wet: 0xdcb677, bed: 0x55d6c8 },
    water: { shallow: 0x55ecdc, deep: 0x0fb4d2, foam: 0xffffff },
    wall: {
      a: 0xe9b56c,
      b: 0xd9a05a,
      ledge: 0xfff0c0,
      post: 0xa8683a,
      holds: [0xff6f7d, 0x23c4cf, 0xffffff, 0xffc93c],
      vine: 0x35b56a,
    },
    accent: 0xff5f7a,
    accent2: 0xffd84d,
    props: {
      big: ["palm", "palm", "umbrella"],
      mid: ["sandcastle", "rock", "ball"],
      small: ["starfish", "tuft", "shell"],
    },
    spectators: [0xffffff, 0xff7f6b, 0xffd94a, 0x8fe0e8],
    ambient: null,
    dust: 0xfff0c8,
  },
  autumn: {
    id: "autumn",
    sky: { top: 0x4d9be0, mid: 0xa9d6ee, horizon: 0xffe6bf, stars: false },
    fog: { near: 55, far: 300 },
    sun: { color: 0xffdca6, intensity: 2.8 },
    hemi: { sky: 0xe6ecff, ground: 0xe0a860, intensity: 1.4 },
    floor: { kind: "cloud", base: 0xe79a6a, second: 0xf9cf9c, light: 0xfff3dc },
    cloud: 0xfff6e8,
    ground: {
      a: 0xc9a02f,
      b: 0xe2bb3f,
      rim: 0xffd95a,
      layers: [0xb56c43, 0xcd8350, 0x985537],
    },
    track: { a: 0xffe2b0, b: 0xf3c98c, kerbA: 0xc8452f, kerbB: 0xfff1d6 },
    shore: { dry: 0xf4d59a, wet: 0xc99a5e, bed: 0x3faeb0 },
    water: { shallow: 0x4dd3cf, deep: 0x1793b8, foam: 0xffffff },
    wall: {
      a: 0xc98350,
      b: 0xb87145,
      ledge: 0xffc873,
      post: 0x6d3f27,
      holds: [0xe8442e, 0xffb52e, 0x7fae3a, 0xfff0cf],
      vine: 0xe8662e,
    },
    accent: 0xe8442e,
    accent2: 0xffb52e,
    props: {
      big: ["maple", "maple", "mapleGold"],
      mid: ["pumpkin", "leafpile", "log"],
      small: ["mushroom", "tuft", "pumpkin"],
    },
    spectators: [0x8c5a3a, 0xffc04a, 0xe86a4a, 0xf6ead2],
    ambient: "leaves",
    dust: 0xffe3b5,
  },
  canyon: {
    id: "canyon",
    sky: { top: 0x2c86d8, mid: 0x8accec, horizon: 0xffd9ae, stars: false },
    fog: { near: 60, far: 320 },
    sun: { color: 0xffe2b4, intensity: 2.9 },
    hemi: { sky: 0xe0ecff, ground: 0xf0a070, intensity: 1.35 },
    floor: { kind: "cloud", base: 0xd9775a, second: 0xf5ae82, light: 0xffe6c4 },
    cloud: 0xfff2e4,
    ground: {
      a: 0xe2703a,
      b: 0xf08a4b,
      rim: 0xffb066,
      layers: [0xb84a2c, 0xd9653a, 0x96391f],
    },
    track: { a: 0xffe0a6, b: 0xf9ca82, kerbA: 0x1fa6a0, kerbB: 0xfff3d8 },
    shore: { dry: 0xffd79a, wet: 0xd08a55, bed: 0x3cc0b4 },
    water: { shallow: 0x4fe6d6, deep: 0x0fa3c0, foam: 0xffffff },
    wall: {
      a: 0xd4633a,
      b: 0xc05430,
      ledge: 0xffc27a,
      post: 0x8f3820,
      holds: [0x22b8b0, 0xffd23f, 0xfff3d8, 0xf25c84],
      vine: 0x4fa860,
    },
    accent: 0x1fb3ab,
    accent2: 0xffd23f,
    props: {
      big: ["mesa", "cactus", "cactus"],
      mid: ["barrel", "rock", "cactus"],
      small: ["tuft", "barrel", "rock"],
    },
    spectators: [0x4a4a5a, 0xffd94a, 0x4fc7c0, 0xfff0d8],
    ambient: null,
    dust: 0xffd2a0,
  },
  snow: {
    id: "snow",
    sky: { top: 0x3f8fe8, mid: 0x9ad4fb, horizon: 0xf0f9ff, stars: false },
    fog: { near: 50, far: 280 },
    sun: { color: 0xfff0dc, intensity: 2.3 },
    hemi: { sky: 0xcfe6ff, ground: 0xc3d8f2, intensity: 1.35 },
    floor: { kind: "sea", base: 0x2f86cc, second: 0x5fb0e6, light: 0xf2fbff },
    cloud: 0xffffff,
    ground: {
      a: 0xdcecfb,
      b: 0xf8fcff,
      rim: 0xffffff,
      layers: [0x6f9fd2, 0x8fbde6, 0x587fb8],
    },
    track: { a: 0xa9d8f7, b: 0x8bc5ee, kerbA: 0xe8475f, kerbB: 0xffffff },
    shore: { dry: 0xf4faff, wet: 0xa9d2ee, bed: 0x2fa8d0 },
    water: { shallow: 0x3fd0ea, deep: 0x1583cc, foam: 0xffffff },
    wall: {
      a: 0x7fb6e6,
      b: 0x6aa3d9,
      ledge: 0xffffff,
      post: 0x4a7fbd,
      holds: [0xff5f7a, 0xffd23f, 0x7be0c0, 0xffffff],
      vine: 0xe4f6ff,
    },
    accent: 0xe8475f,
    accent2: 0xffd23f,
    props: {
      big: ["pine", "pine", "pine"],
      mid: ["snowman", "crystal", "mound"],
      small: ["mound", "crystal", "berries"],
    },
    spectators: [0x3c4a66, 0xff8f6b, 0xffd94a, 0x6ec8ff],
    ambient: "snow",
    dust: 0xffffff,
  },
  night: {
    id: "night",
    sky: { top: 0x1c1f6b, mid: 0x3f4bb0, horizon: 0x9a86e0, stars: true },
    fog: { near: 50, far: 280 },
    sun: { color: 0xe4e6ff, intensity: 2.2 },
    hemi: { sky: 0xc4c6ff, ground: 0x9c8ae4, intensity: 1.75 },
    floor: { kind: "cloud", base: 0x4a4bb0, second: 0x7f7fe0, light: 0xc9c4ff },
    cloud: 0xa8a6f0,
    ground: {
      a: 0x2f7f96,
      b: 0x3f9ea8,
      rim: 0x6fe0c8,
      layers: [0x7c6cd2, 0x9484e6, 0x6758b8],
    },
    track: { a: 0xf0e0ff, b: 0xd3bcfa, kerbA: 0xffc94a, kerbB: 0x6a5bd0 },
    shore: { dry: 0xc9bdf5, wet: 0x8a7fd0, bed: 0x2f9fc0 },
    water: { shallow: 0x5ff0ee, deep: 0x2f86e6, foam: 0xe9f6ff },
    wall: {
      a: 0x9c8cf0,
      b: 0x8979de,
      ledge: 0xd2c6ff,
      post: 0x5a4cb0,
      holds: [0x6ff0d0, 0xffd36a, 0xff8fd0, 0x8fd8ff],
      vine: 0x4fd0b0,
    },
    accent: 0xffb43f,
    accent2: 0x6ff0d0,
    props: {
      big: ["glowshroom", "nightTree", "lantern"],
      mid: ["glowshroom", "crystal", "lantern"],
      small: ["glowbuds", "tuft", "glowbuds"],
    },
    spectators: [0xe9e2ff, 0x8f7fe0, 0xffd36a, 0x7fd8e8],
    ambient: "sparkle",
    dust: 0xe0d8ff,
  },
};

/** Part of the way from one colour to another (0xrrggbb). */
function blend(from: number, to: number, share: number): number {
  const part = (shift: number) => {
    const a = (from >> shift) & 255;
    return Math.round(a + (((to >> shift) & 255) - a) * share) << shift;
  };
  return part(16) | part(8) | part(0);
}

const RAIN_CLOUD = 0x7f92ad;

/** The same world under a rain cloud: a softer sky and slightly less light. */
export function rainy(theme: Theme): Theme {
  const { sky, sun, hemi } = theme;
  const grey = (c: number) => blend(c, RAIN_CLOUD, 0.45);
  return {
    ...theme,
    sky: {
      ...sky,
      top: grey(sky.top),
      mid: grey(sky.mid),
      horizon: grey(sky.horizon),
    },
    cloud: blend(theme.cloud, RAIN_CLOUD, 0.3),
    sun: { ...sun, intensity: sun.intensity * 0.68 },
    hemi: { ...hemi, intensity: hemi.intensity * 0.95 },
  };
}

const DEEP_BLUE = 0x101a4c;

/** The same world in the dark under a moon and stars, for a night run. */
export function moonlit(theme: Theme): Theme {
  const { floor, water } = theme;
  const dark = (c: number, share: number) => blend(c, DEEP_BLUE, share);
  return {
    ...theme,
    sky: { top: 0x0a1036, mid: 0x1f2c6e, horizon: 0x4456a6, stars: true },
    fog: { near: 32, far: 210 },
    sun: { color: 0xa9bcff, intensity: 0.85 },
    hemi: { sky: 0x7f95ff, ground: 0x4a58b0, intensity: 0.85 },
    floor: {
      ...floor,
      base: dark(floor.base, 0.7),
      second: dark(floor.second, 0.6),
      light: dark(floor.light, 0.45),
    },
    cloud: 0x5f6fc0,
    water: {
      shallow: dark(water.shallow, 0.35),
      deep: dark(water.deep, 0.5),
      foam: dark(water.foam, 0.15),
    },
    ambient: "sparkle",
  };
}

/** The same world under a golden sky, for a Golden Rush. */
export function golden(theme: Theme): Theme {
  const { hemi, sun } = theme;
  return {
    ...theme,
    // Not a mix: blue and gold would make grey.
    sky: { top: 0xffa53a, mid: 0xffcf5a, horizon: 0xfff0b4, stars: false },
    sun: { color: blend(sun.color, 0xffd070, 0.5), intensity: sun.intensity },
    hemi: { ...hemi, sky: blend(hemi.sky, 0xffffff, 0.4) },
    cloud: 0xfff3cc,
    ambient: "sparkle",
  };
}

/** The track's theme, or `?theme=<id>` in the URL for review shots. */
export function themeFor(track: Track, search = ""): Theme {
  const asked = new URLSearchParams(search).get("theme");
  if (asked && Object.hasOwn(THEMES, asked)) return THEMES[asked as ThemeId];
  return THEMES[track.theme] ?? THEMES.meadow;
}
