/** Swim: a winding woodland river between grassy banks. */
import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three";
import { mix, Paint, SHAPES, sceneryRandom } from "../paint";
import { THEMES } from "../themes";
import { createPoolMaterial, createRippleTexture } from "../water";
import { type Edge, paintArch, paintLog, type Spot, Workshop } from "./kit";
import { createPath, type TrainingPath } from "./path";
import type { Setting } from "./setting";
import { bankHeight, grass, islandEdge, plant, skirt } from "./trail";

/** Half of the water mesh; its foam line lies 0.8 m further in. */
const HALF = 5.2;
const LAND = 18;
const FROM = -36;
/** Height of the banks above the water. */
const BANK = 0.42;

const theme = THEMES.meadow;
const S = theme.shore;

/** Bends to look at: at most 0.3 rad either way, straight at both ends. */
function heading(d: number, length: number): number {
  const ends = Math.min(1, Math.max(0, d / 40), Math.max(0, (length - d) / 40));
  return 0.3 * ends * Math.sin((d / 112) * Math.PI * 2);
}

function waterStrip(path: TrainingPath, from: number, to: number) {
  const pos: number[] = [];
  const nor: number[] = [];
  const loc: number[] = [];
  const half = (to - from) / 2;
  const mid = (to + from) / 2;
  const v = new Vector3();
  const add = (x: number, d: number) => {
    path.place(v, x, d, 0);
    pos.push(v.x, v.y, v.z);
    nor.push(0, 1, 0);
    loc.push(x, mid - d, HALF, half);
  };
  const step = 1.5;
  for (let d = from; d < to; d += step) {
    const e = Math.min(to, d + step);
    for (const [x, k] of [
      [-HALF, d],
      [HALF, d],
      [HALF, e],
      [-HALF, d],
      [HALF, e],
      [-HALF, e],
    ] as const)
      add(x, k);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("aPool", new Float32BufferAttribute(loc, 4));
  return g;
}

/** Two foam arms spreading behind the swimmer. */
function wakeShape(): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const n = 10;
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const row = (t: number) => {
        const z = 0.1 + t * 4.2;
        const x = s * (0.45 + t * 1.5);
        const w = 0.1 + 0.2 * t;
        return { a: [x - w, z], b: [x + w, z], o: 0.85 * (1 - t) ** 1.2 };
      };
      const p = row(i / n);
      const q = row((i + 1) / n);
      for (const [at, o] of [
        [p.a, p.o],
        [p.b, p.o],
        [q.b, q.o],
        [p.a, p.o],
        [q.b, q.o],
        [q.a, q.o],
      ] as const) {
        pos.push(at[0] ?? 0, 0, at[1] ?? 0);
        col.push(1, 1, 1, o);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 4));
  return g;
}

function paintReeds(): Paint {
  const p = new Paint();
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const r = 0.1 + i * 0.06;
    const h = 1.1 + ((i * 0.37) % 1) * 0.8;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    p.add(SHAPES.blade, [x, -0.3, z], [0.075, h, 0.075], 0x2f8f45, 0xb6e85a, [
      Math.sin(a) * 0.16,
      0,
      -Math.cos(a) * 0.16,
    ]);
    if (i % 2 === 0) {
      p.add(SHAPES.post, [x, 0, z], [0.03, h + 0.2, 0.03], 0x5fae3f);
      p.add(SHAPES.bead, [x, h + 0.2, z], [0.09, 0.26, 0.09], 0x7a4526);
    }
  }
  return p;
}

function paintPad(flower: boolean): Paint {
  const p = new Paint();
  p.add(SHAPES.dome, [0, 0.02, 0], [0.55, 0.05, 0.5], 0x2f9a4a, 0x63cf5a);
  p.add(SHAPES.dome, [0.6, 0.02, 0.35], [0.34, 0.05, 0.32], 0x2f9a4a, 0x7ddc5f);
  if (flower)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047;
      p.add(
        SHAPES.bead,
        [Math.cos(a) * 0.15, 0.17, Math.sin(a) * 0.15],
        [0.14, 0.1, 0.14],
        0xff9cc8,
        0xffffff,
      );
    }
  return p;
}

export function createRiver(length: number): Setting {
  const path = createPath(length, (d) => ({
    yaw: heading(d, length),
    pitch: 0,
  }));
  const work = new Workshop(path);
  const to = length + 62;
  const rnd = sceneryRandom(881);
  const height = (x: number, d: number) => BANK + bankHeight(x, d, 6.5);

  const across = [16.5, 13, 10.5, 8.4, 6.8];
  const sides = (s: number) =>
    work.ground(
      FROM,
      to,
      1.8,
      () => new Paint(),
      (d) => {
        const end = islandEdge(d, s, LAND);
        const row: Edge[] = [
          ...skirt(s * end, height(end, d)).reverse(),
          ...across.map((x): Edge => {
            const at = s * Math.min(x, end - 0.2);
            return [at, height(at, d), grass(at, d)];
          }),
          [s * 5.75, BANK + 0.05, theme.ground.rim],
          [s * 5.6, BANK - 0.12, S.dry],
          [s * 4.9, 0.1, S.dry],
          [s * 4.4, -0.12, S.wet],
          [s * 3.3, -0.9, mix(S.wet, S.bed, 0.8)],
          [0, -1.3, S.bed],
        ];
        return s < 0 ? row : row.reverse();
      },
    );
  sides(-1);
  sides(1);

  const ripple = work.own(createRippleTexture());
  const water = createPoolMaterial(theme, ripple);
  work.own(water.material);
  const surface = work.mesh(waterStrip(path, FROM, to), false, water.material);
  surface.renderOrder = 1;

  // Reeds and lily pads keep to the edge of the water.
  const reeds: Spot[] = [];
  const pads: Spot[][] = [[], []];
  for (const s of [-1, 1])
    for (let d = FROM + 3; d < to - 3; d += 2.6 + rnd() * 3.4) {
      if (rnd() < 0.72)
        for (let i = 0; i < 2 + rnd() * 2; i++)
          reeds.push({
            x: s * (4.85 + rnd() * 0.7),
            d: d + i * 0.7,
            h: 0.1,
            size: 0.8 + rnd() * 0.4,
            turn: rnd() * 6,
          });
      else
        pads[rnd() < 0.45 ? 1 : 0]?.push({
          x: s * (4.55 + rnd() * 0.1),
          d,
          h: 0.02,
          size: 0.75 + rnd() * 0.2,
          turn: s > 0 ? 0.4 : 2.6,
        });
    }
  work.scatter(paintReeds(), reeds, false);
  pads.forEach((list, i) => {
    work.scatter(paintPad(i === 1), list, false);
  });
  plant(work, rnd, FROM + 2, to - 4, height, [
    {
      kinds: ["birch", "tree", "birch"],
      every: 5.4,
      near: 8.4,
      far: 10.5,
      size: 1.15,
      shadow: true,
    },
    {
      kinds: ["tree", "birch"],
      every: 4.8,
      near: 12.5,
      far: 16,
      size: 1.4,
      shadow: true,
    },
    {
      kinds: ["bush", "mushroom"],
      every: 8,
      near: 7.4,
      far: 9.4,
      size: 0.8,
      shadow: false,
    },
    {
      kinds: ["flowers", "tuft", "flowers"],
      every: 1.9,
      near: 6.2,
      far: 8.4,
      size: 1,
      shadow: false,
    },
  ]);

  const arch = new Paint();
  paintArch(arch, {
    half: 5.7,
    post: 0x8a5230,
    postLight: 0xd49a5e,
    leafLow: 0x2f9a3a,
    leafHigh: 0x9ae650,
    foot: 0.2,
  });
  work.stand(arch, length);

  const log = new Paint();
  paintLog(log, 0x9a5a30, 0xc98449, 0xffe2b0, 0.44);
  log.add(SHAPES.ball, [-0.35, 0.8, 0], [0.42, 0.13, 0.32], 0x3f9a3a, 0x8fdc4a);
  log.add(SHAPES.dome, [0, 0.33, 0], [1.6, 0.04, 0.72], 0xe9fdff);
  const rock = new Paint();
  rock.add(SHAPES.dome, [0, 0.04, 0], [1, 0.04, 0.98], 0xf2feff);
  rock.add(SHAPES.ball, [0, 0.2, 0], [0.76, 0.86, 0.74], 0x5c6391, 0xb9c0de);
  rock.add(
    SHAPES.ball,
    [0.42, 0.1, 0.3],
    [0.4, 0.42, 0.36],
    0x5c6391,
    0xa6aed2,
  );
  rock.add(
    SHAPES.ball,
    [-0.1, 0.92, 0.05],
    [0.42, 0.16, 0.38],
    0x4fa045,
    0x9be04f,
  );

  const wakePaint = work.own(
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: 2,
    }),
  );
  const wake = new Mesh(work.own(wakeShape()), wakePaint);
  wake.renderOrder = 2;
  work.group.add(wake);

  return {
    path,
    theme,
    work,
    environment: { floorY: -16, cloudY: -7, zRange: [30, -length - 60] },
    obstacles: {
      log: {
        shape: log,
        h: -0.36,
        bob: 0.07,
        puff: { kind: "splash" },
      },
      bush: { shape: rock, h: 0, bob: 0, puff: { kind: "splash" } },
    },
    pickup: { h: 0.5, bob: 0.13 },
    cameraHeight: 1,
    phase: () => "swim",
    trail(fx, at, dt) {
      fx.trail("bubbles", at, dt);
      fx.trail("splash", at, dt * 0.8);
    },
    update(_dt, focus) {
      water.time.value = focus.time;
      path.place(wake.position, focus.x, focus.d, 0.05);
      path.turn(wake.quaternion, focus.d);
      wake.scale.set(1 + 0.06 * Math.sin(focus.time * 9), 1, 1);
    },
  };
}
