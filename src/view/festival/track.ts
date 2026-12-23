/**
 * What a festival brings to a race course (docs/design/11_playtest_wishes.md, E):
 * the sign on the arches and the decor beside the track. All of it goes into
 * meshes that are drawn anyway.
 */
import type { FestivalId } from "../../core/season";
import type { ThemeId } from "../../core/types";
import { mix, Paint, SHAPES, type V3 } from "../paint";
import type { PropShape } from "../props";
import { FESTIVE } from "./colours";
import type { FlakeOptions } from "./flakes";

const { ball, bead, dot, box, cone, post, ring } = SHAPES;
const WHITE = 0xffffff;
const DARK = 0x2b2036;

/** A flat thing facing +z, moved to `at`, scaled and tipped back by `lean`. */
type Put = (
  shape: (typeof SHAPES)[keyof typeof SHAPES],
  at: V3,
  size: V3,
  low: number,
  high?: number,
  roll?: number,
) => void;

function snowflake(put: Put): void {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arm = (r: number, w: number, h: number, turn: number, off = 0) =>
      put(
        box,
        [
          Math.sin(a) * r + Math.cos(a) * off,
          Math.cos(a) * r - Math.sin(a) * off,
          0,
        ],
        [w, h, 0.16],
        0x8fd6ff,
        WHITE,
        -a + turn,
      );
    arm(0.5, 0.16, 1, 0);
    arm(0.72, 0.11, 0.38, 0.8, -0.13);
    arm(0.72, 0.11, 0.38, -0.8, 0.13);
  }
  put(ball, [0, 0, 0.04], [0.24, 0.24, 0.16], 0xbfe8ff, WHITE);
}

function paintedEgg(put: Put, base: number, band: number, dots: number): void {
  put(ball, [0, -0.1, 0], [0.72, 0.8, 0.5], base);
  put(
    ball,
    [0, 0.12, 0],
    [0.63, 0.88, 0.45],
    base,
    mix(base, WHITE, 0.3).getHex(),
  );
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.19;
    const z = 0.5 * Math.sqrt(1 - (x / 0.76) ** 2);
    put(
      box,
      [x, (i % 2 ? 0.07 : -0.07) - 0.02, z],
      [0.29, 0.12, 0.1],
      band,
      band,
      i % 2 ? -0.6 : 0.6,
    );
    if (Math.abs(i) < 3) {
      put(dot, [x, -0.42, z * 0.88], [0.085, 0.085, 0.08], dots);
      put(dot, [x * 0.8, 0.48, z * 0.86], [0.085, 0.085, 0.08], dots);
    }
  }
}

function shell(put: Put): void {
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    put(
      ball,
      [
        Math.sin(a) * 0.42,
        -0.42 + Math.cos(a) * 0.62,
        0.04 * (3 - Math.abs(i)),
      ],
      [0.19, 0.66, 0.2],
      0xfff4e6,
      i % 2 ? 0xffa3bb : 0xff7f9f,
      -a,
    );
  }
  put(box, [0, -0.6, 0.05], [0.62, 0.3, 0.26], 0xff7f9f, 0xffa3bb);
}

function pumpkinFace(put: Put): void {
  for (const [x, w] of [
    [-0.52, 0.42],
    [0.52, 0.42],
    [-0.27, 0.45],
    [0.27, 0.45],
    [0, 0.42],
  ] as const)
    put(
      ball,
      [x, 0, 0.2 - Math.abs(x) * 0.32],
      [w, 0.7, 0.42],
      0xe2600f,
      0xffa53a,
    );
  put(post, [0.02, 0.62, 0], [0.13, 0.36, 0.13], 0x4f8a2e, 0x8fc04a, -0.25);
  for (const s of [-1, 1]) {
    put(dot, [s * 0.27, 0.16, 0.6], [0.13, 0.18, 0.07], 0x5a2a12);
    put(dot, [s * 0.55, -0.12, 0.44], [0.1, 0.07, 0.06], 0xff8f7a);
  }
  for (let i = -3; i <= 3; i++)
    put(
      dot,
      [i * 0.115, -0.32 + i * i * 0.022, 0.62 - Math.abs(i) * 0.035],
      [0.085, 0.075, 0.06],
      0x5a2a12,
    );
}

/** The sign of a festival, about 2 units across at size 1, facing +z. */
export function festiveSign(
  p: Paint,
  festival: FestivalId,
  at: V3,
  size: number,
  lean = 0,
): void {
  const c = Math.cos(lean);
  const s = Math.sin(lean);
  const put: Put = (shape, [x, y, z], [w, h, d], low, high = low, roll = 0) => {
    p.add(
      shape,
      // Tipped back about x.
      [
        at[0] + x * size,
        at[1] + (y * c + z * s) * size,
        at[2] + (z * c - y * s) * size,
      ],
      [w * size, h * size, d * size],
      low,
      high,
      [-lean, 0, roll],
    );
  };
  const { party } = FESTIVE[festival];
  if (festival === "winter") snowflake(put);
  else if (festival === "spring") paintedEgg(put, party[0], WHITE, party[1]);
  else if (festival === "summer") shell(put);
  else pumpkinFace(put);
}

const shape = (draw: (lit: Paint, glow: Paint) => void): PropShape => {
  const made = { lit: new Paint(), glow: new Paint() };
  draw(made.lit, made.glow);
  return made;
};

function present(p: Paint, at: V3, s: number, paper: number, ribbon: number) {
  const [x, y, z] = at;
  p.add(box, [x, y + s * 0.4, z], [s, s * 0.8, s], paper);
  p.add(box, [x, y + s * 0.42, z], [s * 0.2, s * 0.82, s * 1.05], ribbon);
  p.add(box, [x, y + s * 0.42, z], [s * 1.05, s * 0.82, s * 0.2], ribbon);
  for (const k of [-1, 1])
    p.add(ring, [x + k * s * 0.17, y + s * 0.95, z], s * 0.13, ribbon);
}

function winterShapes(): PropShape[] {
  return [
    shape((lit, glow) => {
      lit.add(post, [0, 0, 0], [0.13, 0.4, 0.13], 0x6b442c);
      [0.8, 0.62, 0.42].forEach((r, i) => {
        const y = 0.3 + i * 0.5;
        lit.add(cone, [0, y, 0], [r, 0.85, r], 0x1c7a45, 0x4fbf5f);
        lit.add(
          cone,
          [0, y + 0.36, 0],
          [r * 0.6, 0.52, r * 0.6],
          0xdcebfb,
          WHITE,
        );
        for (let k = 0; k < 6; k++) {
          const a = k * 1.047 + i * 0.5;
          glow.add(
            dot,
            [Math.sin(a) * r * 0.93, y + 0.06, Math.cos(a) * r * 0.93],
            0.085,
            FESTIVE.winter.party[(k + i) % 5] as number,
          );
        }
      });
      glow.add(bead, [0, 2.2, 0], 0.17, 0xffd84a);
      present(lit, [0.75, 0, 0.55], 0.45, 0xf0394f, 0xffe08a);
    }),
    shape((lit) => {
      // Two crossed candy canes.
      for (const s of [-1, 1])
        for (let i = 0; i < 13; i++) {
          const u = i / 12;
          const a = Math.max(0, (u - 0.62) / 0.38) * Math.PI;
          const x = 0.22 - 0.22 * Math.cos(a);
          const y = Math.min(1, u / 0.62) * 1.15 + 0.22 * Math.sin(a);
          lit.add(
            bead,
            [s * (x + y * 0.28 - 0.18), y + 0.05, s * 0.07],
            0.115,
            i % 2 ? WHITE : 0xf0394f,
          );
        }
    }),
    shape((lit) => {
      present(lit, [-0.25, 0, 0], 0.62, 0x35b865, WHITE);
      present(lit, [0.38, 0, 0.2], 0.42, 0xf0394f, 0xffd84a);
      present(lit, [-0.2, 0.55, 0], 0.36, 0x58b8f0, WHITE);
    }),
  ];
}

function springShapes(): PropShape[] {
  const { party } = FESTIVE.spring;
  const eggAt = (p: Paint, at: V3, size: number, i: number) => {
    const put: Put = (s, [x, y, z], [w, h, d], low, high = low, roll = 0) =>
      p.add(
        s,
        [at[0] + x * size, at[1] + (y + 0.85) * size, at[2] + z * size],
        // As round from the side as from the front.
        [w * size, h * size, (s === ball ? w : d) * size],
        low,
        high,
        [0, 0, roll],
      );
    const base = party[i % 5] as number;
    put(ball, [0, -0.1, 0], [0.66, 0.76, 0.66], base);
    put(
      ball,
      [0, 0.12, 0],
      [0.58, 0.86, 0.58],
      base,
      mix(base, WHITE, 0.35).getHex(),
    );
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const [sx, cz] = [Math.sin(a), Math.cos(a)];
      put(dot, [sx * 0.57, 0, cz * 0.57], [0.13, 0.13, 0.13], WHITE);
      if (k % 2) continue;
      put(
        dot,
        [sx * 0.5, 0.5, cz * 0.5],
        [0.1, 0.1, 0.1],
        party[(i + 2) % 5] as number,
      );
      put(
        dot,
        [sx * 0.52, -0.46, cz * 0.52],
        [0.1, 0.1, 0.1],
        party[(i + 2) % 5] as number,
      );
    }
  };
  return [
    shape((lit) => eggAt(lit, [0, 0, 0], 0.78, 0)),
    shape((lit) => {
      eggAt(lit, [-0.3, 0, 0], 0.5, 3);
      eggAt(lit, [0.35, 0, 0.15], 0.4, 1);
      eggAt(lit, [0, 0, 0.5], 0.33, 4);
    }),
    shape((lit) => {
      // A bed of tulips.
      [0xff7fb0, 0xffc93a, 0xb58cf5, 0xff7fb0, 0xffffff, 0xff8a5a].forEach(
        (petal, i) => {
          const x = ((i % 3) - 1) * 0.36 + (i > 2 ? 0.15 : 0);
          const z = i > 2 ? 0.28 : -0.12;
          const h = 0.62 + 0.12 * Math.sin(i * 2.4);
          lit.add(post, [x, 0, z], [0.035, h, 0.035], 0x3f9f3a, 0x7fd052);
          lit.add(
            ball,
            [x, h + 0.08, z],
            [0.13, 0.19, 0.13],
            petal,
            mix(petal, WHITE, 0.4),
          );
          for (const s of [-1, 1])
            lit.add(
              ball,
              [x + s * 0.1, 0.22, z],
              [0.045, 0.24, 0.03],
              0x3f9f3a,
              0x8fe04c,
              [0, 0, -s * 0.4],
            );
        },
      );
    }),
  ];
}

function summerShapes(): PropShape[] {
  const { party } = FESTIVE.summer;
  return [
    shape((lit) => {
      // A low parasol, over nobody.
      lit.add(post, [0, 0, 0], [0.05, 1.8, 0.05], WHITE);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        lit.add(
          ball,
          [Math.sin(a) * 0.5, 1.62, Math.cos(a) * 0.5],
          [0.36, 0.07, 0.58],
          i % 2 ? WHITE : party[0],
          i % 2 ? WHITE : 0xff8f80,
          [0.45, a, 0],
        );
      }
      lit.add(bead, [0, 1.95, 0], 0.12, party[1]);
    }),
    shape((lit) => {
      // An ice cream that stands on its own.
      lit.add(post, [0, 0, 0], [0.34, 0.1, 0.34], WHITE);
      lit.add(cone, [0, 1.02, 0], [0.33, 0.98, 0.33], 0xffcf8a, 0xd98f3f, [
        Math.PI,
        0,
        0,
      ]);
      lit.add(ball, [0, 1.12, 0], [0.4, 0.36, 0.4], 0xff9ac0, 0xffc4dc);
      lit.add(ball, [0, 1.5, 0], [0.3, 0.28, 0.3], 0xfff0c8, WHITE);
      lit.add(bead, [0.04, 1.82, 0], 0.1, 0xf0394f);
    }),
    shape((lit) => {
      // A beach ball: a ball whose slices are a little proud.
      lit.add(ball, [0, 0.5, 0], 0.49, WHITE);
      [0xff5f6d, 0xffd23f, 0x22b8e0].forEach((c, i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        lit.add(
          ball,
          [Math.sin(a) * 0.05, 0.5, Math.cos(a) * 0.05],
          [0.26, 0.48, 0.47],
          c,
          c,
          [0, a, 0],
        );
      });
      festiveSign(lit, "summer", [0.72, 0.3, 0.25], 0.34, 0.3);
    }),
  ];
}

function lanternShapes(): PropShape[] {
  const jack = (lit: Paint, glow: Paint, at: V3, r: number) => {
    const [x, y, z] = at;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      lit.add(
        ball,
        [x + Math.sin(a) * r * 0.5, y + r * 0.74, z + Math.cos(a) * r * 0.5],
        [r * 0.5, r * 0.76, r * 0.5],
        0xe2600f,
        0xffa53a,
      );
    }
    lit.add(
      post,
      [x, y + r * 1.4, z],
      [r * 0.13, r * 0.4, r * 0.13],
      0x4f8a2e,
      0x8fc04a,
      [0, 0, -0.25],
    );
    for (const s of [-1, 1])
      glow.add(
        dot,
        [x + s * r * 0.33, y + r * 0.95, z + r * 0.9],
        [r * 0.14, r * 0.19, r * 0.09],
        0xffe88a,
      );
    for (let i = -3; i <= 3; i++)
      glow.add(
        dot,
        [
          x + i * r * 0.125,
          y + r * (0.48 + i * i * 0.022),
          z + r * (1 - Math.abs(i) * 0.035),
        ],
        [r * 0.09, r * 0.08, r * 0.07],
        0xffe88a,
      );
  };
  return [
    shape((lit, glow) => jack(lit, glow, [0, 0, 0], 0.72)),
    shape((lit, glow) => {
      jack(lit, glow, [-0.35, 0, 0], 0.48);
      jack(lit, glow, [0.42, 0, 0.12], 0.34);
    }),
    shape((lit, glow) => {
      // Paper lanterns on a post.
      lit.add(post, [0, 0, 0], [0.08, 1.75, 0.08], 0x5a3a94, 0x8a68c8);
      lit.add(box, [0, 1.72, 0], [1.1, 0.08, 0.08], 0x7a55b8);
      for (const [x, colour] of [
        [-0.45, 0xff8a26],
        [0.45, 0xb07cf5],
      ] as const) {
        glow.add(ball, [x, 1.36, 0], [0.25, 0.27, 0.25], colour, 0xfff0a8);
        lit.add(post, [x, 1.6, 0], [0.12, 0.07, 0.12], DARK);
        lit.add(post, [x, 1.06, 0], [0.1, 0.06, 0.1], DARK);
      }
    }),
  ];
}

const SHAPES_OF: Record<FestivalId, () => PropShape[]> = {
  winter: winterShapes,
  spring: springShapes,
  summer: summerShapes,
  lantern: lanternShapes,
};

/** Three things to stand beside the track, none taller than a rider's head. */
export const festiveShapes = (festival: FestivalId): PropShape[] =>
  SHAPES_OF[festival]();

/** It may snow there without looking out of place. */
const SNOWY: readonly ThemeId[] = ["meadow", "autumn", "snow", "night"];

/** Snowfall over a race, or null: not by the sea or in the desert. */
export function raceSnow(
  festival: FestivalId | null,
  theme: ThemeId,
): FlakeOptions | null {
  if (festival !== "winter" || !SNOWY.includes(theme)) return null;
  return { kind: "snow", count: 420, box: [28, 15, 32], size: [0.08, 0.19] };
}
