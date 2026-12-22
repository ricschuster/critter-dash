/**
 * The end of the last cup: every critter of the player on a stepped podium in
 * the meadow at night, the golden acorn turning above the winner, fireworks
 * and confetti.
 */
import {
  type BufferGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PerspectiveCamera,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three";
import type { Critter } from "../core/types";
import {
  CRITTER_TOP,
  createCritterModel,
  releaseCritterArt,
} from "./critterModels";
import { createEffects } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { buildIsland, type PropSpot } from "./homeScene";
import { Paint, SHAPES } from "./paint";
import { createQuality } from "./quality";
import { THEMES, type Theme } from "./themes";

/** Darker than the race's night, for the fireworks and the words. */
const NIGHT: Theme = {
  ...THEMES.night,
  sky: { top: 0x11134a, mid: 0x232a80, horizon: 0x4c46a8, stars: true },
  floor: { kind: "cloud", base: 0x2c2d80, second: 0x4746a6, light: 0x7a74d0 },
  cloud: 0x7f7cd0,
};

export interface EndingScene {
  dispose(): void;
}

const PROPS: readonly PropSpot[] = [
  ["nightTree", -5.9, -4.4, 1.1],
  ["nightTree", 6.1, -4.7, 1],
  ["glowshroom", -4.7, -1.6, 0.9],
  ["glowshroom", 4.9, -1.4, 0.8],
  ["lantern", -4.3, 1.3, 0.8],
  ["lantern", 4.3, 1.3, 0.8],
  ["crystal", -5.6, 0.4, 0.8],
  ["crystal", 5.7, 0.6, 0.8],
  ["glowbuds", -2.9, 3.4, 0.9],
  ["glowbuds", 3, 3.3, 0.9],
  ["glowbuds", 0.2, 3.9, 0.8],
];

/** Radius and top of the podium's steps, the lowest first (metres). */
const STEPS = [
  { r: 2.75, y: 1.25, colour: 0x8f7fe0, light: 0xc9bdf5 },
  { r: 1.15, y: 2.6, colour: 0xe8a21c, light: 0xffd95a },
] as const;

/** Where the critters stand: the winner on top, then two rows before it. */
const PLACES: readonly (readonly [number, number, number])[] = [
  [0, 2.6, 0],
  [-1.6, 1.25, 1.15],
  [1.6, 1.25, 1.15],
  [0, 1.25, 1.85],
  [-0.85, 0, 3.55],
  [0.85, 0, 3.55],
  [-2.5, 0, 2.95],
  [2.5, 0, 2.95],
];

/** What must be in the picture (metres). */
const WIDE = 7.4;
const HIGH = 8.2;
const MIDDLE = 3.1;
/** Seconds between fireworks, and between the critters' cheers. */
const FIREWORK_GAP = 0.75;
const CHEER_GAP = 0.6;

/** A golden acorn about 1.2 high, its point at the bottom. */
function goldenAcorn(): { group: Group; dispose(): void } {
  const turned = (line: readonly (readonly [number, number])[]) =>
    new LatheGeometry(
      line.map(([x, y]) => new Vector2(x, y)),
      28,
    );
  const gold = (color: number, emissive: number) =>
    new MeshPhongMaterial({
      color,
      emissive,
      specular: 0xfff3c0,
      shininess: 55,
      side: 2,
    });
  const nut = turned([
    [0, 0],
    [0.05, 0.04],
    [0.2, 0.13],
    [0.34, 0.3],
    [0.41, 0.5],
    [0.41, 0.72],
  ]);
  const cap = turned([
    [0.4, 0.62],
    [0.52, 0.66],
    [0.53, 0.76],
    [0.42, 0.93],
    [0.22, 1.03],
    [0.08, 1.07],
    [0.07, 1.24],
    [0, 1.26],
  ]);
  const materials = [gold(0xffc42e, 0x8a5200), gold(0xd98a14, 0x5e3000)];
  const group = new Group();
  for (const [i, g] of [nut, cap].entries())
    group.add(new Mesh<BufferGeometry>(g, materials[i]));
  return {
    group,
    dispose() {
      for (const x of [nut, cap, ...materials]) x.dispose();
    },
  };
}

/** `critters` holds the winner first. */
export function createEndingScene(
  container: HTMLElement,
  critters: readonly Critter[],
): EndingScene {
  const renderer = new WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const theme = NIGHT;
  const env = createEnvironment(scene, theme, {
    floorY: -9,
    cloudY: -3,
    zRange: [10, -120],
    shadowHalf: 9,
  });
  const island = buildIsland(theme, PROPS);
  const podium = new Paint();
  for (const { r, y, colour, light } of STEPS) {
    podium.add(SHAPES.dome, [0, y - 0.04, 0], [r, 0.04, r], light);
    // A post narrows to 0.8 of its foot, which is where the lid sits.
    podium.add(
      SHAPES.post,
      [0, -0.4, 0],
      [r / 0.8, y + 0.4, r / 0.8],
      colour,
      light,
    );
  }
  const wood = new MeshLambertMaterial({ vertexColors: true, side: 2 });
  const steps = new Mesh(podium.build(), wood);
  steps.castShadow = true;
  steps.receiveShadow = true;
  const acorn = goldenAcorn();
  const effects = createEffects({ capacity: 900 });
  scene.add(island.group, steps, acorn.group, effects.object);

  const models = critters.slice(0, PLACES.length).map((c, i) => {
    const model = createCritterModel(c);
    const [x, y, z] = PLACES[i] as (typeof PLACES)[number];
    model.root.position.set(x, y, z);
    // Critters look down -z; these look at the camera.
    model.root.rotation.y = Math.PI + x * 0.08;
    scene.add(model.root);
    return model;
  });

  const camera = new PerspectiveCamera(32, 1, 0.1, 600);
  let distance = 16;
  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const perMetre = 2 * Math.tan((camera.fov * Math.PI) / 360);
    distance = Math.max(HIGH, WIDE / camera.aspect) / perMetre + 2;
    // On its side, the words stand to the right of the podium.
    if (w > h) camera.setViewOffset(w, h, Math.round(w * 0.2), 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  const quality = createQuality(renderer, env.sun, resize);
  resize();
  window.addEventListener("resize", resize);

  const focus = { x: 0, y: 0, z: 0 };
  let time = 0;
  let last = -1;
  let nextFirework = 0.3;
  let nextCheer = 0.2;
  let cheers = 0;
  renderer.setAnimationLoop((now: number) => {
    quality.frame(now);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    if (time >= nextCheer && models.length > 0) {
      // The winner cheers every other time, the rest take turns.
      const others = Math.max(1, models.length - 1);
      const i = cheers % 2 ? 1 + ((cheers >> 1) % others) : 0;
      models[i]?.react(cheers % 4 === 2 ? "hop" : "celebrate");
      cheers++;
      nextCheer = time + CHEER_GAP;
    }
    if (time >= nextFirework) {
      const wide = Math.min(6, 3.2 * Math.max(1, camera.aspect * 1.4));
      effects.burst("firework", {
        x: (Math.random() * 2 - 1) * wide,
        y: 6.6 + Math.random() * 2.6,
        z: -4,
      });
      if (Math.random() < 0.6)
        effects.burst(
          "confetti",
          { x: Math.random() < 0.5 ? -3.6 : 3.6, y: 1.5, z: 1 },
          45,
        );
      nextFirework = time + FIREWORK_GAP;
    }
    for (const m of models) m.update(dt, "run", 0, 0);
    const y = 2.6 + CRITTER_TOP + 0.55 + 0.12 * Math.sin(time * 2);
    acorn.group.position.set(0, y, 0);
    acorn.group.rotation.set(0.12, time * 1.3, 0.1);
    effects.trail("sparkle", { x: 0, y: y + 0.6, z: 0.3 }, dt);
    effects.update(dt);
    env.update(dt, focus);
    camera.position.set(
      Math.sin(time * 0.25) * 1.2,
      MIDDLE + distance * 0.16,
      distance,
    );
    camera.lookAt(0, MIDDLE, 0);
    renderer.render(scene, camera);
  });

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      steps.geometry.dispose();
      wood.dispose();
      acorn.dispose();
      effects.dispose();
      island.dispose();
      env.dispose();
      releaseCritterArt();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
