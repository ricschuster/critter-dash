/**
 * The title screen's meadow: a race path across it, where a few critters come
 * running past now and then. The path runs through the area that the logo and
 * the player cards leave free.
 */
import {
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { play } from "../audio/effects";
import { critterSound } from "../audio/ids";
import type { Critter } from "../core/types";
import {
  CRITTER_MID,
  type CritterModel,
  createCritterModel,
  releaseCritterArt,
} from "./critterModels";
import { createEffects } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { type Area, centreOn, distanceFor } from "./framing";
import { Paint, SHAPES } from "./paint";
import { createProp, type PropKind } from "./props";
import { createQuality } from "./quality";
import { THEMES } from "./themes";

export interface TitleScene {
  /** The free area may have changed. */
  refit(): void;
  dispose(): void;
}

export interface TitleOptions {
  /** The free part of the screen; asked again on every resize. */
  area: () => Area;
  /** Called once, after the first frame. */
  onDrawn?: () => void;
}

/** So many different critters take turns. */
export const MAX_RUNNERS = 8;
/** What must be in the free area (metres). */
const WIDE = 4.6;
const HIGH = 3.5;
/** Half the width of the path, and the z of its lanes. */
const PATH = 1.75;
const LANES = [0.95, 0, -0.95] as const;
/** Seconds from one group to the next: somebody is nearly always in sight. */
const GAP = [0.9, 1.7] as const;

const PROPS: readonly (readonly [PropKind, number, number, number])[] = [
  ["tree", -6.4, -5.2, 1.25],
  ["birch", -3.1, -6.6, 1.15],
  ["bush", -4.4, -3.2, 0.9],
  ["bush", 0.6, -4.6, 1],
  ["tree", 4.4, -5.6, 1.3],
  ["bush", 3.1, -3.4, 0.8],
  ["birch", 7.9, -4.6, 1.2],
  ["tree", 11.5, -6, 1.3],
  ["tree", -11, -5.8, 1.3],
  ["rock", 5.9, -2.8, 0.8],
  ["flowers", -1.7, -2.7, 0.9],
  ["flowers", 1.7, -2.6, 0.8],
  ["mushroom", -2.6, -3.1, 0.8],
  ["flowers", -2.1, 2.9, 0.9],
  ["tuft", 0.4, 3.2, 0.9],
  ["flowers", 2.3, 3, 0.9],
  ["tuft", -3.6, 3.8, 1],
  ["flowers", 5.2, 3.6, 1],
  ["flowers", -5.6, 3.3, 1],
];

function buildMeadow(): { mesh: Mesh; dispose(): void } {
  const theme = THEMES.meadow;
  const { a, b, rim, layers } = theme.ground;
  const p = new Paint();
  // Flat to the front, round at the far edge.
  p.add(SHAPES.box, [0, -1, 21], [160, 2, 54], a);
  for (let i = -6; i <= 6; i++) {
    const x = i * 6.4;
    const r = 4.4 + ((i * 7 + 60) % 5) * 0.35;
    p.add(SHAPES.ball, [x, -0.75, -6], [r, 0.95, r * 0.62], a, b);
    p.add(SHAPES.ball, [x, -0.95, -6.2], [r + 0.3, 0.85, r * 0.7], rim);
    p.add(
      SHAPES.ball,
      [x, -2.8, -5.6],
      [r, 2.2, r * 0.6],
      layers[2],
      layers[1],
    );
  }
  const { track } = theme;
  p.floor(-80, 80, PATH + 0.28, -PATH - 0.28, 0.015, track.b);
  p.floor(-80, 80, PATH, -PATH, 0.03, track.a);
  for (const z of [-0.48, 0.48])
    for (let x = -30; x < 30; x += 1.7)
      p.floor(x, x + 0.8, z + 0.045, z - 0.045, 0.045, 0xfff6dc);
  for (const [kind, x, z, size] of PROPS)
    p.merge(createProp(kind, theme).lit, [x, -0.03, z], size, x * 1.7);
  const material = new MeshLambertMaterial({ vertexColors: true });
  const mesh = new Mesh(p.build(), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return {
    mesh,
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}

interface Runner {
  species: string;
  model: CritterModel;
  speed: number;
  hopAt: number;
  out: boolean;
}

export function createTitleScene(
  container: HTMLElement,
  critters: readonly Critter[],
  options: TitleOptions,
): TitleScene {
  const renderer = new WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const env = createEnvironment(scene, THEMES.meadow, {
    floorY: -9,
    cloudY: -3,
    zRange: [10, -120],
    shadowHalf: 11,
  });
  const meadow = buildMeadow();
  const effects = createEffects();
  scene.add(meadow.mesh, effects.object);
  const runners = critters.slice(0, MAX_RUNNERS).map((c): Runner => {
    const model = createCritterModel(c);
    model.root.visible = false;
    scene.add(model.root);
    return {
      species: c.speciesId,
      model,
      speed: 0,
      hopAt: 0,
      out: false,
    };
  });

  const camera = new PerspectiveCamera(30, 1, 0.1, 600);
  /** Half the width of the picture at the path (metres). */
  let half = 5;
  let screen = { w: 1, h: 1 };
  const refit = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    screen = { w, h };
    const area = options.area();
    const d = distanceFor(area, h, camera.fov, WIDE, HIGH);
    camera.aspect = w / h;
    camera.position.set(0, 1.45 + d * 0.17, d);
    camera.lookAt(0, 1.45, 0);
    centreOn(camera, area, w, h);
    const metresPerPixel = (2 * d * Math.tan((camera.fov * Math.PI) / 360)) / h;
    const middle = area.x + area.w / 2;
    half = Math.max(middle, w - middle) * metresPerPixel + 2;
  };
  const resize = () => {
    refit();
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(screen.w, screen.h, false);
  };
  const quality = createQuality(renderer, env.sun, resize);
  resize();
  window.addEventListener("resize", resize);

  let time = 0;
  let nextGroup = 0;
  let turn = 0;
  let groups = 0;
  /** Sends off one to three who have had the longest rest. */
  const sendOff = (from: number) => {
    const size = [3, 1, 2][groups++ % 3] as number;
    for (let i = 0; i < size; i++) {
      const r = runners[turn % runners.length] as Runner;
      if (r.out) break;
      turn++;
      r.out = true;
      r.speed = 4.4 + Math.random() * 1.3;
      r.hopAt = time + 0.8 + Math.random() * 2;
      r.model.root.visible = true;
      r.model.root.position.set(from - i * 1.6, 0, LANES[i] ?? 0);
      r.model.root.rotation.y = -Math.PI / 2;
    }
  };

  const ray = new Raycaster();
  const middle = new Vector3();
  const onTap = (e: PointerEvent) => {
    const box = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(
      new Vector2(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY - box.top) / box.height) * 2,
      ),
      camera,
    );
    for (const r of runners) {
      if (!r.out) continue;
      middle.copy(r.model.root.position);
      middle.y += CRITTER_MID;
      if (ray.ray.distanceToPoint(middle) > 1.2) continue;
      r.model.react("leap");
      const motif = critterSound(r.species);
      if (motif) play(motif);
      return;
    }
  };
  renderer.domElement.addEventListener("pointerdown", onTap);

  const focus = { x: 0, y: 0, z: 0 };
  let last = -1;
  let onDrawn = options.onDrawn;
  renderer.setAnimationLoop((now: number) => {
    quality.frame(now);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    if (time >= nextGroup) {
      // The first are in the picture from the start.
      sendOff(groups === 0 ? 1.2 : -half);
      nextGroup = time + GAP[0] + Math.random() * (GAP[1] - GAP[0]);
    }
    for (const r of runners) {
      if (!r.out) continue;
      const { root } = r.model;
      root.position.x += r.speed * dt;
      if (time >= r.hopAt) {
        r.model.react(Math.random() < 0.5 ? "leap" : "hop");
        r.hopAt = time + 1.5 + Math.random() * 2.5;
      }
      r.model.update(dt, "run", 0, r.speed);
      effects.trail(
        "dust",
        { x: root.position.x - 0.6, y: 0.1, z: root.position.z },
        dt,
      );
      if (root.position.x > half) {
        r.out = false;
        root.visible = false;
      }
    }
    effects.update(dt);
    env.update(dt, focus);
    renderer.render(scene, camera);
    onDrawn?.();
    onDrawn = undefined;
  });

  return {
    refit,
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      meadow.dispose();
      effects.dispose();
      env.dispose();
      releaseCritterArt();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
