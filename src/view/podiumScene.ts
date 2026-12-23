/**
 * The results' podium in the world of the race: the top three on their steps,
 * and those of ours who are not among them clapping beside it. It fits itself
 * into the area it is given and glides when that changes.
 */
import {
  CanvasTexture,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { isCalm } from "./calm";
import { isCovered } from "./covered";
import {
  type CritterModel,
  createCritterModel,
  type Reaction,
  releaseCritterArt,
} from "./critterModels";
import { createEffects, friendTrail } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { type Area, centreOn, distanceFor } from "./framing";
import {
  createGadgetModel,
  type GadgetModel,
  releaseGadgetArt,
} from "./gadgetModels";
import { groundY } from "./habitat/layout";
import { buildIsland, type PropSpot } from "./homeScene";
import { createNameTag, GOLD_PLATE } from "./nameTag";
import { Paint } from "./paint";
import type { PodiumCast, Stand } from "./podium";
import { createQuality } from "./quality";
import type { Theme } from "./themes";

export interface PodiumScene {
  /** The area changed: glide there, or be there at once. */
  refit(glide: boolean): void;
  dispose(): void;
}

export interface PodiumOptions {
  /** The part of the screen for the podium; asked again on every resize. */
  area: () => Area;
  /** Throws confetti and swoops in; false when the podium is only shown again. */
  party: boolean;
  /** Called once, after the first frame. */
  onDrawn?: () => void;
}

const STEP_W = 2.3;
const STEP_D = 2.3;
/** By place: x, height, and the colours of its foot and top. */
const STEPS = [
  { x: 0, y: 2.25, low: 0xf09d0c, high: 0xffd84a },
  { x: -STEP_W, y: 1.75, low: 0x8593b3, high: 0xdfe8f5 },
  { x: STEP_W, y: 1.35, low: 0xb0622a, high: 0xf0a868 },
] as const;
/** Beside and before the steps: x and z. */
const GROUND = [
  [3.6, 2.2],
  [-3.6, 2.2],
  [0, 3.5],
] as const;
/** Where a relay team stands, and how big each then is. */
const TEAM = [
  [-0.5, 0.45],
  [0.5, 0.45],
  [-0.5, -0.6],
  [0.5, -0.6],
] as const;
const TEAM_SIZE = 0.62;

/**
 * What must be in the picture (metres) and its middle, by how many of ours are
 * on the ground: none, one at the right, or some on both sides.
 */
const FITS = [
  { wide: 7.5, high: 5.7, x: 0, y: 2.15 },
  { wide: 9.1, high: 6.7, x: 0.65, y: 1.75 },
  { wide: 10.3, high: 6.7, x: 0, y: 1.75 },
] as const;
/** An event's giant and its tiny ones, drawn so that all fit on their steps. */
const LEAST = 0.78;
const MOST = 1.35;
/** More picture above a giant (metres). */
const GIANT_ROOM = 0.9;
const LIFT = 0.2;
const SWOOP_S = 1;
const CONFETTI_S = 2.4;
/** The widest a name may be on a step. */
const NAME_W = 2;

/** Trees behind, small things round the edge, in the kinds of the theme. */
function propSpots({ props }: Theme): PropSpot[] {
  const from = (list: readonly PropSpot[0][], i: number) =>
    list[i % list.length] as PropSpot[0];
  return [
    [from(props.big, 0), -5.7, -3.4, 1.05],
    [from(props.big, 1), 5.8, -3.6, 1],
    [from(props.big, 2), 2.9, -6.2, 0.85],
    [from(props.big, 0), -2.6, -6.6, 0.9],
    [from(props.mid, 0), -4.7, -0.7, 0.8],
    [from(props.mid, 1), 4.9, -0.9, 0.8],
    [from(props.mid, 2), 6.6, 0.9, 0.8],
    [from(props.small, 0), -5.5, 2.4, 0.9],
    [from(props.small, 1), -1.9, 2.6, 0.75],
    [from(props.small, 2), 1.7, 2.9, 0.75],
    [from(props.small, 0), 5.5, 3, 0.9],
  ];
}

/** A block with round edges, its foot in the ground. */
function stepShape(height: number): ExtrudeGeometry {
  const r = 0.14;
  const w = STEP_W / 2 - r - 0.02;
  const s = new Shape();
  s.moveTo(-w, -0.7);
  s.lineTo(w, -0.7);
  s.lineTo(w, height - r - 0.1);
  s.quadraticCurveTo(w, height - r, w - 0.1, height - r);
  s.lineTo(-w + 0.1, height - r);
  s.quadraticCurveTo(-w, height - r, -w, height - r - 0.1);
  s.closePath();
  return new ExtrudeGeometry(s, {
    depth: STEP_D - 2 * r,
    bevelSize: r,
    bevelThickness: r,
    bevelSegments: 3,
    curveSegments: 4,
  }).translate(0, 0, -STEP_D / 2 + r);
}

/** The place in big white figures. */
function numberPlate(place: number): { mesh: Mesh; dispose(): void } {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  if (c) {
    c.font = "900 112px Fredoka, system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 16;
    c.strokeStyle = "rgba(59, 47, 74, 0.55)";
    c.strokeText(String(place), 64, 70);
    c.fillStyle = "#fff";
    c.fillText(String(place), 64, 70);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const geometry = new PlaneGeometry(1, 1);
  const material = new MeshBasicMaterial({
    map,
    transparent: true,
    toneMapped: false,
  });
  return {
    mesh: new Mesh(geometry, material),
    dispose() {
      for (const x of [map, geometry, material]) x.dispose();
    },
  };
}

interface Guest {
  model: CritterModel;
  trail: ReturnType<typeof friendTrail>;
  gadget: GadgetModel | null;
  ours: boolean;
  onGround: boolean;
  place: number;
  next: number;
}

export function createPodiumScene(
  container: HTMLElement,
  cast: PodiumCast,
  theme: Theme,
  options: PodiumOptions,
): PodiumScene {
  const calm = isCalm();
  const party = options.party && !calm;
  const renderer = new WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const env = createEnvironment(scene, theme, {
    floorY: -9,
    cloudY: -3,
    zRange: [10, -120],
    shadowHalf: 9,
  });
  const island = buildIsland(theme, propSpots(theme));
  const effects = createEffects({ capacity: 700, dust: theme.dust });
  const paint = new Paint();
  for (const stand of cast.steps) {
    const step = STEPS[stand.place - 1];
    if (!step) continue;
    const shape = stepShape(step.y);
    paint.add(shape, [step.x, 0, 0], 1, step.low, step.high);
    shape.dispose();
  }
  const wood = new MeshLambertMaterial({ vertexColors: true });
  const steps = new Mesh(paint.build(), wood);
  steps.castShadow = true;
  steps.receiveShadow = true;
  scene.add(island.group, steps, effects.object);

  const signs: { dispose(): void }[] = [];
  const nameAt = (s: Stand, x: number, y: number, z: number) => {
    const crown = s.critters[0]?.looks?.includes("plate") && !s.critters[1];
    const own = s.name === s.critters[0]?.name;
    const tag = createNameTag(
      s.name,
      crown && own ? GOLD_PLATE : s.colour,
      crown,
    );
    // It stands in the world here, so what is before it covers it.
    (tag.mesh.material as MeshBasicMaterial).depthTest = true;
    tag.mesh.renderOrder = 1;
    tag.mesh.position.set(x, y, z);
    tag.mesh.scale.setScalar(Math.min(1.15, NAME_W / tag.width));
    scene.add(tag.mesh);
    signs.push(tag);
  };

  const guests: Guest[] = [];
  const place = (s: Stand, x: number, y: number, z: number, yaw: number) => {
    const team = s.critters.length > 1;
    for (const [i, c] of s.critters.entries()) {
      const [dx, dz] = team ? (TEAM[i] ?? TEAM[0]) : [0, 0];
      const model = createCritterModel(c);
      model.root.position.set(x + dx, y, z + dz);
      model.root.rotation.y = yaw;
      if (team) model.root.scale.setScalar(TEAM_SIZE);
      else if (c.size)
        model.root.scale.setScalar(
          Math.min(MOST, Math.max(LEAST, c.size)) / c.size,
        );
      scene.add(model.root);
      const gadget = s.gadgetId ? createGadgetModel(s.gadgetId) : null;
      // Nothing to ride on up here, and a hat stays on the head.
      const fits =
        gadget && gadget.slot !== "under" && !(gadget.slot === "head" && c.hat);
      if (fits) model.attach(gadget.slot, gadget.object);
      guests.push({
        model,
        trail: friendTrail(c),
        gadget: fits ? gadget : null,
        ours: s.ours,
        onGround: s.place > 3,
        place: s.place,
        next: s.ours ? 0.1 : 0.25 * s.place + 0.3 * i,
      });
    }
  };
  for (const s of cast.steps) {
    const step = STEPS[s.place - 1];
    if (!step) continue;
    // Critters look down -z; these look at the camera, a little to the middle.
    place(s, step.x, step.y, 0.1, Math.PI + step.x * 0.1);
    const front = STEP_D / 2 + 0.03;
    nameAt(s, step.x, step.y - 1.03, front);
    const plate = numberPlate(s.place);
    plate.mesh.position.set(step.x, step.y - 0.46, front);
    plate.mesh.scale.setScalar(0.85);
    scene.add(plate.mesh);
    signs.push(plate);
  }
  for (const [i, s] of cast.ground.entries()) {
    const at = GROUND[i];
    if (!at) break;
    const [x, z] = at;
    const y = groundY(x, z);
    // Half to the camera, half to the winners.
    place(s, x, y, z, Math.PI - Math.sign(x) * 0.75);
    nameAt(s, x, y + 0.3, z + 1.2);
  }

  const usual = FITS[Math.min(2, cast.ground.length)] ?? FITS[0];
  const giant = cast.steps.some((s) =>
    s.critters.some((c) => (c.size ?? 1) > 1),
  );
  const fit = giant
    ? {
        ...usual,
        high: usual.high + GIANT_ROOM,
        y: usual.y + GIANT_ROOM / 2,
      }
    : usual;
  const camera = new PerspectiveCamera(28, 1, 0.1, 600);
  const goal = { x: 0, y: 0, w: 1, h: 1, distance: 16 };
  const shot = { ...goal };
  let screen = { w: 1, h: 1 };
  const refit = (glide: boolean) => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    screen = { w, h };
    Object.assign(goal, options.area());
    goal.distance = distanceFor(goal, h, camera.fov, fit.wide, fit.high);
    if (!glide || calm) Object.assign(shot, goal);
  };
  const resize = () => {
    refit(false);
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(screen.w, screen.h, false);
    camera.aspect = screen.w / screen.h;
  };
  const quality = createQuality(renderer, env.sun, resize);
  resize();
  window.addEventListener("resize", resize);

  const reactionOf = (g: Guest, n: number): Reaction =>
    g.onGround
      ? n % 2
        ? "hop"
        : "celebrate"
      : n % 3 === 2
        ? "hop"
        : "celebrate";
  const focus = { x: 0, y: 0, z: 0 };
  let time = 0;
  let last = -1;
  let turns = 0;
  let nextConfetti = 0;
  let onDrawn = options.onDrawn;
  renderer.setAnimationLoop((now: number) => {
    // A new friend has the screen: no need to draw behind it.
    if (isCovered() && !onDrawn) {
      last = now;
      return;
    }
    quality.frame(now);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    for (const g of guests) {
      if (time >= g.next) {
        g.model.react(reactionOf(g, turns++));
        // Ours cheer most, then the winner.
        g.next = time + (g.ours ? 1.9 : 2.1 + 0.6 * g.place) + Math.random();
      }
      g.model.update(dt, "run", 0, 0);
      g.gadget?.update(dt);
      if (g.trail) {
        const { x, y, z } = g.model.root.position;
        effects.trail(g.trail, { x, y: y + 1, z }, dt * 0.6);
      }
    }
    if (party && time < CONFETTI_S && time >= nextConfetti) {
      for (const side of [-1, 1])
        effects.burst(
          "confetti",
          { x: side * 3.3, y: 2.6, z: 1.6 },
          nextConfetti === 0 ? 70 : 24,
        );
      effects.burst("sparkle", { x: 0, y: 4.6, z: 0.4 });
      nextConfetti = time + 0.55;
    }
    effects.update(dt);
    env.update(dt, focus);

    const ease = 1 - Math.exp(-dt * 6);
    for (const k of ["x", "y", "w", "h", "distance"] as const)
      shot[k] += (goal[k] - shot[k]) * ease;
    // It comes in from the side, a little far off.
    const left = party ? Math.max(0, 1 - time / SWOOP_S) ** 3 : 0;
    const sway = calm ? 0 : Math.sin(time * 0.35) * 0.05;
    const side = sway - left * 0.55;
    const d = shot.distance * (1 + left * 0.35);
    camera.position.set(
      fit.x + Math.sin(side) * d,
      fit.y + d * LIFT,
      Math.cos(side) * d,
    );
    camera.lookAt(fit.x, fit.y, 0);
    centreOn(camera, shot, screen.w, screen.h);
    renderer.render(scene, camera);
    onDrawn?.();
    onDrawn = undefined;
  });

  return {
    refit,
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      for (const s of signs) s.dispose();
      steps.geometry.dispose();
      wood.dispose();
      effects.dispose();
      island.dispose();
      env.dispose();
      releaseCritterArt();
      releaseGadgetArt();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
