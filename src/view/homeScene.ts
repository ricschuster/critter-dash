/**
 * The home screen's meadow: one big critter on a little island, with the
 * player's habitat round it and other critters strolling behind. The camera
 * leaves room for the menu below it (portrait) or to its right (landscape),
 * and can glide to one habitat spot and back.
 */

import {
  Group,
  Mesh,
  MeshBasicMaterial,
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
import { emptyHabitat, type Habitat, type HabitatSpot } from "../core/habitat";
import { lookKey } from "../core/look";
import type { FestivalId } from "../core/season";
import type { Critter } from "../core/types";
import {
  CRITTER_MID,
  type CritterModel,
  createCritterModel,
  releaseCritterArt,
} from "./critterModels";
import { createEffects, friendTrail, twinkle } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { createHomeDecor, festiveMeadow, plantOf } from "./festival/home";
import { snowOn } from "./festival/snow";
import { createHabitatView } from "./habitat";
import { groundY, MEADOW, PLACES, skyHeight } from "./habitat/layout";
import { createStroller, distanceToWay, type Stroller } from "./habitat/stroll";
import { Paint, SHAPES, sceneryRandom } from "./paint";
import { createProp, type PropKind } from "./props";
import { createQuality } from "./quality";
import { createDrawReadout } from "./readout";
import type { Theme } from "./themes";

export interface HomeScene {
  setCritter(critter: Critter): void;
  setHabitat(habitat: Habitat): void;
  /** Critters that stroll about, up to MAX_FRIENDS; the same ones stay put. */
  setFriends(friends: readonly Critter[]): void;
  /** The visitor of the day, who stands beside the critter; null for none. */
  setGuest(guest: Critter | null): void;
  /** Glides the camera to a habitat spot, or back to the critter. */
  look(spot: HabitatSpot | null): void;
  /** Turns the critter: its back to the camera, or its face again. */
  turn(behind: boolean): void;
  celebrate(): void;
  dispose(): void;
}

/** Where on the screen the critter stands, and how much of its height it fills. */
export interface Framing {
  x: number;
  y: number;
  share: number;
}

export interface HomeOptions {
  framing?: (w: number, h: number) => Framing;
  habitat?: Habitat;
  friends?: readonly Critter[];
  guest?: Critter | null;
  /** The festival that runs; the scene is built again for another. */
  festival?: FestivalId | null;
  /** The guest was tapped. */
  onGuest?: () => void;
  /** Every frame with a guest: the point over its head, in pixels. */
  overGuest?: (x: number, y: number) => void;
  /** Called once, after the first frame. */
  onDrawn?: () => void;
}

export const MAX_FRIENDS = 3;
/** Friends are a little smaller, so the main critter stays the star. */
const FRIEND_SIZE = 0.6;
/** The visitor of the day, a step behind the critter. */
const GUEST = { x: 1.3, z: -0.75, size: 0.72, top: 2.25 } as const;
/** Upright screens are narrow, so there it stands closer and further back. */
const GUEST_TALL = { x: 1.02, z: -1.25 } as const;
/** It hops now and then, to be seen (seconds). */
const GUEST_HOPS = 5;

/** The usual place: over the home menu, or to its left. */
function homeFraming(w: number, h: number): Framing {
  if (w > h) return { x: 0.27, y: 0.57, share: 0.5 };
  return {
    x: 0.5,
    y: h > 2 * w ? 0.44 : 0.385,
    share: Math.min(0.27, (0.6 * w) / h),
  };
}

/** Critters look down -z; this one looks at the camera, or away from it. */
export const FACING = { front: Math.PI - 0.32, behind: 0.42 } as const;
/** How fast it turns: the share of the way left goes down by e in 1/TURN s. */
export const TURN = 7;

/** How far the camera looks down, as height over distance. */
const LIFT = { tall: 0.2, wide: 0.21 } as const;

/** A prop's kind, x, z and size. */
export type PropSpot = readonly [PropKind, number, number, number];

/** Trees at the far sides, small things round the edge. */
const PROPS: readonly PropSpot[] = [
  ["tree", -5.9, -4.6, 1],
  ["birch", 7, -4.9, 0.95],
  ["bush", -4.2, -3.8, 0.8],
  ["bush", 4.2, -3.7, 0.8],
  ["bush", 0.2, -7.9, 0.7],
  ["rock", 5.2, -1.4, 0.8],
  ["mushroom", -4.4, -0.6, 0.8],
  ["flowers", -2.7, -0.4, 0.75],
  ["flowers", 2.9, -0.5, 0.75],
  ["flowers", -1.7, 1.7, 0.7],
  ["flowers", 3.6, 1.5, 0.8],
  ["tuft", -1.05, 2.5, 0.8],
  ["tuft", 1.75, 1.9, 0.75],
  ["flowers", -3.6, 2.2, 0.9],
  ["tuft", 3.1, -3.1, 0.8],
  ["tuft", -3.1, -4.2, 0.8],
];

/** The little meadow island with these props on it. */
export function buildIsland(
  theme: Theme,
  props: readonly PropSpot[],
  /** Snow lies on the ground and on the plants. */
  snowy = false,
): { group: Group; dispose(): void } {
  const { a, b, rim, layers } = theme.ground;
  const lit = new Paint();
  const glow = new Paint();
  lit.add(SHAPES.ball, [0, -0.62, 0], [MEADOW, 0.62, MEADOW], a, b);
  lit.add(SHAPES.ball, [0, -0.8, 0], [MEADOW + 0.25, 0.6, MEADOW + 0.25], rim);
  lit.add(
    SHAPES.ball,
    [0, -1.95, 0],
    [MEADOW * 0.95, 1.7, MEADOW * 0.95],
    layers[2],
    layers[1],
  );
  lit.add(
    SHAPES.ball,
    [0, -3.2, 0],
    [MEADOW * 0.62, 2.2, MEADOW * 0.62],
    layers[2],
    layers[0],
  );
  const rnd = sceneryRandom(7);
  for (const [kind, x, z, size] of props) {
    const prop = createProp(kind, theme);
    const y = groundY(x, z);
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
    if (snowy && paint === lit) snowOn(m.geometry);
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

interface Friend {
  species: string;
  id: string;
  model: CritterModel;
  walk: Stroller;
  trail: ReturnType<typeof friendTrail>;
  /** 1 shown, 0 out of the way of the camera. */
  size: number;
}

/** Where the camera looks and from where; eased from one to the next. */
interface Shot {
  at: Vector3;
  distance: number;
  /** Angle round the target, and height over distance. */
  side: number;
  lift: number;
}

export function createHomeScene(
  container: HTMLElement,
  critter: Critter,
  options: HomeOptions = {},
): HomeScene {
  const framing = options.framing ?? homeFraming;
  const renderer = new WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);
  const scene = new Scene();
  const festival = options.festival ?? null;
  const theme = festiveMeadow(festival);
  const snowy = festival === "winter";
  const env = createEnvironment(scene, theme, {
    floorY: -9,
    cloudY: -3,
    zRange: [10, -120],
    shadowHalf: 9,
  });
  const island = buildIsland(
    theme,
    PROPS.map(([kind, ...at]) => [plantOf(kind, festival), ...at] as const),
    snowy,
  );
  const effects = createEffects();
  const habitat = createHabitatView(
    effects,
    options.habitat ?? emptyHabitat(),
    snowy,
  );
  scene.add(island.group, effects.object, habitat.object);
  const decor = festival && createHomeDecor(festival);
  if (decor) scene.add(decor.object);
  const camera = new PerspectiveCamera(32, 1, 0.1, 600);

  let model: CritterModel;
  let yaw: number = FACING.front;
  let facing: number = FACING.front;
  let trail = friendTrail(critter);
  let species = critter.speciesId;
  const setCritter = (c: Critter) => {
    species = c.speciesId;
    trail = friendTrail(c);
    model?.root.removeFromParent();
    model = createCritterModel(c);
    model.root.rotation.y = yaw;
    scene.add(model.root);
  };
  setCritter(critter);

  let friends: Friend[] = [];
  const setFriends = (list: readonly Critter[]) => {
    const lookOf = (c: Critter) => `${c.id}|${lookKey(c)}`;
    const wanted = list.slice(0, MAX_FRIENDS);
    const stay = friends.filter((f) => wanted.some((c) => lookOf(c) === f.id));
    for (const f of friends)
      if (!stay.includes(f)) f.model.root.removeFromParent();
    friends = stay;
    for (const c of wanted) {
      if (friends.some((f) => f.id === lookOf(c))) continue;
      const friend: Friend = {
        id: lookOf(c),
        species: c.speciesId,
        model: createCritterModel(c),
        walk: createStroller(friends.map((f) => f.walk)),
        trail: friendTrail(c),
        size: 1,
      };
      scene.add(friend.model.root);
      friends.push(friend);
    }
  };
  setFriends(options.friends ?? []);

  let guest: CritterModel | null = null;
  let guestSpecies = "";
  let nextHop = 1.5;
  const setGuest = (c: Critter | null) => {
    guest?.root.removeFromParent();
    guest = c && createCritterModel(c);
    guestSpecies = c?.speciesId ?? "";
    if (!guest) return;
    guest.root.rotation.y = Math.PI + 0.3;
    guest.root.scale.setScalar(GUEST.size);
    scene.add(guest.root);
  };
  setGuest(options.guest ?? null);
  const head = new Vector3();
  const updateGuest = (dt: number) => {
    if (!guest) return;
    guest.update(dt, "run", 0, 0);
    const { x, z } = camera.aspect > 0.7 ? GUEST : GUEST_TALL;
    guest.root.position.set(x, groundY(x, z), z);
    if (time > nextHop) {
      guest.react("hop");
      nextHop = time + GUEST_HOPS;
    }
    head.copy(guest.root.position);
    head.y += GUEST.top * GUEST.size;
    head.project(camera);
    const { clientWidth, clientHeight } = container;
    options.overGuest?.(
      ((head.x + 1) / 2) * clientWidth,
      ((1 - head.y) / 2) * clientHeight,
    );
  };

  let spot: HabitatSpot | null = null;
  const goal: Shot = { at: new Vector3(), distance: 9, side: 0, lift: 0.2 };
  const shot: Shot = { ...goal, at: new Vector3() };
  /** The shot for the current spot and screen. */
  const aim = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const wide = w > h;
    const perMetre = 2 * Math.tan((camera.fov * Math.PI) / 360);
    if (!spot) {
      goal.at.set(0, CRITTER_MID, 0);
      goal.distance = (CRITTER_MID * 2.1) / framing(w, h).share / perMetre;
      goal.side = 0;
      goal.lift = wide ? LIFT.wide : LIFT.tall;
      return;
    }
    const { x, z, look } = PLACES[spot];
    const [ax, az] = look.at ?? [x, z];
    const y = spot === "sky" ? skyHeight(w, h) : groundY(ax, az) + look.y;
    goal.at.set(ax, y, az);
    // Fit the item in the part of the screen that is free.
    const shareX = wide ? 0.38 : 0.8;
    const shareY = wide ? 0.68 : 0.3;
    goal.distance =
      Math.max(look.h / shareY, look.w / (shareX * (w / h))) / perMetre;
    goal.side = look.side;
    goal.lift = look.lift;
  };

  /** Is a friend between the camera and the habitat spot it looks at? */
  const inTheWay = (p: Stroller): boolean => {
    if (!spot || spot === "path" || spot === "sky") return false;
    const { x, z } = goal.at;
    // From a little before the item, so friends behind it stay.
    const from = (d: number) => ({
      x: x + Math.sin(goal.side) * d,
      z: z + Math.cos(goal.side) * d,
    });
    return distanceToWay(p, from(0.9), from(goal.distance)) < 1.25;
  };

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const { x, y } = framing(w, h);
    camera.setViewOffset(
      w,
      h,
      Math.round((0.5 - x) * w),
      Math.round((0.5 - y) * h),
      w,
      h,
    );
    habitat.resize(w, h);
    aim();
    // A turned screen gets its new picture at once.
    shot.at.copy(goal.at);
    shot.distance = goal.distance;
    shot.side = goal.side;
    shot.lift = goal.lift;
  };
  const quality = createQuality(renderer, env.sun, resize);
  const draws = createDrawReadout(renderer);
  resize();
  window.addEventListener("resize", resize);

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
    const hit = (m: CritterModel, size: number) => {
      middle.copy(m.root.position);
      middle.y += CRITTER_MID * size;
      return ray.ray.distanceToPoint(middle) < 1.05 * size;
    };
    if (guest && !hit(model, 0.8) && hit(guest, GUEST.size)) {
      const motif = critterSound(guestSpecies);
      if (motif) play(motif);
      options.onGuest?.();
      return;
    }
    // The main critter stands in front, so it is asked first.
    const friend = hit(model, 1)
      ? undefined
      : friends.find((f) => hit(f.model, FRIEND_SIZE));
    const tapped = friend?.model ?? model;
    tapped.react("hop");
    const motif = critterSound(friend?.species ?? species);
    if (motif) play(motif);
    const { x, y, z } = tapped.root.position;
    effects.burst("dust", { x, y: y + 0.1, z: z + 0.3 }, friend ? 6 : 10);
  };
  renderer.domElement.addEventListener("pointerdown", onTap);

  const focus = { x: 0, y: 0, z: 0 };
  let time = 0;
  let last = -1;
  let onDrawn = options.onDrawn;
  renderer.setAnimationLoop((now: number) => {
    quality.frame(now);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    yaw += (facing - yaw) * (1 - Math.exp(-dt * TURN));
    model.root.rotation.y = yaw;
    model.update(dt, "run", 0, 0);
    if (trail) twinkle(effects, trail, dt);
    const walks = friends.map((f) => f.walk);
    for (const f of friends) {
      const { model: m, walk } = f;
      // One that stands before the item being tried on makes room.
      const room = inTheWay(walk) ? 0 : 1;
      f.size += (room - f.size) * (1 - Math.exp(-dt * 9));
      m.root.visible = f.size > 0.02;
      m.root.scale.setScalar(FRIEND_SIZE * Math.max(0.02, f.size));
      walk.update(dt, walks);
      m.root.position.set(walk.x, groundY(walk.x, walk.z), walk.z);
      m.root.rotation.y = walk.yaw;
      m.update(dt, "run", 0, walk.speed);
      if (f.trail && walk.speed > 0 && f.size > 0.5) {
        const { x, y, z } = m.root.position;
        effects.trail(f.trail, { x, y: y + 0.5, z }, dt * 0.6);
      }
    }
    habitat.update(time, dt);
    decor?.update(time, dt);
    effects.update(dt);
    env.update(dt, focus);

    const ease = 1 - Math.exp(-dt * 4.5);
    shot.at.lerp(goal.at, ease);
    shot.distance += (goal.distance - shot.distance) * ease;
    shot.side += (goal.side - shot.side) * ease;
    shot.lift += (goal.lift - shot.lift) * ease;
    const side = shot.side + Math.sin(time * 0.25) * 0.07;
    const d = shot.distance;
    camera.position.set(
      shot.at.x + Math.sin(side) * d,
      shot.at.y + d * (shot.lift + 0.012 * Math.sin(time * 0.4)),
      shot.at.z + Math.cos(side) * d,
    );
    camera.lookAt(shot.at);
    camera.updateMatrixWorld();
    updateGuest(dt);
    draws.begin();
    renderer.render(scene, camera);
    draws.end(now);
    onDrawn?.();
    onDrawn = undefined;
  });

  return {
    setCritter(c) {
      setCritter(c);
      model.react("hop");
    },
    setHabitat: habitat.set,
    setFriends,
    setGuest,
    turn(behind) {
      facing = behind ? FACING.behind : FACING.front;
    },
    look(next) {
      spot = next;
      aim();
    },
    celebrate() {
      model.react("celebrate");
      const at = spot ? goal.at : { x: 0, y: 2.5, z: 0 };
      effects.burst("confetti", { x: at.x, y: at.y + 0.6, z: at.z + 1 });
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      habitat.dispose();
      decor?.dispose();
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
