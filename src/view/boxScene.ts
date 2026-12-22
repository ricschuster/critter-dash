/**
 * The surprise box: a round-cornered parcel with an acorn cap for a lid, on a
 * bit of grass. It drops in, shakes when tapped, and bursts open. The canvas is
 * see-through, so the screen behind it sets the sky.
 */
import {
  AdditiveBlending,
  CanvasTexture,
  CylinderGeometry,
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
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createEffects } from "./effects";
import { setupRenderer } from "./environment";
import { Paint, SHAPES } from "./paint";

export interface BoxScene {
  /** Shakes, then bursts; `onBurst` is called as the lid flies off. */
  open(onBurst: () => void): void;
  /** Drops the next box in. */
  next(): void;
  dispose(): void;
}

const SHAKE = 0.8;
const BODY = { w: 2, h: 1.45 };
const DROP_FROM = 7;
const GRAVITY = 34;

const PURPLE = [0x7a45d1, 0xa97af5] as const;
const CREAM = [0xffe3a3, 0xfff6da] as const;
const CAP = [0x8a4f24, 0xb9763a] as const;

function buildBody(): Paint {
  const { w, h } = BODY;
  const paint = new Paint();
  const block = new RoundedBoxGeometry(1, 1, 1, 5, 0.16);
  paint.add(block, [0, h / 2, 0], [w, h, w], PURPLE[0], PURPLE[1]);
  // Ribbons round the four sides, just proud of the walls.
  const band = w + 0.07;
  paint.add(block, [0, h / 2, 0], [0.42, h + 0.01, band], CREAM[0], CREAM[1]);
  paint.add(block, [0, h / 2, 0], [band, h + 0.01, 0.42], CREAM[0], CREAM[1]);
  // The opening under the lid, full of light.
  paint.add(block, [0, h, 0], [w * 0.84, 0.05, w * 0.84], 0x5a2fa8);
  paint.add(block, [0, h + 0.02, 0], [w * 0.74, 0.06, w * 0.74], 0xfff3b0);
  // A gold seal with an acorn, like the one on the coins.
  const disc = new CylinderGeometry(1, 1, 1, 28).toNonIndexed();
  const z = band / 2;
  const flat = [Math.PI / 2, 0, 0] as const;
  paint.add(disc, [0, 0.72, z], [0.46, 0.14, 0.46], 0xe39a10, 0xe39a10, flat);
  paint.add(
    disc,
    [0, 0.72, z + 0.05],
    [0.37, 0.12, 0.37],
    0xffd64d,
    0xffd64d,
    flat,
  );
  const front = z + 0.12;
  paint.add(SHAPES.ball, [0, 0.66, front], [0.15, 0.2, 0.06], 0xc97a12);
  paint.add(SHAPES.ball, [0, 0.8, front], [0.21, 0.1, 0.08], 0x8a4f24);
  return paint;
}

function buildLid(): Paint {
  const paint = new Paint();
  const dome = new SphereGeometry(1, 36, 12, 0, 7, 0, Math.PI / 2);
  const cap = dome.toNonIndexed();
  const r = 1.42;
  const tall = 0.95;
  paint.add(cap, [0, 0, 0], [r, tall, r], CAP[0], CAP[1]);
  paint.add(SHAPES.dome, [0, 0, 0], [r, 0.2, r], 0x74401b, 0x9c5f2c);
  // Rows of scales, closer together toward the top.
  for (let row = 0; row < 5; row++) {
    const up = 0.16 + row * 0.27;
    const ring = Math.cos(up);
    const count = Math.round(20 * ring);
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) / 2) / count) * Math.PI * 2;
      paint.add(
        SHAPES.ball,
        [
          Math.cos(a) * ring * r * 0.97,
          Math.sin(up) * tall * 0.97,
          Math.sin(a) * ring * r * 0.97,
        ],
        [0.2, 0.15, 0.2],
        0x9a5a28,
        0xd08d4a,
      );
    }
  }
  paint.add(
    SHAPES.post,
    [0, 0.85, 0],
    [0.15, 0.5, 0.15],
    0x6b3c1a,
    0x9c5f2c,
    [0, 0, -0.18],
  );
  for (const side of [-1, 1])
    paint.add(
      SHAPES.ball,
      [side * 0.48, 1.06, 0.08],
      [0.46, 0.09, 0.24],
      0x4fae35,
      0x9be25a,
      [0, 0, side * 0.35],
    );
  return paint;
}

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

export function createBoxScene(container: HTMLElement): BoxScene {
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
  const body = mesh(buildBody());
  const lid = mesh(buildLid());
  const box = new Group();
  box.add(body, lid);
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

  const enter = (s: Stage) => {
    stage = s;
    since = 0;
  };
  const closeLid = () => {
    lid.visible = true;
    lid.position.set(0, BODY.h + 0.02, 0);
    lid.rotation.set(0, 0, 0);
  };
  closeLid();

  const burst = () => {
    enter("open");
    lidPace.x = 1.9;
    lidPace.y = 13;
    squash = -0.32;
    effects.burst("confetti", { x: 0, y: BODY.h, z: 0.4 }, 120);
    effects.burst("sparkle", { x: 0, y: BODY.h + 0.4, z: 0.6 }, 24);
    onBurst?.();
    onBurst = null;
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
      const t = Math.min(1, since / SHAKE);
      box.rotation.z = Math.sin(since * 46) * (0.04 + 0.13 * t);
      box.rotation.y += Math.sin(since * 31) * 0.1 * t;
      box.position.y = Math.abs(Math.sin(since * 23)) * 0.2 * t;
      lid.position.y = BODY.h + 0.02 + Math.abs(Math.sin(since * 40)) * 0.2 * t;
      glow = t * 0.45;
      if (t >= 1) burst();
    } else {
      lidPace.y -= 20 * dt;
      lid.position.x += lidPace.x * dt;
      lid.position.y += lidPace.y * dt;
      lid.rotation.z -= 5 * dt;
      lid.rotation.x += 3 * dt;
      if (lid.position.y < -6) lid.visible = false;
      glow = Math.max(0.55, 1.5 - since * 1.4);
    }
    squashSpeed += (-230 * squash - 13 * squashSpeed) * dt;
    squash += squashSpeed * dt;
    box.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);

    rays.visible = glow > 0.01;
    rays.position.set(0, BODY.h + 0.25, -1.4);
    rays.quaternion.copy(camera.quaternion);
    rays.rotateZ(now * 0.0004);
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
    next() {
      closeLid();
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
