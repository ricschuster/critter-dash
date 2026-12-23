/**
 * The home habitat (issue #54): a model for each item and each spot's plain
 * default, and the six spots of the home meadow that hold them.
 */
import { Group, Mesh } from "three";
import { HABITAT_SPOTS, type Habitat, type HabitatSpot } from "../core/habitat";
import type { Effects } from "./effects";
import { snowOn } from "./festival/snow";
import {
  christmasTree,
  eggNest,
  jackLantern,
  sandCastle,
} from "./habitat/festive";
import {
  appleTree,
  blossomTree,
  burrow,
  logHouse,
  mushroomCottage,
  plainTree,
  sunflower,
  treeHouse,
} from "./habitat/growing";
import {
  createHabitatArt,
  type HabitatArt,
  type Idle,
  Kit,
  type Puff,
} from "./habitat/kit";
import { groundY, PLACES, skyHeight } from "./habitat/layout";
import {
  bubbleSpring,
  duckPond,
  puddle,
  seesaw,
  slide,
  stump,
  swing,
  waterfall,
} from "./habitat/playing";
import {
  balloon,
  kites,
  lanternPath,
  littleCloud,
  pebbles,
  rainbow,
  shellPath,
  steppingStones,
} from "./habitat/roaming";

type Build = (k: Kit) => Idle;

const DEFAULTS: Record<HabitatSpot, Build> = {
  house: burrow,
  water: puddle,
  tree: plainTree,
  play: stump,
  path: pebbles,
  sky: littleCloud,
};

const BUILDS: Record<string, Build> = {
  "log-house": logHouse,
  "mushroom-cottage": mushroomCottage,
  "tree-house": treeHouse,
  "duck-pond": duckPond,
  "bubble-spring": bubbleSpring,
  waterfall,
  sunflower,
  "apple-tree": appleTree,
  "blossom-tree": blossomTree,
  seesaw,
  swing,
  slide,
  "stepping-stones": steppingStones,
  "shell-path": shellPath,
  "lantern-path": lanternPath,
  kites,
  balloon,
  rainbow,
  "christmas-tree": christmasTree,
  "egg-nest": eggNest,
  "sand-castle": sandCastle,
  "jack-lantern": jackLantern,
};

/** Whether an item has a model of its own. */
export const hasModel = (id: string): boolean => Object.hasOwn(BUILDS, id);

/** Tall spots that get snow on top; the rest lies too low or moves. */
const SNOWED: readonly HabitatSpot[] = ["house", "tree"];

/** One item on its own, for a picture. Dispose it after drawing. */
export function habitatItemForDisplay(id: string): {
  object: Group;
  dispose(): void;
} {
  const build = BUILDS[id];
  if (!build) throw new Error(`No model for habitat item ${id}`);
  const art = createHabitatArt();
  const kit = new Kit(art, true);
  const idle = build(kit);
  kit.finish();
  idle(1.3, 0, () => {});
  return {
    object: kit.root,
    dispose() {
      kit.dispose();
      art.dispose();
    },
  };
}

export interface HabitatView {
  readonly object: Group;
  /** Shows these items; a changed one pops up. */
  set(habitat: Habitat): void;
  /** Hangs the sky spot where this screen has room for it. */
  resize(w: number, h: number): void;
  update(time: number, dt: number): void;
  dispose(): void;
}

/** Seconds a new item takes to pop up. */
const POP = 0.45;

interface Shown {
  id: string | null;
  kit: Kit;
  idle: Idle;
  puff: Puff;
  /** Seconds since it was put there. */
  age: number;
}

export function createHabitatView(
  effects: Effects,
  habitat: Habitat,
  /** Snow lies on the house and the tree. */
  snowy = false,
): HabitatView {
  const object = new Group();
  const art: HabitatArt = createHabitatArt();
  const shown = new Map<HabitatSpot, Shown>();
  let sky = skyHeight(2, 1);

  const place = (spot: HabitatSpot, id: string | null, age: number) => {
    shown.get(spot)?.kit.dispose();
    const { x, z, turn, size } = PLACES[spot];
    const kit = new Kit(art);
    const idle = ((id && BUILDS[id]) || DEFAULTS[spot])(kit);
    kit.finish(spot === "path" ? groundY : undefined);
    const { root } = kit;
    // The Christmas tree brings its own.
    if (snowy && SNOWED.includes(spot) && id !== "christmas-tree")
      root.traverse((o) => {
        if (o instanceof Mesh && o.material === art.lit)
          snowOn(o.geometry, 0.9);
      });
    root.position.set(x, spot === "sky" ? sky : groundY(x, z) - 0.02, z);
    root.rotation.y = turn;
    root.scale.setScalar(size);
    object.add(root);
    const puff: Puff = (kind, at, amount, colour) => {
      const p = root.position.clone().set(at.x, at.y, at.z);
      effects.burst(kind, root.localToWorld(p), amount, colour);
    };
    shown.set(spot, { id, kit, idle, puff, age });
  };
  for (const spot of HABITAT_SPOTS) place(spot, habitat[spot], POP);

  return {
    object,
    set(next) {
      for (const spot of HABITAT_SPOTS)
        if (shown.get(spot)?.id !== next[spot]) place(spot, next[spot], 0);
    },
    resize(w, h) {
      sky = skyHeight(w, h);
      const s = shown.get("sky");
      if (s) s.kit.root.position.y = sky;
    },
    update(time, dt) {
      art.update(time);
      for (const [spot, s] of shown) {
        s.idle(time, dt, s.puff);
        if (s.age >= POP) continue;
        s.age = Math.min(POP, s.age + dt);
        // Grows a little past its size and settles.
        const t = s.age / POP - 1;
        const k = 1 + 2.7 * t ** 3 + 1.7 * t ** 2;
        const size = PLACES[spot].size;
        s.kit.root.scale.set(size, size * Math.max(0.01, k), size);
      }
    },
    dispose() {
      for (const s of shown.values()) s.kit.dispose();
      shown.clear();
      art.dispose();
      object.removeFromParent();
    },
  };
}
