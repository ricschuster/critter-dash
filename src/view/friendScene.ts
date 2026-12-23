/**
 * One friend up close on a small meadow: for the friends page, and for the
 * moment a new friend is won. For that one a bush rustles, two eyes look out,
 * and the friend leaps out, lands before it and plays its quirk.
 */
import {
  Group,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { findSpecies } from "../core/critters";
import type { Critter } from "../core/types";
import { isCalm } from "./calm";
import { coverScenes } from "./covered";
import {
  CRITTER_MID,
  type CritterModel,
  createCritterModel,
  releaseCritterArt,
} from "./critterModels";
import { createEffects, type Effects, friendTrail, twinkle } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { releaseJokeShapes } from "./gadgets/jokeShapes";
import {
  buildIsland,
  FACING,
  type Framing,
  type PropSpot,
  TURN,
} from "./homeScene";
import { Paint, SHAPES, sceneryRandom } from "./paint";
import { createQuality } from "./quality";
import { createQuirkPlayer, type QuirkPlayer } from "./quirks";
import { THEMES } from "./themes";

/** The steps of an arrival, as they begin; "done" is when it stands there. */
export type ArrivalStep = "rustle" | "leap" | "land" | "done";

export interface FriendScene {
  /** Another friend or look: it hops in. */
  setCritter(critter: Critter): void;
  /** The next of its tricks: its quirks, a hop, a cheer. */
  act(): void;
  /** Turns the friend: its back to the camera, or its face again. */
  turn(behind: boolean): void;
  celebrate(): void;
  /** Straight to the end of the arrival. */
  skip(): void;
  dispose(): void;
}

export interface FriendOptions {
  framing: (w: number, h: number) => Framing;
  /** It is new: it comes out of the bush, and tells how far it is. */
  onArrival?: (step: ArrivalStep) => void;
  onDrawn?: () => void;
  /** A tap on the friend, or anywhere on its meadow. */
  onTap?: () => void;
}

const PROPS: readonly PropSpot[] = [
  ["tree", -5.4, -4.9, 1.05],
  ["birch", 5.9, -5.2, 1],
  ["bush", -3.9, -3.6, 0.85],
  ["bush", 4.3, -3.4, 0.85],
  ["mushroom", 3.4, -1.5, 0.85],
  ["rock", -4.4, -1, 0.75],
  ["flowers", -2.7, -0.9, 0.85],
  ["flowers", 2.5, 0.7, 0.8],
  ["flowers", -2.1, 1.7, 0.75],
  ["tuft", 1.6, 1.9, 0.75],
  ["tuft", -3.1, 1.1, 0.8],
];

const BUSH_AT = { x: 0, z: -2.1 };
/** Where it goes once the friend is out. */
const BUSH_BACK = -4;
/** How long each step of the arrival takes (s). */
const RUSTLE = 1.7;
const LEAP = 0.78;
const REST = 0.45;
const LEAP_HIGH = 2.1;
/** Lower on a wide screen, which is not as high. */
const LEAP_HIGH_WIDE = 1.35;

/** Its other trick is a slide on water, and here is only grass. */
const SILLY_FIRST: ReadonlySet<string> = new Set(["otter"]);

/** A big round bush with flowers, wide enough to hide any critter. */
function bushPaint(): Paint {
  const paint = new Paint();
  const rnd = sceneryRandom(11);
  paint.add(SHAPES.dome, [0, 1, 0], [1.3, 1.15, 1.05], 0x2f8f35, 0x5cc245);
  for (let i = 0; i < 40; i++) {
    const y = 1 - (1.72 * (i + 0.5)) / 40;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    const size = 0.36 + rnd() * 0.16;
    paint.add(
      SHAPES.ball,
      [Math.cos(a) * r * 1.22, 1.02 + y * 1.08, Math.sin(a) * r * 0.98],
      [size, size * 0.9, size],
      0x3a9c39,
      i % 3 ? 0x86dc55 : 0x6fcf4c,
    );
  }
  for (const [x, y, z, colour] of [
    [-0.95, 1.55, 0.78, 0xff7fb0],
    [0.72, 1.95, 0.72, 0xffffff],
    [1.18, 1.05, 0.78, 0xffd23f],
    [-1.2, 0.75, 0.8, 0xffffff],
    [-0.25, 2.12, 0.78, 0xffd23f],
    [0.35, 0.42, 1.25, 0xff7fb0],
  ] as const) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      paint.add(
        SHAPES.dot,
        [x + Math.cos(a) * 0.13, y + Math.sin(a) * 0.13, z + 0.12],
        [0.1, 0.1, 0.06],
        colour,
      );
    }
    paint.add(SHAPES.dot, [x, y, z + 0.17], 0.08, 0xff9a34);
  }
  return paint;
}

/** Two bright eyes in a dark gap between the leaves. */
function eyesPaint(): Paint {
  const paint = new Paint();
  paint.add(SHAPES.dome, [0, 0, -0.06], [0.52, 0.3, 0.1], 0x17491f);
  for (const side of [-1, 1]) {
    paint.add(
      SHAPES.dome,
      [side * 0.21, 0, 0.02],
      [0.17, 0.21, 0.08],
      0xffffff,
    );
    paint.add(
      SHAPES.dome,
      [side * 0.2, -0.01, 0.08],
      [0.1, 0.14, 0.05],
      0x241a2e,
    );
    paint.add(SHAPES.dot, [side * 0.2 - 0.04, 0.06, 0.13], 0.035, 0xffffff);
  }
  return paint;
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

export function createFriendScene(
  container: HTMLElement,
  critter: Critter,
  options: FriendOptions,
): FriendScene {
  const { onArrival } = options;
  const uncover = coverScenes();
  const renderer = new WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const env = createEnvironment(scene, THEMES.meadow, {
    floorY: -9,
    cloudY: -3,
    zRange: [10, -120],
    shadowHalf: 8,
  });
  const island = buildIsland(THEMES.meadow, PROPS);
  const effects = createEffects();
  /** Dust so close would hide the friend: a little, on either side of it. */
  const near: Effects = {
    ...effects,
    burst(kind, at, amount, colour) {
      if (kind !== "dust") return effects.burst(kind, at, amount, colour);
      for (const side of [-0.75, 0.75])
        effects.burst(kind, { x: at.x + side, y: 0.05, z: -0.2 }, 5, colour);
    },
  };
  scene.add(island.group, effects.object);
  const camera = new PerspectiveCamera(32, 1, 0.1, 600);

  const material = new MeshLambertMaterial({ vertexColors: true });
  const bush = new Group();
  const eyes = new Group();
  const bushMeshes: Mesh[] = [];
  if (onArrival) {
    for (const [paint, parent] of [
      [bushPaint(), bush],
      [eyesPaint(), eyes],
    ] as const) {
      const mesh = new Mesh(paint.build(), material);
      mesh.castShadow = parent === bush;
      mesh.receiveShadow = true;
      parent.add(mesh);
      bushMeshes.push(mesh);
    }
    bush.position.set(BUSH_AT.x, 0, BUSH_AT.z);
    eyes.position.set(0, 1.2, 1.32);
    bush.add(eyes);
    scene.add(bush);
  }

  let yaw: number = FACING.front;
  let facing: number = FACING.front;
  let model: CritterModel;
  let quirk: QuirkPlayer;
  let tricks: (() => void)[] = [];
  let trick = 0;
  let trail: ReturnType<typeof friendTrail> = null;
  const build = (c: Critter) => {
    quirk?.stop();
    model?.root.removeFromParent();
    model = createCritterModel(c);
    trail = friendTrail(c);
    model.root.rotation.y = yaw;
    quirk = createQuirkPlayer(model, near);
    const own = [...(findSpecies(c.speciesId)?.quirks ?? [])];
    if (SILLY_FIRST.has(c.speciesId)) own.reverse();
    const [first, second] = own;
    const joke = (id: string | undefined) => () => {
      if (id) quirk.play(id);
    };
    tricks = [
      joke(first?.id),
      () => model.react("celebrate"),
      joke(second?.id),
      () => model.react("hop"),
    ];
    trick = 0;
    scene.add(model.root);
  };
  build(critter);
  const act = () => {
    if (quirk.playing) return;
    tricks[trick++ % tricks.length]?.();
  };

  /** Where the camera is: 0 close to the bush, 1 on the friend. */
  let zoom = onArrival && !isCalm() ? 0 : 1;
  const at = new Vector3();
  let distance = 9;
  let wide = false;
  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    wide = w > h;
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const { x, y, share } = options.framing(w, h);
    camera.setViewOffset(
      w,
      h,
      Math.round((0.5 - x) * w),
      Math.round((0.5 - y) * h),
      w,
      h,
    );
    const perMetre = 2 * Math.tan((camera.fov * Math.PI) / 360);
    distance = (CRITTER_MID * 2.1) / share / perMetre;
  };
  const quality = createQuality(renderer, env.sun, resize);
  resize();
  window.addEventListener("resize", resize);
  const onTap = () => options.onTap?.();
  renderer.domElement.addEventListener("pointerdown", onTap);

  let step: ArrivalStep = "done";
  let since = 0;
  const enter = (next: ArrivalStep) => {
    step = next;
    since = 0;
    onArrival?.(next);
  };
  const confetti = () => {
    for (const side of [-1, 1])
      effects.burst("confetti", { x: side * 1.7, y: 2.4, z: 0.6 }, 60);
    effects.burst("sparkle", { x: 0, y: 2.6, z: 0.6 }, 20);
  };
  const stand = () => {
    model.root.visible = true;
    model.root.position.set(0, 0, 0);
    model.root.scale.setScalar(1);
  };
  let started = false;
  /** Leaves fly at these times of the rustling. */
  let nextLeaves = 0.12;

  const arrive = (dt: number) => {
    if (step === "done") return;
    since += dt;
    if (step === "rustle") {
      const t = Math.min(1, since / RUSTLE);
      // Two tries, with a breath between them, then it cannot wait.
      const push = t < 0.3 ? 0.5 : t < 0.48 ? 0.08 : 0.35 + 0.9 * t;
      bush.rotation.z = Math.sin(since * 38) * 0.055 * push;
      bush.scale.set(
        1 + Math.sin(since * 29) * 0.035 * push,
        1 + Math.sin(since * 33 + 1) * 0.06 * push,
        1,
      );
      if (since >= nextLeaves) {
        nextLeaves += t < 0.48 ? 0.34 : 0.16;
        effects.burst(
          "leaves",
          { x: Math.sin(since * 17) * 1.1, y: 1.5, z: BUSH_AT.z + 1.2 },
          5,
        );
      }
      eyes.visible = t > 0.2;
      const blink = Math.abs(t - 0.5) < 0.035 ? 0.08 : 1;
      eyes.scale.set(1, Math.min(blink, Math.max(0.01, (t - 0.2) * 14)), 1);
      if (t < 1) return;
      eyes.visible = false;
      model.root.visible = true;
      effects.burst("leaves", { x: 0, y: 1.8, z: BUSH_AT.z + 0.8 }, 34);
      model.react("leap");
      enter("leap");
    }
    if (step === "leap") {
      const t = Math.min(1, since / LEAP);
      model.root.position.set(
        0,
        Math.sin(Math.min(1, t * 1.02) * Math.PI) *
          (wide ? LEAP_HIGH_WIDE : LEAP_HIGH) *
          (1 - 0.25 * t),
        BUSH_AT.z * (1 - easeOut(t)),
      );
      model.root.scale.setScalar(0.62 + 0.38 * Math.min(1, t * 2.2));
      const spring = Math.exp(-since * 3.2);
      bush.scale.set(
        1 + 0.22 * spring * Math.cos(since * 22),
        1 - 0.3 * spring * Math.cos(since * 22),
        1,
      );
      if (t < 1) return;
      stand();
      near.burst("dust", { x: 0, y: 0, z: 0 }, 10);
      if (!isCalm()) confetti();
      enter("land");
    }
    if (step === "land") {
      bush.rotation.z *= 0.9;
      bush.scale.lerp(new Vector3(1, 1, 1), 0.12);
      if (since < REST) return;
      act();
      enter("done");
    }
  };

  const focus = { x: 0, y: 0, z: 0 };
  let time = 0;
  let last = -1;
  let onDrawn = options.onDrawn;
  renderer.setAnimationLoop((now: number) => {
    quality.frame(now);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    if (!started) {
      started = true;
      if (onArrival) {
        model.root.visible = false;
        eyes.visible = false;
        if (isCalm()) {
          stand();
          enter("done");
        } else enter("rustle");
      }
    } else arrive(dt);
    yaw += (facing - yaw) * (1 - Math.exp(-dt * TURN));
    model.root.rotation.y = yaw;
    quirk.update(dt);
    model.update(dt, "run", 0, 0);
    if (trail) twinkle(effects, trail, dt);
    effects.update(dt);
    env.update(dt, focus);
    if (step === "land" || step === "done") {
      // Room for the friend: the bush moves back.
      bush.position.z += (BUSH_BACK - bush.position.z) * Math.min(1, dt * 3);
      zoom += (1 - zoom) * (1 - Math.exp(-dt * 3.4));
    }
    const back = 1 - zoom;
    at.set(0, CRITTER_MID + back * 0.25, back * BUSH_AT.z * 0.7);
    const d = distance * (1 + back * 0.12);
    const side = isCalm() ? 0 : Math.sin(time * 0.3) * 0.08;
    camera.position.set(
      Math.sin(side) * d,
      at.y + d * (wide ? 0.17 : 0.16),
      at.z + Math.cos(side) * d,
    );
    camera.lookAt(at);
    renderer.render(scene, camera);
    onDrawn?.();
    onDrawn = undefined;
  });

  return {
    setCritter(c) {
      build(c);
      model.react("hop");
    },
    act,
    turn(behind) {
      facing = behind ? FACING.behind : FACING.front;
    },
    celebrate() {
      model.react("celebrate");
      if (!isCalm()) confetti();
    },
    skip() {
      if (step === "done") return;
      stand();
      eyes.visible = false;
      bush.scale.setScalar(1);
      bush.rotation.z = 0;
      if (step !== "land") confetti();
      model.react("celebrate");
      enter("done");
    },
    dispose() {
      uncover();
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      quirk.stop();
      for (const m of bushMeshes) m.geometry.dispose();
      material.dispose();
      effects.dispose();
      island.dispose();
      env.dispose();
      releaseJokeShapes();
      releaseCritterArt();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
