/** What habitat items are made with: shared materials, water and moving parts. */
import {
  BufferAttribute,
  type BufferGeometry,
  CircleGeometry,
  DataTexture,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
import type { ParticleKind } from "../effects";
import type { Spot } from "../environment";
import { THEMES } from "../themes";
import { createPoolMaterial, createRippleTexture, POOL_CORNER } from "../water";
import { Clay, type V3 } from "./clay";

/** Throws particles; `at` is in the item's own space. */
export type Puff = (
  kind: ParticleKind,
  at: Spot,
  amount: number,
  colour?: number,
) => void;

/** Called each frame with the scene's time and the frame length (seconds). */
export type Idle = (time: number, dt: number, puff: Puff) => void;

/** White and blue streaks that run down a sheet of falling water. */
function createFallTexture(): DataTexture {
  const w = 32;
  const h = 64;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = (x / w) * Math.PI * 2;
      const b = (y / h) * Math.PI * 2;
      const s =
        0.5 +
        0.3 * Math.sin(a * 3 + Math.sin(b) * 0.8) +
        0.28 * Math.sin(a * 5 + b + Math.sin(b * 2) * 0.7);
      const k = Math.min(1, Math.max(0, (s - 0.35) * 1.7));
      const i = (y * w + x) * 4;
      data[i] = 70 + 180 * k;
      data[i + 1] = 200 + 54 * k;
      data[i + 2] = 240 + 15 * k;
      data[i + 3] = 255;
    }
  const t = new DataTexture(data, w, h);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = t.minFilter = LinearFilter;
  t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Materials shared by all items of one scene. */
export function createHabitatArt() {
  const ripple = createRippleTexture();
  const pool = createPoolMaterial(THEMES.meadow, ripple);
  const falling = createFallTexture();
  const lit = new MeshLambertMaterial({ vertexColors: true });
  const glow = new MeshBasicMaterial({ vertexColors: true });
  const fall = new MeshLambertMaterial({ map: falling, side: 2 });
  return {
    lit,
    glow,
    fall,
    water: pool.material,
    update(time: number) {
      pool.time.value = time;
      falling.offset.y = time * 0.9;
    },
    dispose() {
      for (const x of [ripple, falling, lit, glow, fall, pool.material])
        x.dispose();
    },
  };
}
export type HabitatArt = ReturnType<typeof createHabitatArt>;

export interface PartOptions {
  /** False for small or flying things: saves a draw call. */
  shadow?: boolean;
  glow?: boolean;
  parent?: Object3D;
}

/** The workbench of one item. */
export class Kit {
  readonly root = new Group();
  /** Everything that never moves. */
  readonly still = new Clay();
  /** Still things that shine by themselves. */
  readonly shine = new Clay();
  private readonly shapes: BufferGeometry[] = [];

  /** `picture` is true for a small picture: no long strings or far ends. */
  constructor(
    private readonly art: HabitatArt,
    readonly picture = false,
  ) {}

  /** A moving part of its own; turn, move or scale the answer. */
  part(clay: Clay, at: V3, opt: PartOptions = {}): Mesh {
    const m = new Mesh(clay.build(), opt.glow ? this.art.glow : this.art.lit);
    m.position.set(...at);
    m.castShadow = opt.shadow !== false && !opt.glow;
    m.receiveShadow = !opt.glow;
    this.shapes.push(m.geometry);
    (opt.parent ?? this.root).add(m);
    return m;
  }

  /** Round water with a foam edge, lying at `at`. */
  water(at: V3, rx: number, rz: number): void {
    // The pool shader wants local place and half size; its foam starts 1.8 out.
    const g = new CircleGeometry(1.4, 40).rotateX(-Math.PI / 2);
    const p = g.getAttribute("position");
    const pool = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++)
      pool.set([p.getX(i), p.getZ(i), POOL_CORNER, POOL_CORNER], i * 4);
    g.setAttribute("aPool", new BufferAttribute(pool, 4));
    g.scale(rx / 1.4, 1, rz / 1.4);
    this.sheet(g, at, this.art.water);
  }

  /** Falling water down a line of [y, z] points. */
  fall(at: V3, width: number, line: readonly (readonly [number, number])[]) {
    const n = line.length - 1;
    const g = new PlaneGeometry(width, 1, 4, n);
    const p = g.getAttribute("position");
    const uv = g.getAttribute("uv");
    for (let i = 0; i < p.count; i++) {
      const row = Math.floor(i / 5);
      const [y, z] = line[row] as readonly [number, number];
      const x = p.getX(i) / width;
      p.setXYZ(i, p.getX(i) * (1 + 0.25 * (row / n)), y, z - x * x * 0.3);
      uv.setXY(i, x + 0.5, (1 - row / n) * 0.8);
    }
    g.computeVertexNormals();
    this.sheet(g, at, this.art.fall);
  }

  private sheet(
    g: BufferGeometry,
    at: V3,
    material: MeshLambertMaterial,
  ): void {
    const m = new Mesh(g, material);
    m.position.set(...at);
    m.receiveShadow = true;
    this.shapes.push(g);
    this.root.add(m);
  }

  /**
   * Bakes the still parts. Call once, after building. `ground` gives the
   * height of the ground, for items that lie over a stretch of it.
   */
  finish(ground?: (x: number, z: number) => number): void {
    for (const clay of [this.still, this.shine]) {
      if (clay.empty) continue;
      const m = this.part(clay, [0, 0, 0], { glow: clay === this.shine });
      if (!ground) continue;
      const p = m.geometry.getAttribute("position");
      for (let i = 0; i < p.count; i++)
        p.setY(i, p.getY(i) + ground(p.getX(i), p.getZ(i)));
    }
  }

  dispose(): void {
    this.root.removeFromParent();
    for (const g of this.shapes) g.dispose();
  }
}
