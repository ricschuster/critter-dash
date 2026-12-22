/** Scenery props: each is one or two merged, vertex-coloured geometries. */
import { mix, Paint, SHAPES, type V3 } from "./paint";
import type { Theme } from "./themes";

export type PropKind =
  | "tree"
  | "birch"
  | "maple"
  | "mapleGold"
  | "nightTree"
  | "pine"
  | "palm"
  | "cactus"
  | "barrel"
  | "mesa"
  | "bush"
  | "rock"
  | "mushroom"
  | "glowshroom"
  | "glowbuds"
  | "lantern"
  | "flowers"
  | "tuft"
  | "umbrella"
  | "sandcastle"
  | "ball"
  | "starfish"
  | "shell"
  | "pumpkin"
  | "leafpile"
  | "log"
  | "snowman"
  | "crystal"
  | "mound"
  | "berries";

export interface PropShape {
  /** Lit by the sun. */
  lit: Paint;
  /** Shines by itself (lamps, glowing caps). */
  glow: Paint;
}

const { ball, bead, dot, box, cone, post, ring, gem, blade } = SHAPES;

function roundTree(p: Paint, trunk: number, low: number, high: number): void {
  p.add(post, [0, 0, 0], [0.26, 1.7, 0.26], mix(trunk, 0x000000, 0.25), trunk);
  const blobs: [V3, number][] = [
    [[0, 2.5, 0], 1.25],
    [[0.75, 2.1, 0.3], 0.8],
    [[-0.7, 2.15, 0.25], 0.85],
    [[0.1, 2.2, -0.75], 0.8],
    [[0.15, 3.35, 0.05], 0.8],
  ];
  for (const [at, r] of blobs) p.add(ball, at, [r, r * 0.92, r], low, high);
}

function shroom(
  lit: Paint,
  cap: Paint,
  x: number,
  z: number,
  s: number,
  colour: number,
  spots: number,
): void {
  lit.add(post, [x, 0, z], [0.2 * s, 0.75 * s, 0.2 * s], 0xe8d5b8, 0xfff6e2);
  cap.add(
    ball,
    [x, 0.78 * s, z],
    [0.58 * s, 0.4 * s, 0.58 * s],
    mix(colour, 0x000000, 0.2),
    colour,
  );
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.4;
    cap.add(
      dot,
      [x + Math.cos(a) * 0.34 * s, 1.06 * s, z + Math.sin(a) * 0.34 * s],
      [0.1 * s, 0.05 * s, 0.1 * s],
      spots,
    );
  }
  cap.add(dot, [x, 1.17 * s, z], [0.13 * s, 0.05 * s, 0.13 * s], spots);
}

export function createProp(kind: PropKind, theme: Theme): PropShape {
  const lit = new Paint();
  const glow = new Paint();
  switch (kind) {
    case "tree":
      roundTree(lit, 0x9a6238, 0x2f9a3a, 0x7fd843);
      for (const [x, y, z] of [
        [0.9, 2.5, 0.75],
        [-0.4, 3.2, 0.75],
        [-1, 2.3, 0.9],
        [0.4, 2.2, 1.2],
      ] as const)
        lit.add(dot, [x, y, z], 0.16, 0xff5a4d);
      break;
    case "birch":
      roundTree(lit, 0xf3ead8, 0x4db33c, 0xb4e84c);
      break;
    case "maple":
      roundTree(lit, 0x7a4a2c, 0xd13a22, 0xff8a32);
      break;
    case "mapleGold":
      roundTree(lit, 0x7a4a2c, 0xe88a1c, 0xffd743);
      break;
    case "nightTree":
      roundTree(lit, 0x5a4a9a, 0x2a5fa8, 0x4fc0b8);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        glow.add(
          dot,
          [Math.cos(a) * 1.25, 2.1 + (i % 4) * 0.35, Math.sin(a) * 1.2],
          0.12,
          0xffe28a,
        );
      }
      break;
    case "pine":
      lit.add(post, [0, 0, 0], [0.24, 0.9, 0.24], 0x6b442c, 0x8a5a3a);
      [1.35, 1.1, 0.8].forEach((r, i) => {
        const y = 0.65 + i * 0.95;
        lit.add(cone, [0, y, 0], [r, 1.5, r], 0x1f7f6a, 0x3fae86);
        lit.add(
          cone,
          [0, y + 0.55, 0],
          [r * 0.7, 1, r * 0.7],
          0xe4f3ff,
          0xffffff,
        );
      });
      break;
    case "palm": {
      let x = 0;
      for (let i = 0; i < 6; i++) {
        lit.add(
          post,
          [x, i * 0.58, 0],
          [0.23 - i * 0.012, 0.64, 0.23 - i * 0.012],
          0xa66f3c,
          0xd9a562,
          [0, 0, -0.12],
        );
        x += 0.05 + i * 0.035;
      }
      const top = 3.5;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const dx = Math.cos(a);
        const dz = Math.sin(a);
        const w = 0.36;
        const pt = (d: number, y: number, side: number): V3 => [
          x + dx * d - dz * side,
          top + y,
          dz * d + dx * side,
        ];
        const lo = 0x1f9a4c;
        const hi = 0x7be04f;
        const rib: [number, number, number][] = [
          [0, 0, 0.08],
          [0.8, 0.28, w],
          [1.6, 0.02, w * 0.85],
          [2.2, -0.65, 0.02],
        ];
        for (let k = 1; k < rib.length; k++) {
          const [d0, y0, w0] = rib[k - 1] as [number, number, number];
          const [d1, y1, w1] = rib[k] as [number, number, number];
          // Two halves folded along the rib, seen from above.
          lit.quad(
            pt(d0, y0, 0),
            pt(d0, y0 - 0.12, w0),
            pt(d1, y1 - 0.12, w1),
            pt(d1, y1, 0),
            hi,
            lo,
            lo,
            hi,
          );
          lit.quad(
            pt(d1, y1, 0),
            pt(d1, y1 - 0.12, -w1),
            pt(d0, y0 - 0.12, -w0),
            pt(d0, y0, 0),
            hi,
            lo,
            lo,
            hi,
          );
        }
      }
      for (const a of [0.5, 2.6, 4.5])
        lit.add(
          bead,
          [x + Math.cos(a) * 0.25, top - 0.2, Math.sin(a) * 0.25],
          0.19,
          0x6b3f22,
          0x9a6238,
        );
      break;
    }
    case "cactus": {
      const lo = 0x2a8f5a;
      const hi = 0x62cc6a;
      lit.add(post, [0, 0, 0], [0.4, 2.3, 0.4], lo, hi);
      lit.add(ball, [0, 2.3, 0], [0.33, 0.36, 0.33], hi);
      for (const [s, y, h] of [
        [1, 1, 0.9],
        [-1, 0.7, 0.75],
      ] as const) {
        lit.add(ball, [s * 0.5, y, 0], [0.4, 0.2, 0.22], lo, hi);
        lit.add(post, [s * 0.78, y - 0.05, 0], [0.24, h, 0.24], lo, hi);
        lit.add(ball, [s * 0.78, y + h - 0.05, 0], [0.2, 0.22, 0.2], hi);
      }
      lit.add(ball, [0, 2.66, 0], [0.2, 0.13, 0.2], 0xff5c9a, 0xffa3c4);
      break;
    }
    case "barrel":
      lit.add(ball, [0, 0.36, 0], [0.45, 0.42, 0.45], 0x2a8f5a, 0x74d070);
      lit.add(ball, [0, 0.78, 0], [0.18, 0.12, 0.18], 0xff5c9a, 0xffb0cc);
      break;
    case "mesa": {
      const [a, b, c] = theme.ground.layers;
      lit.add(post, [0, 0, 0], [1.5, 1, 1.25], c, a);
      lit.add(post, [0.05, 1, 0], [1.1, 0.7, 0.95], b, theme.ground.rim);
      lit.add(post, [0.1, 1.7, 0], [0.95, 0.8, 0.75], a, b);
      lit.add(post, [0.1, 2.5, 0], [1.1, 0.35, 0.9], b, theme.ground.rim);
      break;
    }
    case "bush":
      lit.add(ball, [0, 0.4, 0], [0.75, 0.6, 0.65], 0x2f9a3a, 0x86dc4a);
      lit.add(ball, [0.6, 0.3, 0.15], [0.5, 0.42, 0.45], 0x2f9a3a, 0x74d044);
      for (const [x, y, z] of [
        [0.1, 0.9, 0.35],
        [-0.45, 0.65, 0.4],
        [0.7, 0.62, 0.4],
      ] as const)
        lit.add(dot, [x, y, z], 0.11, 0xffffff, 0xffc4dc);
      break;
    case "rock": {
      const [a, b] = theme.ground.layers;
      const lo = theme.id === "canyon" ? a : 0x8d93a8;
      const hi = theme.id === "canyon" ? b : 0xd3d9e6;
      lit.add(ball, [0, 0.25, 0], [0.7, 0.55, 0.55], lo, hi, [0, 0.4, 0.1]);
      lit.add(ball, [0.6, 0.15, 0.25], [0.35, 0.28, 0.32], lo, hi);
      break;
    }
    case "mushroom":
      shroom(lit, lit, 0, 0, 0.9, 0xf0463c, 0xffffff);
      shroom(lit, lit, 0.55, 0.3, 0.55, 0xf0463c, 0xffffff);
      break;
    case "glowshroom":
      shroom(lit, glow, 0, 0, 1.9, 0x3fe0c8, 0xeafff6);
      shroom(lit, glow, 0.95, 0.5, 1, 0xff7fd0, 0xffe6f6);
      shroom(lit, glow, -0.7, 0.75, 0.7, 0x8fa8ff, 0xf0f4ff);
      break;
    case "glowbuds":
      for (let i = 0; i < 5; i++) {
        const a = i * 1.4;
        const d = 0.2 + i * 0.09;
        const at: V3 = [Math.cos(a) * d, 0, Math.sin(a) * d];
        lit.add(post, at, [0.035, 0.35, 0.035], 0x2f8f9a);
        glow.add(dot, [at[0], 0.4, at[2]], 0.12, i % 2 ? 0xffe28a : 0x8ff5e0);
      }
      break;
    case "lantern":
      lit.add(post, [0, 0, 0], [0.28, 0.2, 0.28], 0x43378a);
      lit.add(post, [0, 0, 0], [0.1, 2.1, 0.1], 0x43378a, 0x6a5bd0);
      glow.add(ball, [0, 2.35, 0], [0.4, 0.45, 0.4], 0xffa53f, 0xffe48a);
      lit.add(cone, [0, 2.65, 0], [0.42, 0.3, 0.42], 0x6a5bd0, 0x8f7fe8);
      break;
    case "flowers": {
      const petals = [0xffffff, 0xff7fb0, 0xffd23f, 0xb58cff, 0xff7a5e];
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4;
        const d = 0.12 + i * 0.11;
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        const c = petals[i % petals.length] ?? 0xffffff;
        lit.add(box, [x, 0.14, z], [0.04, 0.28, 0.04], 0x3f9a3a);
        lit.add(dot, [x, 0.32, z], [0.17, 0.07, 0.17], c);
        lit.add(
          dot,
          [x, 0.37, z],
          [0.065, 0.05, 0.065],
          c === 0xffd23f ? 0xff9a3c : 0xffcf3a,
        );
      }
      break;
    }
    case "tuft": {
      const lo = mix(theme.ground.a, 0x1f7a4a, 0.35);
      const hi = mix(theme.ground.rim, 0x9fe05a, 0.35);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        lit.add(
          blade,
          [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1],
          [0.07, 0.5, 0.07],
          lo,
          hi,
          [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45],
        );
      }
      break;
    }
    case "umbrella": {
      lit.add(post, [0, 0, 0], [0.07, 2.4, 0.07], 0xffffff);
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const b = ((i + 1) / n) * Math.PI * 2;
        const r = 1.5;
        const c = i % 2 ? 0xffffff : 0xff5f7a;
        const m = 0.85;
        const P = (q: number, d: number, y: number): V3 => [
          Math.cos(q) * d,
          y,
          Math.sin(q) * d,
        ];
        lit.tri([0, 2.75, 0], P(b, m, 2.5), P(a, m, 2.5), c);
        lit.quad(P(a, m, 2.5), P(b, m, 2.5), P(b, r, 1.9), P(a, r, 1.9), c);
      }
      lit.add(bead, [0, 2.8, 0], 0.12, 0xffd84d);
      lit.add(box, [1, 0.05, 0.9], [0.8, 0.08, 1.7], 0x23c4cf);
      lit.add(box, [1, 0.06, 0.9], [0.3, 0.09, 1.7], 0xffffff);
      break;
    }
    case "sandcastle": {
      const lo = 0xd9a55c;
      const hi = 0xffdc92;
      lit.add(box, [0, 0.3, 0], [1.1, 0.6, 1.1], lo, hi);
      for (const [x, z] of [
        [-0.5, -0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [0.5, 0.5],
      ] as const) {
        lit.add(post, [x, 0, z], [0.28, 0.85, 0.28], lo, hi);
        lit.add(cone, [x, 0.85, z], [0.3, 0.4, 0.3], hi, 0xfff0c0);
      }
      lit.add(post, [0, 0.5, 0], [0.32, 0.8, 0.32], lo, hi);
      lit.add(post, [0, 1.3, 0], [0.03, 0.5, 0.03], 0xffffff);
      lit.add(box, [0.17, 1.68, 0], [0.32, 0.22, 0.03], 0xff5f7a);
      break;
    }
    case "ball": {
      lit.add(ball, [0, 0.5, 0], 0.5, 0xffffff);
      lit.add(ring, [0, 0.5, 0], [0.42, 0.42, 0.42], 0xff5f7a, 0xff5f7a);
      lit.add(ring, [0, 0.5, 0], 0.42, 0x23c4cf, 0x23c4cf, [0, 1.57, 0]);
      break;
    }
    case "starfish":
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        lit.add(
          bead,
          [Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2],
          [0.24, 0.07, 0.1],
          0xff7a5e,
          0xffa07f,
          [0, -a, 0],
        );
      }
      break;
    case "shell":
      lit.add(ball, [0, 0.08, 0], [0.26, 0.16, 0.22], 0xffb0a0, 0xfff0e6);
      lit.add(bead, [0.24, 0.07, 0], [0.12, 0.08, 0.1], 0xffc4b4);
      break;
    case "pumpkin":
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        lit.add(
          bead,
          [Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22],
          [0.27, 0.33, 0.27],
          0xd95a14,
          0xff9a30,
        );
      }
      lit.add(post, [0, 0.58, 0], [0.08, 0.24, 0.08], 0x5a7a2e, 0x7fa03a);
      break;
    case "leafpile":
      lit.add(ball, [0, 0.1, 0], [0.95, 0.5, 0.8], 0xc83f22, 0xff9a34);
      lit.add(ball, [0.55, 0.08, 0.35], [0.55, 0.32, 0.5], 0xe07018, 0xffcf45);
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4;
        lit.add(
          dot,
          [Math.cos(a) * 0.8, 0.28 - (i % 3) * 0.06, Math.sin(a) * 0.7],
          [0.17, 0.04, 0.12],
          i % 2 ? 0xffd743 : 0xf0503a,
          undefined,
          [0.4, a, 0.3],
        );
      }
      break;
    case "log":
      lit.add(post, [-0.8, 0.32, 0], [0.32, 1.6, 0.32], 0x7a4a2c, 0x99633c, [
        0,
        0,
        -Math.PI / 2,
      ]);
      lit.add(ball, [0.8, 0.32, 0], [0.04, 0.24, 0.24], 0xf0cf98);
      shroom(lit, lit, 0.1, 0.42, 0.4, 0xffb52e, 0xfff6e2);
      break;
    case "snowman":
      lit.add(ball, [0, 0.5, 0], 0.6, 0xcfe4f8, 0xffffff);
      lit.add(ball, [0, 1.3, 0], 0.42, 0xdcecfb, 0xffffff);
      lit.add(ring, [0, 1.0, 0], [0.32, 0.32, 0.4], 0xe8475f, 0xe8475f, [
        Math.PI / 2,
        0,
        0,
      ]);
      lit.add(cone, [0, 1.32, 0.38], [0.08, 0.35, 0.08], 0xff8a32, 0xffa04a, [
        Math.PI / 2,
        0,
        0,
      ]);
      for (const s of [-1, 1])
        lit.add(bead, [s * 0.15, 1.44, 0.36], 0.05, 0x23263a);
      lit.add(post, [0, 1.62, 0], [0.42, 0.06, 0.42], 0x3c4a66);
      lit.add(post, [0, 1.66, 0], [0.28, 0.35, 0.28], 0x3c4a66, 0x52658c);
      break;
    case "crystal": {
      const out = theme.id === "night" ? glow : lit;
      const lo = theme.id === "night" ? 0x5a6cf0 : 0x4fa8e8;
      const hi = theme.id === "night" ? 0xc8d4ff : 0xe6fbff;
      out.add(gem, [0, 0, 0], [0.28, 1.4, 0.28], lo, hi);
      out.add(gem, [0.28, 0, 0.1], [0.2, 0.95, 0.2], lo, hi, [0, 0, -0.4]);
      out.add(gem, [-0.26, 0, 0.14], [0.18, 0.8, 0.18], lo, hi, [0.2, 0, 0.45]);
      break;
    }
    case "mound":
      lit.add(ball, [0, 0, 0], [0.95, 0.45, 0.75], 0xcfe4f8, 0xffffff);
      lit.add(ball, [0.6, 0, 0.3], [0.5, 0.3, 0.45], 0xcfe4f8, 0xffffff);
      break;
    case "berries":
      lit.add(ball, [0, 0.28, 0], [0.45, 0.38, 0.45], 0x1f7f5a, 0x4fbf86);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        lit.add(
          dot,
          [Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3],
          0.09,
          0xf0364c,
        );
      }
      break;
  }
  return { lit, glow };
}

/** A round little bird, white here and tinted per instance, facing +z. */
export function createBird(): Paint {
  const p = new Paint();
  p.add(ball, [0, 0.36, 0], [0.34, 0.36, 0.34], 0xd8d8d8, 0xffffff);
  p.add(
    bead,
    [0, 0.42, -0.36],
    [0.13, 0.08, 0.24],
    0xcccccc,
    0xffffff,
    [0.5, 0, 0],
  );
  for (const s of [-1, 1]) {
    p.add(bead, [s * 0.33, 0.34, -0.02], [0.08, 0.19, 0.2], 0xc4c4c4);
    p.add(bead, [s * 0.13, 0.5, 0.27], [0.075, 0.09, 0.06], 0x15151f);
  }
  p.add(cone, [0, 0.41, 0.3], [0.09, 0.2, 0.09], 0xff8a1f, 0xffb03a, [
    Math.PI / 2,
    0,
    0,
  ]);
  p.add(bead, [0, 0.76, 0], [0.05, 0.12, 0.08], 0xffffff);
  return p;
}
