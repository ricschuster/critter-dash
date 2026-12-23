/**
 * A box of one of the four kinds, on a bit of grass. It drops in, does its own
 * dance when tapped, and bursts open. The canvas is see-through, so the screen
 * behind it sets the sky.
 */
import {
  AdditiveBlending,
  CanvasTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import type { BoxKind } from "../core/boxKinds";
import type { FestivalId } from "../core/season";
import { BODY, boxPaint, LID_AT } from "./boxModels";
import { isCalm } from "./calm";
import { createEffects, type ParticleKind } from "./effects";
import { setupRenderer } from "./environment";
import { Paint, SHAPES } from "./paint";

export interface BoxScene {
  /** Shakes, then bursts; `onBurst` is called as the lid flies off. */
  open(onBurst: () => void): void;
  /** Drops a box in: the next one, or another kind. */
  show(kind: BoxKind, festival: FestivalId): void;
  dispose(): void;
}

const DROP_FROM = 7;
const GRAVITY = 34;

interface Show {
  /** Seconds from the tap to the burst, and with calm effects. */
  build: number;
  calmBuild: number;
  /** Tint of the rays, and how strong they are around the closed box. */
  rays: number;
  glow: number;
  /** What flies out, and how much of it. */
  burst: readonly (readonly [ParticleKind, number, colour?: number])[];
  /** Sparks round the closed box. */
  trail?: ParticleKind;
}

const SHOWS: Record<Exclude<BoxKind, "festival">, Show> = {
  surprise: {
    build: 0.8,
    calmBuild: 0.8,
    rays: 0xffffff,
    glow: 0,
    burst: [
      ["confetti", 120],
      ["sparkle", 24],
    ],
  },
  cute: {
    build: 1.1,
    calmBuild: 0.8,
    rays: 0xffb3dc,
    glow: 0,
    burst: [
      ["hearts", 34],
      ["friend-meadow", 30],
      ["confetti", 40, 0xffc0da],
    ],
  },
  legendary: {
    build: 2.5,
    calmBuild: 1.3,
    rays: 0xffd98a,
    glow: 0.42,
    burst: [
      ["firework", 90, 0xffd86a],
      ["confetti", 90, 0xffd23f],
      ["sparkle", 40],
    ],
    trail: "sparkle",
  },
};

const FESTIVE: Record<FestivalId, Pick<Show, "rays" | "burst" | "trail">> = {
  winter: {
    rays: 0xcfeaff,
    burst: [
      ["friend-snow", 60],
      ["snow", 60],
      ["confetti", 40, 0xffffff],
    ],
    trail: "snow",
  },
  spring: {
    rays: 0xfff0a0,
    burst: [
      ["friend-meadow", 70],
      ["confetti", 60],
    ],
  },
  summer: {
    rays: 0xa8f4ff,
    burst: [
      ["friend-beach", 50],
      ["splash", 50],
      ["confetti", 40],
    ],
  },
  lantern: {
    rays: 0xffb04a,
    burst: [
      ["leaves", 40],
      ["friend-night", 40],
      ["confetti", 40, 0xff9a34],
    ],
  },
};

const showOf = (kind: BoxKind, festival: FestivalId): Show =>
  kind === "festival"
    ? { build: 1.3, calmBuild: 0.8, glow: 0, ...FESTIVE[festival] }
    : SHOWS[kind];

/** More gold in the sky after a Legendary Box, seconds after the burst. */
const ENCORES = [0.45, 0.95] as const;

function buildGround(): Paint {
  const paint = new Paint();
  const round = new SphereGeometry(1, 40, 14).toNonIndexed();
  paint.add(round, [0, -0.42, 0], [3.1, 0.44, 3.1], 0x63c23c, 0x9ae552);
  paint.add(round, [0, -0.62, 0], [3.2, 0.42, 3.2], 0x4da32e, 0x74cf43);
  paint.add(round, [0, -1.15, 0], [2.7, 0.95, 2.7], 0x9a5a30, 0xc98549);
  for (const [x, z, c] of [
    [-2.1, 1.2, 0xffffff],
    [2.2, 0.9, 0xffd23f],
    [1.8, 1.6, 0xff8fb0],
    [-1.7, 1.8, 0xffd23f],
  ] as const) {
    const y = -0.42 + 0.44 * Math.sqrt(1 - (x * x + z * z) / 3.1 ** 2);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      paint.add(
        SHAPES.dot,
        [x + Math.cos(a) * 0.1, y + 0.1, z + Math.sin(a) * 0.1],
        [0.08, 0.05, 0.08],
        c,
      );
    }
    paint.add(SHAPES.dot, [x, y + 0.13, z], 0.06, 0xff9a34);
  }
  return paint;
}

const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** Soft rays from the middle, fading to nothing at the rim. */
function rayTexture(): CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext("2d");
  if (c) {
    const half = size / 2;
    const fade = c.createRadialGradient(half, half, 0, half, half, half);
    fade.addColorStop(0, "rgba(255,255,240,1)");
    fade.addColorStop(0.3, "rgba(255,240,150,0.75)");
    fade.addColorStop(1, "rgba(255,220,90,0)");
    c.fillStyle = fade;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const reach = half * (i % 2 ? 1 : 0.8);
      c.beginPath();
      c.moveTo(half, half);
      c.lineTo(
        half + Math.cos(a - 0.12) * reach,
        half + Math.sin(a - 0.12) * reach,
      );
      c.lineTo(
        half + Math.cos(a + 0.12) * reach,
        half + Math.sin(a + 0.12) * reach,
      );
      c.fill();
    }
    const core = c.createRadialGradient(half, half, 0, half, half, half * 0.5);
    core.addColorStop(0, "rgba(255,250,220,1)");
    core.addColorStop(1, "rgba(255,230,120,0)");
    c.fillStyle = core;
    c.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createBoxScene(
  container: HTMLElement,
  first: BoxKind,
  firstFestival: FestivalId,
): BoxScene {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  setupRenderer(renderer);
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const sun = new DirectionalLight(0xfff0d0, 2.6);
  sun.position.set(-4, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, {
    left: -5,
    right: 5,
    top: 5,
    bottom: -5,
    far: 25,
  });
  scene.add(new HemisphereLight(0xffffff, 0xc9b0ff, 1.7), sun);

  const material = new MeshLambertMaterial({ vertexColors: true });
  const mesh = (paint: Paint) => {
    const m = new Mesh(paint.build(), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const ground = mesh(buildGround());
  let kind = first;
  let festival = firstFestival;
  let plan = showOf(kind, festival);
  let paint = boxPaint(kind, festival);
  const body = mesh(paint.body);
  const lid = mesh(paint.lid);
  const box = new Group();
  box.add(body, lid);
  const become = (next: BoxKind, during: FestivalId) => {
    if (next === kind && (during === festival || next !== "festival")) return;
    kind = next;
    festival = during;
    plan = showOf(kind, festival);
    paint = boxPaint(kind, festival);
    body.geometry.dispose();
    lid.geometry.dispose();
    body.geometry = paint.body.build();
    lid.geometry = paint.lid.build();
  };
  const rays = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({
      map: rayTexture(),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const effects = createEffects();
  scene.add(ground, box, rays, effects.object);

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w > h;
    // The prize shows above the box, or to its right.
    const at = wide ? { x: 0.27, y: 0.58 } : { x: 0.5, y: 0.7 };
    camera.setViewOffset(
      w,
      h,
      Math.round((0.5 - at.x) * w),
      Math.round((0.5 - at.y) * h),
      w,
      h,
    );
    // The grass is 6.4 across and the box with its lid about 3 high.
    const high = Math.max(wide ? 5.6 : 9, 6.7 / camera.aspect / (wide ? 2 : 1));
    const far = high / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(0, 1.1 + far * 0.3, far * 0.95);
    camera.lookAt(0, 1.1, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  type Stage = "drop" | "rest" | "shake" | "open";
  let stage: Stage = "drop";
  /** Seconds in this stage. */
  let since = 0;
  let height = DROP_FROM;
  let speed = 0;
  /** Squash of the box, 0 at rest; a spring brings it back. */
  let squash = 0;
  let squashSpeed = 0;
  let glow = 0;
  let onBurst: (() => void) | null = null;
  const lidPace = { x: 0, y: 0 };

  /** Encores of the burst still to come. */
  let encores: number[] = [];
  const calm = isCalm();

  const enter = (s: Stage) => {
    stage = s;
    since = 0;
  };
  const closeLid = () => {
    lid.visible = true;
    lid.position.set(0, LID_AT, 0);
    lid.rotation.set(0, 0, 0);
  };
  closeLid();

  const burst = () => {
    enter("open");
    lidPace.x = 1.9;
    lidPace.y = 13;
    squash = -0.32;
    for (const [what, amount, colour] of plan.burst) {
      const high = what === "confetti" ? 0 : what === "firework" ? 1.3 : 0.4;
      const at = { x: 0, y: BODY.h + high, z: 0.5 };
      effects.burst(what, at, calm ? Math.ceil(amount / 3) : amount, colour);
    }
    encores = kind === "legendary" && !calm ? [...ENCORES] : [];
    onBurst?.();
    onBurst = null;
  };

  /** From the tap to the burst, `t` from 0 to 1: each kind has its own way. */
  const dance = (t: number) => {
    const wild = calm ? 0.35 : 1;
    if (kind === "cute") {
      // It hops from side to side, higher each time, and wags its ears.
      const hop = Math.sin(t * Math.PI * 4);
      box.rotation.z = -hop * 0.17 * wild;
      box.position.x = hop * 0.35 * wild;
      box.position.y = Math.abs(hop) * (0.25 + 0.5 * t) * wild;
      squash = (0.12 - Math.abs(hop) * 0.2) * wild;
      squashSpeed = 0;
      lid.rotation.z = Math.sin(since * 30) * 0.06 * wild;
      glow = t * 0.4;
      return;
    }
    if (kind === "legendary") {
      // It rises, turns once round, trembles, holds its breath, and drops.
      const up = Math.sin(Math.min(1, t / 0.85) * (Math.PI / 2));
      const fall = Math.max(0, (t - 0.9) / 0.1);
      const tremble = Math.max(0, t - 0.35) * wild;
      box.position.y = 0.75 * up * (1 - fall * fall);
      if (!calm)
        box.rotation.y -= Math.PI * 2 * easeInOut(Math.min(1, t / 0.7));
      box.rotation.z = Math.sin(since * 48) * 0.09 * tremble;
      lid.position.y = LID_AT + Math.abs(Math.sin(since * 37)) * 0.22 * tremble;
      glow = plan.glow + 0.85 * t * t;
      if (!calm && Math.random() < 0.25 + 0.5 * t) {
        const a = Math.random() * Math.PI * 2;
        effects.burst(
          "sparkle",
          { x: Math.cos(a) * 1.7, y: 0.4 + 2 * t, z: Math.sin(a) * 1.2 },
          1,
        );
      }
      return;
    }
    const turn = kind === "festival" ? 0.22 : 0.1;
    box.rotation.z = Math.sin(since * 46) * (0.04 + 0.13 * t) * wild;
    box.rotation.y += Math.sin(since * 31) * turn * t * wild;
    box.position.y = Math.abs(Math.sin(since * 23)) * 0.2 * t * wild;
    lid.position.y = LID_AT + Math.abs(Math.sin(since * 40)) * 0.2 * t * wild;
    glow = t * 0.45;
    if (kind === "festival") {
      const [spark] = plan.burst[0] ?? [];
      const at = { x: 0, y: BODY.h + 0.5, z: 0.8 };
      if (spark && Math.random() < 0.3 * wild) effects.burst(spark, at, 1);
    }
  };

  let last = performance.now();
  renderer.setAnimationLoop((now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    since += dt;
    box.rotation.set(0, -0.42, 0);
    box.position.set(0, 0, 0);
    if (stage === "drop") {
      speed -= GRAVITY * dt;
      height += speed * dt;
      if (height <= 0) {
        height = 0;
        if (speed < -6) {
          squash = Math.min(0.28, -speed * 0.016);
          effects.burst("dust", { x: 0, y: 0.1, z: 1.1 }, 12);
          speed *= -0.28;
        } else enter("rest");
      }
      box.position.y = height;
    } else if (stage === "rest") {
      // A small hop now and then: something wants out.
      const beat = since % 2.2;
      if (beat < 0.5) {
        box.rotation.z = Math.sin(beat * 25) * 0.05 * (1 - beat * 2);
        box.position.y = Math.sin((beat / 0.5) * Math.PI) * 0.14;
      }
    } else if (stage === "shake") {
      const t = Math.min(1, since / (calm ? plan.calmBuild : plan.build));
      dance(t);
      if (t >= 1) burst();
    } else {
      lidPace.y -= 20 * dt;
      lid.position.x += lidPace.x * dt;
      lid.position.y += lidPace.y * dt;
      lid.rotation.z -= 5 * dt;
      lid.rotation.x += 3 * dt;
      if (lid.position.y < -6) lid.visible = false;
      const strong = kind === "legendary" ? 0.85 : 0.55;
      glow = Math.max(strong, strong + 0.95 - since * 1.4);
      if (since > (encores[0] ?? Infinity)) {
        const side = encores.length % 2 ? 1 : -1;
        effects.burst(
          "firework",
          { x: side * 1.7, y: 3.4, z: -0.4 },
          45,
          side > 0 ? 0xffd86a : 0x9fc4ff,
        );
        encores.shift();
      }
    }
    if (stage === "rest" || stage === "drop") {
      const beat = calm ? 0 : 0.08 * Math.sin(now * 0.0025);
      glow = plan.glow > 0 && height === 0 ? plan.glow + beat : 0;
    }
    if (plan.trail && !calm && stage !== "open") {
      const a = Math.random() * Math.PI * 2;
      const low = plan.trail === "snow" ? 2.8 : 0.3;
      const at = {
        x: Math.cos(a) * 1.8,
        y: low + Math.random() * 1.6,
        z: Math.sin(a) * 1.4,
      };
      effects.trail(plan.trail, at, dt * 0.8);
    }
    squashSpeed += (-230 * squash - 13 * squashSpeed) * dt;
    squash += squashSpeed * dt;
    box.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);

    rays.visible = glow > 0.01;
    rays.position.set(0, BODY.h + 0.25 + box.position.y * 0.6, -1.4);
    rays.quaternion.copy(camera.quaternion);
    if (!calm) rays.rotateZ(now * 0.0004);
    rays.material.color.setHex(plan.rays);
    rays.scale.setScalar(3 + glow * 5);
    rays.material.opacity = Math.min(1, glow);
    effects.update(dt);
    renderer.render(scene, camera);
  });

  return {
    open(done) {
      if (stage === "shake" || stage === "open") return;
      closeLid();
      onBurst = done;
      enter("shake");
    },
    show(next, during) {
      become(next, during);
      closeLid();
      encores = [];
      squash = 0;
      squashSpeed = 0;
      effects.clear();
      glow = 0;
      height = DROP_FROM;
      speed = 0;
      enter("drop");
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      effects.dispose();
      for (const m of [ground, body, lid]) m.geometry.dispose();
      material.dispose();
      rays.geometry.dispose();
      rays.material.map?.dispose();
      rays.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
