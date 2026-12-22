/**
 * The home screen's meadow: one big critter on a little island. The camera
 * leaves room for the menu below it (portrait) or to its right (landscape).
 */
import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import type { Critter } from "../core/types";
import {
  CRITTER_MID,
  type CritterModel,
  createCritterModel,
  releaseCritterArt,
} from "./critterModels";
import { createEffects } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { Paint, SHAPES, sceneryRandom } from "./paint";
import { createProp, type PropKind } from "./props";
import { THEMES } from "./themes";

export interface HomeScene {
  setCritter(critter: Critter): void;
  celebrate(): void;
  dispose(): void;
}

/** Where on the screen the critter stands, and how much of its height it fills. */
export interface Framing {
  x: number;
  y: number;
  share: number;
}

/** The usual place: over the home menu, or to its left. */
function homeFraming(w: number, h: number): Framing {
  if (w > h) return { x: 0.27, y: 0.54, share: 0.62 };
  return {
    x: 0.5,
    y: h > 2 * w ? 0.37 : 0.33,
    share: Math.min(0.36, (0.78 * w) / h),
  };
}

const ISLAND = 7.5;

/** Trees behind and at the sides, small things round the critter's feet. */
const PROPS: readonly [PropKind, number, number, number][] = [
  ["tree", -4.6, -3.6, 1.05],
  ["birch", 4.4, -4.1, 1.1],
  ["tree", 1.3, -6, 0.9],
  ["birch", -1.9, -5.8, 0.8],
  ["bush", -3, -2.2, 0.9],
  ["bush", 3.3, -2, 0.8],
  ["rock", 5.6, -1, 0.8],
  ["mushroom", -4.2, 0.3, 0.8],
  ["flowers", -2.3, 0.6, 0.9],
  ["flowers", 2.4, 0.9, 0.9],
  ["flowers", 3.8, 1.6, 0.8],
  ["tuft", -1.7, 1.9, 0.9],
  ["tuft", 1.8, 2.3, 0.8],
  ["flowers", -3.5, 2.4, 0.9],
];

function buildIsland(): { group: Group; dispose(): void } {
  const theme = THEMES.meadow;
  const { a, b, rim, layers } = theme.ground;
  const lit = new Paint();
  const glow = new Paint();
  lit.add(SHAPES.ball, [0, -0.62, 0], [ISLAND, 0.62, ISLAND], a, b);
  lit.add(SHAPES.ball, [0, -0.8, 0], [ISLAND + 0.25, 0.6, ISLAND + 0.25], rim);
  lit.add(
    SHAPES.ball,
    [0, -1.95, 0],
    [ISLAND * 0.95, 1.7, ISLAND * 0.95],
    layers[2],
    layers[1],
  );
  lit.add(
    SHAPES.ball,
    [0, -3.2, 0],
    [ISLAND * 0.62, 2.2, ISLAND * 0.62],
    layers[2],
    layers[0],
  );
  const rnd = sceneryRandom(7);
  for (const [kind, x, z, size] of PROPS) {
    const prop = createProp(kind, theme);
    // The ground bends down toward the edge.
    const y = -0.62 * (1 - Math.sqrt(1 - (x * x + z * z) / ISLAND ** 2));
    const turn = rnd() * 6.28;
    lit.merge(prop.lit, [x, y - 0.03, z], size, turn);
    glow.merge(prop.glow, [x, y - 0.03, z], size, turn);
  }
  const group = new Group();
  const parts = [
    { paint: lit, material: new MeshLambertMaterial({ vertexColors: true }) },
    { paint: glow, material: new MeshBasicMaterial({ vertexColors: true }) },
  ].filter((p) => !p.paint.empty);
  const meshes = parts.map(({ paint, material }) => {
    const m = new Mesh(paint.build(), material);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  });
  return {
    group,
    dispose() {
      for (const m of meshes) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}

export function createHomeScene(
  container: HTMLElement,
  critter: Critter,
  framing: (w: number, h: number) => Framing = homeFraming,
): HomeScene {
  const renderer = new WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const env = createEnvironment(scene, THEMES.meadow, {
    floorY: -9,
    cloudY: -3,
    zRange: [10, -120],
    shadowHalf: 9,
  });
  const island = buildIsland();
  const effects = createEffects();
  scene.add(island.group, effects.object);
  const camera = new PerspectiveCamera(32, 1, 0.1, 600);

  let model: CritterModel;
  const setCritter = (c: Critter) => {
    model?.root.removeFromParent();
    model = createCritterModel(c);
    // Critters look down -z; turn this one to the camera.
    model.root.rotation.y = Math.PI - 0.32;
    scene.add(model.root);
  };
  setCritter(critter);

  /** Distance from the camera to the critter. */
  let distance = 9;
  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const { x, y, share } = framing(w, h);
    camera.setViewOffset(
      w,
      h,
      Math.round((0.5 - x) * w),
      Math.round((0.5 - y) * h),
      w,
      h,
    );
    const size = CRITTER_MID * 2.1;
    distance = size / share / (2 * Math.tan((camera.fov * Math.PI) / 360));
  };
  resize();
  window.addEventListener("resize", resize);

  const onTap = () => {
    model.react("hop");
    effects.burst("dust", { x: 0, y: 0.1, z: 0.3 }, 10);
  };
  renderer.domElement.addEventListener("pointerdown", onTap);

  const focus = { x: 0, y: 0, z: 0 };
  let time = 0;
  let last = -1;
  renderer.setAnimationLoop((now: number) => {
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    model.update(dt, "run", 0, 0);
    effects.update(dt);
    env.update(dt, focus);
    const swing = Math.sin(time * 0.25) * 0.16;
    camera.position.set(
      Math.sin(swing) * distance,
      CRITTER_MID + distance * (0.17 + 0.015 * Math.sin(time * 0.4)),
      Math.cos(swing) * distance,
    );
    camera.lookAt(0, CRITTER_MID, 0);
    renderer.render(scene, camera);
  });

  return {
    setCritter(c) {
      setCritter(c);
      model.react("hop");
    },
    celebrate() {
      model.react("celebrate");
      effects.burst("confetti", { x: 0, y: 2.5, z: 0 });
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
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
