/**
 * Pooled particles: every effect is one Points object, so one draw call.
 * `burst` throws a handful at once; `trail` is called every frame and emits
 * at a steady rate.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Points,
  ShaderMaterial,
  Vector2,
} from "three";
import type { Critter, ThemeId } from "../core/types";
import { isCalm } from "./calm";
import { friendStyle } from "./critters/pattern";
import type { Spot } from "./environment";

export type ParticleKind =
  | "dust"
  | "splash"
  | "leaves"
  | "confetti"
  | "sparkle"
  | "bubbles"
  | "snow"
  | "mud"
  | "firework"
  /** The family hears a cheer. */
  | "hearts"
  /** The trails of a cheer dash. */
  | "dash"
  | "perfect"
  | FriendTrail;

/** What a good friend leaves behind, from the world it comes from. */
type FriendTrail = `friend-${ThemeId}`;

/** The sparkle trail a critter wears, or null. */
export function friendTrail({ speciesId, looks }: Critter): FriendTrail | null {
  return looks?.includes("trail")
    ? `friend-${friendStyle(speciesId).world}`
    : null;
}

export interface Effects {
  readonly object: Points;
  /** `colour` replaces the usual colours of the kind. */
  burst(
    kind: ParticleKind,
    position: Spot,
    amount?: number,
    colour?: number,
  ): void;
  /** Call each frame while it lasts; `dt` keeps the rate steady. */
  trail(kind: ParticleKind, position: Spot, dt?: number): void;
  /** Drop every live particle (new race). */
  clear(): void;
  update(dt: number): void;
  dispose(): void;
}

export interface EffectsOptions {
  capacity?: number;
  /** Colour of running dust, from the theme. */
  dust?: number;
  /** Nearer to the camera than this they shrink away, to hide nobody (metres). */
  clear?: number;
}

/** The trail of a critter that stands still at the origin, all round it. */
export function twinkle(fx: Effects, kind: FriendTrail, dt: number): void {
  const a = Math.random() * Math.PI * 2;
  const y = 0.4 + Math.random() * 1.3;
  // Behind it more than before its face.
  fx.trail(kind, { x: Math.cos(a) * 1.25, y, z: Math.sin(a) * 0.8 - 0.75 }, dt);
}

/** Shape numbers in the fragment shader. */
const DISC = 0;
const LEAF = 1;
const PAPER = 2;
const STAR = 3;
const RING = 4;
const FLOWER = 5;
const FLAKE = 6;
const HEART = 7;

interface Recipe {
  shape: number;
  colours: readonly number[];
  burst: number;
  /** Particles a second for a trail. */
  rate: number;
  life: number;
  size: number;
  /** Size at the end of life, as a share of the start. */
  grow: number;
  /** Sideways speed, upward speed and spread of the start point. */
  out: number;
  up: number;
  spread: number;
  gravity: number;
  drag: number;
  alpha: number;
  /** Flies out to all sides, up and down alike. */
  ball?: boolean;
}

/** All friend trails float up a little and twinkle out. */
const friend = (shape: number, colours: readonly number[]): Recipe => ({
  shape,
  colours,
  burst: 16,
  rate: 15,
  life: 1.15,
  size: 0.46,
  grow: 0.35,
  out: 0.8,
  up: 0.75,
  spread: 0.5,
  gravity: -0.15,
  drag: 1.4,
  alpha: 1,
});

const RECIPES: Record<ParticleKind, Recipe> = {
  "friend-meadow": friend(FLOWER, [0xff8fc0, 0xffffff, 0xffe04d]),
  "friend-beach": friend(RING, [0xffffff, 0x9ff2ff, 0xffb8e0]),
  "friend-autumn": friend(LEAF, [0xff5b2e, 0xffb32e, 0xffe04d]),
  "friend-canyon": friend(STAR, [0xffd23f, 0xff9a3c, 0xfff3c0]),
  "friend-snow": friend(FLAKE, [0xffffff, 0xbfeaff, 0x8fd4ff]),
  "friend-night": friend(STAR, [0xc9a6ff, 0x9ff0ff, 0xfff3a8]),
  dust: {
    shape: DISC,
    colours: [0xfff0c8],
    burst: 10,
    rate: 9,
    life: 0.5,
    size: 0.5,
    grow: 1.9,
    out: 0.7,
    up: 0.9,
    spread: 0.25,
    gravity: 0,
    drag: 3,
    alpha: 0.9,
  },
  splash: {
    shape: DISC,
    colours: [0xffffff, 0xd8fbff, 0x9befff],
    burst: 26,
    rate: 22,
    life: 0.6,
    size: 0.3,
    grow: 0.5,
    out: 2.6,
    up: 4.6,
    spread: 0.35,
    gravity: 13,
    drag: 0.6,
    alpha: 0.95,
  },
  leaves: {
    shape: LEAF,
    colours: [0xf0503a, 0xff9a34, 0xffd743, 0xd8702a],
    burst: 14,
    rate: 5,
    life: 3.2,
    size: 0.34,
    grow: 1,
    out: 1.1,
    up: 0.6,
    spread: 0.6,
    gravity: 1.1,
    drag: 0.9,
    alpha: 1,
  },
  confetti: {
    shape: PAPER,
    colours: [0xff5f7a, 0xffd23f, 0x4fc3f7, 0x7be07b, 0xb57bee, 0xffffff],
    burst: 90,
    rate: 30,
    life: 2.4,
    size: 0.32,
    grow: 0.9,
    out: 4,
    up: 8.5,
    spread: 1.6,
    gravity: 7,
    drag: 1.4,
    alpha: 1,
  },
  sparkle: {
    shape: STAR,
    colours: [0xfff3a8, 0xffffff, 0xffd86a],
    burst: 14,
    rate: 8,
    life: 0.9,
    size: 0.5,
    grow: 0.2,
    out: 1.6,
    up: 1.6,
    spread: 0.5,
    gravity: 0,
    drag: 1.6,
    alpha: 1,
  },
  bubbles: {
    shape: RING,
    colours: [0xffffff, 0xd4f8ff],
    burst: 10,
    rate: 3,
    life: 1,
    size: 0.24,
    grow: 1.5,
    out: 0.5,
    up: 0.5,
    spread: 0.45,
    gravity: -0.4,
    drag: 1,
    alpha: 0.55,
  },
  snow: {
    shape: DISC,
    colours: [0xffffff],
    burst: 20,
    rate: 14,
    life: 4,
    size: 0.17,
    grow: 1,
    out: 0.6,
    up: -0.9,
    spread: 0.5,
    gravity: 0.25,
    drag: 0.2,
    alpha: 0.95,
  },
  mud: {
    shape: DISC,
    colours: [0x6b4124, 0x7d5030, 0x54321b],
    burst: 14,
    rate: 26,
    life: 0.55,
    size: 0.34,
    grow: 0.7,
    out: 2.6,
    up: 4.2,
    spread: 0.35,
    gravity: 13,
    drag: 0.5,
    alpha: 1,
  },
  firework: {
    shape: STAR,
    colours: [0xffd86a, 0xff8fd0, 0x8fe8ff, 0xa8ff9a],
    burst: 70,
    rate: 30,
    life: 1.5,
    size: 0.75,
    grow: 0.35,
    out: 6.5,
    up: 6.5,
    spread: 0.1,
    gravity: 1.6,
    drag: 1.5,
    alpha: 1,
    ball: true,
  },
  hearts: {
    shape: HEART,
    colours: [0xff5f8f, 0xff7fb0, 0xffd23f],
    burst: 4,
    rate: 8,
    life: 1,
    size: 0.62,
    grow: 0.7,
    out: 0.9,
    up: 2.4,
    spread: 0.45,
    gravity: 0,
    drag: 1.2,
    alpha: 1,
  },
  dash: {
    shape: STAR,
    colours: [0xff7fb0, 0xffd23f, 0xffffff],
    burst: 20,
    rate: 70,
    life: 0.75,
    size: 0.72,
    grow: 0.25,
    out: 0.9,
    up: 0.7,
    spread: 0.5,
    gravity: 0,
    drag: 2,
    alpha: 1,
  },
  perfect: {
    shape: STAR,
    colours: [0xffd23f, 0xff5f7a, 0x4fc3f7, 0x7be07b, 0xb57bee, 0xffffff],
    burst: 26,
    rate: 110,
    life: 0.95,
    size: 0.85,
    grow: 0.25,
    out: 1.2,
    up: 1,
    spread: 0.6,
    gravity: 0,
    drag: 2,
    alpha: 1,
  },
};

/** Most confetti pieces at once with calm effects. */
const CALM_CONFETTI = 8;
/** Trails of which only a share is left with calm effects. */
const CALMED = /^(dash|perfect|friend-)/;
const CALM_TRAIL = 0.3;

export function createEffects(opts: EffectsOptions = {}): Effects {
  const cap = opts.capacity ?? 560;
  const pos = new Float32Array(cap * 3);
  const col = new Float32Array(cap * 4);
  /** Size in metres, shape, turn. */
  const look = new Float32Array(cap * 3);
  const vel = new Float32Array(cap * 3);
  const age = new Float32Array(cap).fill(1e9);
  const life = new Float32Array(cap).fill(1);
  const spin = new Float32Array(cap);
  const base = new Float32Array(cap);
  const kinds: ParticleKind[] = new Array(cap).fill("dust");
  let next = 0;
  let live = 0;

  const geometry = new BufferGeometry();
  const attr = (name: string, a: Float32Array, n: number) => {
    const b = new BufferAttribute(a, n);
    b.setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, b);
    return b;
  };
  const aPos = attr("position", pos, 3);
  const aCol = attr("aColor", col, 4);
  const aLook = attr("aLook", look, 3);

  const pixels = { value: 1 };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uPixels: pixels, uClear: { value: opts.clear ?? 0 } },
    vertexShader: `
attribute vec4 aColor;
attribute vec3 aLook;
uniform float uPixels;
uniform float uClear;
varying vec4 vColor;
varying vec2 vLook;
void main() {
  vColor = aColor;
  vLook = aLook.yz;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aColor.a > 0.0 ? aLook.x * uPixels / max(0.5, -mv.z) : 0.0;
  if (uClear > 0.0) gl_PointSize *= smoothstep(0.5, 1.0, -mv.z / uClear);
}`,
    fragmentShader: `
varying vec4 vColor;
varying vec2 vLook;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float c = cos(vLook.y), s = sin(vLook.y);
  p = mat2(c, s, -s, c) * p;
  float a;
  if (vLook.x < 0.5) a = 1.0 - smoothstep(0.75, 1.0, length(p));
  else if (vLook.x < 1.5) {
    vec2 q = vec2(abs(p.x) + 0.45, p.y);
    a = 1.0 - smoothstep(0.92, 1.0, length(q));
  } else if (vLook.x < 2.5) {
    vec2 q = abs(p) / vec2(0.65, max(0.15, 0.45 * abs(sin(vLook.y * 1.7))));
    a = 1.0 - smoothstep(0.9, 1.0, max(q.x, q.y));
  } else if (vLook.x < 3.5) {
    vec2 q = sqrt(abs(p));
    a = 1.0 - smoothstep(0.85, 1.0, q.x + q.y);
  } else if (vLook.x < 4.5) a = smoothstep(0.2, 0.1, abs(length(p) - 0.78));
  else if (vLook.x < 6.5) {
    // Five petals, or six thin arms.
    bool petals = vLook.x < 5.5;
    float k = 0.5 + 0.5 * cos(atan(p.y, p.x) * (petals ? 5.0 : 6.0));
    float r = petals ? 0.5 + 0.42 * k : 0.2 + 0.75 * k * k * k;
    a = 1.0 - smoothstep(r - 0.08, r + 0.04, length(p));
  } else {
    vec2 q = vec2(abs(p.x), 0.15 - p.y);
    a = 1.0 - smoothstep(0.74, 0.82, length(vec2(q.x, q.y * 1.1 - 0.62 * sqrt(q.x))));
  }
  if (a * vColor.a < 0.02) discard;
  gl_FragColor = vec4(vColor.rgb, a * vColor.a);
  #include <colorspace_fragment>
}`,
  });
  const object = new Points(geometry, material);
  object.frustumCulled = false;
  object.visible = false;
  object.renderOrder = 10;
  const size = new Vector2();
  object.onBeforeRender = (renderer, _scene, camera) => {
    renderer.getDrawingBufferSize(size);
    const e = camera.projectionMatrix.elements[5] ?? 1;
    pixels.value = (size.y * e) / 2;
    material.uniformsNeedUpdate = true;
  };

  const c = new Color();
  const spread = (r: number) => (Math.random() * 2 - 1) * r;
  const emit = (kind: ParticleKind, p: Spot, push: number, colour?: number) => {
    const r = RECIPES[kind];
    const i = next;
    next = (next + 1) % cap;
    age[i] = 0;
    life[i] = r.life * (0.7 + Math.random() * 0.6);
    base[i] = r.size * (0.65 + Math.random() * 0.7);
    spin[i] =
      r.shape === DISC || r.shape === STAR || r.shape === HEART ? 0 : spread(6);
    kinds[i] = kind;
    pos[i * 3] = p.x + spread(r.spread);
    pos[i * 3 + 1] = p.y + spread(r.spread * 0.3);
    pos[i * 3 + 2] = p.z + spread(r.spread);
    const a = Math.random() * Math.PI * 2;
    // Height on a ball, whose rim is narrower the further from the middle.
    const high = r.ball ? spread(1) : 0;
    const wide = r.ball
      ? Math.sqrt(1 - high * high) * (0.85 + Math.random() * 0.15)
      : Math.sqrt(Math.random());
    const out = r.out * wide * push;
    vel[i * 3] = Math.cos(a) * out;
    vel[i * 3 + 1] = r.up * (r.ball ? high : 0.5 + Math.random() * 0.6) * push;
    vel[i * 3 + 2] = Math.sin(a) * out;
    const pick = r.colours[Math.floor(Math.random() * r.colours.length)];
    c.set(
      colour ??
        (kind === "dust" ? (opts.dust ?? pick ?? 0) : (pick ?? 0xffffff)),
    );
    col[i * 4] = c.r;
    col[i * 4 + 1] = c.g;
    col[i * 4 + 2] = c.b;
    look[i * 3 + 1] = r.shape;
    // Hearts stay upright.
    look[i * 3 + 2] = r.shape === HEART ? spread(0.35) : Math.random() * 6.28;
  };

  return {
    object,
    burst(kind, position, amount, colour) {
      let n = amount ?? RECIPES[kind].burst;
      // Calm effects: a sprinkle of confetti, not a flood.
      if (kind === "confetti" && isCalm()) n = Math.min(n, CALM_CONFETTI);
      for (let k = 0; k < n; k++) emit(kind, position, 1, colour);
    },
    trail(kind, position, dt = 1 / 60) {
      let n = RECIPES[kind].rate * dt;
      if (CALMED.test(kind) && isCalm()) n *= CALM_TRAIL;
      // Fractions become chances, so callers need no timers.
      for (; n > 0; n -= 1) if (Math.random() < n) emit(kind, position, 0.45);
    },
    clear() {
      age.fill(1e9);
    },
    update(dt) {
      live = 0;
      for (let i = 0; i < cap; i++) {
        const now = (age[i] as number) + dt;
        age[i] = now;
        const t = now / (life[i] as number);
        if (t >= 1) {
          col[i * 4 + 3] = 0;
          continue;
        }
        live++;
        const r = RECIPES[kinds[i] as ParticleKind];
        const keep = Math.exp(-r.drag * dt);
        for (let k = 0; k < 3; k++) {
          const j = i * 3 + k;
          let v = (vel[j] as number) * keep;
          if (k === 1) v -= r.gravity * dt;
          vel[j] = v;
          pos[j] = (pos[j] as number) + v * dt;
        }
        if (r.shape === LEAF)
          pos[i * 3] =
            (pos[i * 3] as number) + Math.sin((age[i] as number) * 3 + i) * dt;
        col[i * 4 + 3] = r.alpha * Math.min(1, (1 - t) * 2.5);
        look[i * 3] = (base[i] as number) * (1 + (r.grow - 1) * t);
        look[i * 3 + 2] =
          (look[i * 3 + 2] as number) + (spin[i] as number) * dt;
      }
      object.visible = live > 0;
      if (live > 0)
        aPos.needsUpdate = aCol.needsUpdate = aLook.needsUpdate = true;
    },
    dispose() {
      object.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
