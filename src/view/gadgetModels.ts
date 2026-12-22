/**
 * The 14 gadgets as things a critter wears or rides
 * (docs/design/06_prototype.md, "Gadgets"). Shapes and materials are shared;
 * each model only owns its few meshes, so there is nothing to dispose per
 * model. While a use lasts, call setActive(true): it inflates, spins, glows or
 * burns until setActive(false).
 */
import {
  DoubleSide,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
} from "three";
import type { Tier } from "../core/gadgets";
import type { AttachSlot } from "./critterModels";
import { withRim } from "./critters/palette";
import { releaseJokeShapes } from "./gadgets/jokeShapes";
import { gadgetShapes, type ShapeName } from "./gadgets/shapes";

export interface GadgetModel {
  object: Object3D;
  slot: AttachSlot;
  setActive(on: boolean): void;
  update(dt: number): void;
}

export const TOY = withRim(
  new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.4,
    side: DoubleSide,
  }),
  0.35,
);
/** The same toy with its colours lit from inside. */
const LIT = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.4,
  side: DoubleSide,
});
LIT.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace(
    "#include <emissivemap_fragment>",
    `#include <emissivemap_fragment>
    totalEmissiveRadiance += diffuseColor.rgb * 0.6;`,
  );
};
const FIRE = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const CLEAR = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.15,
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
  side: DoubleSide,
});
const HALO = new MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  side: DoubleSide,
});

/** One bright colour per tier, for the burst and streaks of a boost. */
export const TIER_COLOURS: Record<Tier, number> = {
  sprout: 0x9dff4a,
  splash: 0x4fe0ff,
  sparkle: 0xe08bff,
  sunburst: 0xffd23f,
};
const streak = (color: number) =>
  new MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    side: DoubleSide,
  });
const STREAKS: Record<Tier, MeshBasicMaterial> = {
  sprout: streak(TIER_COLOURS.sprout),
  splash: streak(TIER_COLOURS.splash),
  sparkle: streak(TIER_COLOURS.sparkle),
  sunburst: streak(TIER_COLOURS.sunburst),
};
const MATERIALS = [TOY, LIT, FIRE, CLEAR, HALO, ...Object.values(STREAKS)];

/** As releaseCritterArt: call when a scene's renderer is thrown away. */
export function releaseGadgetArt(): void {
  gadgetShapes.release();
  releaseJokeShapes();
  for (const m of MATERIALS) m.dispose();
}

/** `k` eases from 0 (idle) to 1 (active); `t` is seconds. */
type Tick = (k: number, t: number, dt: number) => void;
interface Build {
  slot: AttachSlot;
  make(root: Group): Tick;
}

function add(
  parent: Object3D,
  shape: ShapeName,
  material: Material = TOY,
  side: 1 | -1 = 1,
): Mesh {
  const m = new Mesh(gadgetShapes.get(shape, side), material);
  m.castShadow = material === TOY;
  parent.add(m);
  return m;
}

/** One per paw, named so attach() puts them on the limbs. */
function paws(root: Group, shape: ShapeName, four: boolean): Mesh[] {
  const names = ["left", "right", ...(four ? ["frontLeft", "frontRight"] : [])];
  return names.map((name, i) => {
    const m = add(root, shape, TOY, i % 2 ? 1 : -1);
    m.name = name;
    // Lost in the critter's own shadow, and each would cost a draw call.
    m.castShadow = false;
    return m;
  });
}

function glow(root: Group, shape: ShapeName): Mesh {
  const m = add(root, shape, HALO);
  m.name = "halo";
  m.position.y = 0.02;
  m.renderOrder = 2;
  return m;
}

/** Shown only while there is something to see. */
function grow(m: Object3D, x: number, y = x, z = x): void {
  m.visible = x > 0.02;
  if (m.visible) m.scale.set(x, y, z);
}

/** Undoes the tilt of the back, so a stalk stands up on the puffin too. */
const uprightTurn = (root: Object3D) => -(root.parent?.rotation.x ?? 0);

const wave = (t: number, rate: number, phase = 0) => Math.sin(t * rate + phase);
/** 0 to 1 and back. */
const pulse = (t: number, rate: number, phase = 0) =>
  0.5 + 0.5 * wave(t, rate, phase);

const BUILDS: Record<string, Build> = {
  "puff-floaties": {
    slot: "hands",
    make(root) {
      const rings = paws(root, "floatie", false);
      return (k, t) => {
        rings.forEach((m, i) => {
          const puff = 1.08 + k * (0.4 + 0.07 * wave(t, 11, i * 2));
          m.scale.set(puff, puff * (1 + k * 0.12 * wave(t, 11, 1.5)), puff);
        });
      };
    },
  },
  "acorn-skates": {
    slot: "feet",
    make(root) {
      const wheels = paws(root, "acornWheel", true);
      wheels.forEach((m, i) => {
        m.position.set(i % 2 ? 0.075 : -0.075, 0.06, 0);
      });
      let turn = 0;
      return (k, _t, dt) => {
        turn -= dt * (3 + 27 * k);
        for (const m of wheels) {
          m.rotation.x = turn;
          m.scale.setScalar(1 + 0.22 * k);
          m.material = k > 0.5 ? LIT : TOY;
        }
      };
    },
  },
  "sticky-mitts": {
    slot: "hands",
    make(root) {
      const mitts = paws(root, "mitt", false);
      return (k, t) => {
        mitts.forEach((m, i) => {
          const s = pulse(t, 10, i * Math.PI);
          const wide = 1.12 + k * (0.14 + 0.3 * s);
          m.scale.set(wide, 1 + k * (0.3 - 0.45 * s), wide);
          m.material = k > 0.5 ? LIT : TOY;
        });
      };
    },
  },
  "leaf-kite": {
    slot: "back",
    make(root) {
      const leaf = add(root, "leaf");
      return (k, t) => {
        // Trails behind like a cape, then swings up in front of the head.
        leaf.rotation.set(
          uprightTurn(root) +
            0.95 * (1 - k) +
            0.05 * wave(t, 3) +
            k * 0.08 * wave(t, 13),
          0,
          (0.06 + 0.1 * k) * wave(t, 2.3 + 5 * k),
        );
        leaf.scale.set(
          0.8 + k * (0.4 + 0.06 * wave(t, 17)),
          0.72 + 0.28 * k,
          0.8 + 0.25 * k,
        );
      };
    },
  },
  "bubble-snorkel": {
    slot: "head",
    make(root) {
      const mask = add(root, "snorkel");
      const bubbles = [
        add(root, "bubbles", CLEAR),
        add(root, "bubbles", CLEAR),
      ];
      return (k, t) => {
        mask.scale.setScalar(1 + k * 0.05 * wave(t, 12));
        bubbles.forEach((b, i) => {
          const u = (t * 1.5 + i / 2) % 1;
          b.position.set(0.27, 0.27 + u * 0.3, 0.08 + u * 0.35);
          b.rotation.y = i * 2 + t;
          grow(b, k * Math.sin(Math.PI * u) * 1.7);
        });
      };
    },
  },
  "snail-turbo": {
    slot: "back",
    make(root) {
      const body = new Group();
      root.add(body);
      add(body, "snail");
      const jet = add(body, "snailFlame", FIRE);
      jet.position.set(0, 0.355, 0.3);
      return (k, t) => {
        body.position.x = k * 0.008 * wave(t, 60);
        body.scale.setScalar(1 + k * (0.08 + 0.04 * wave(t, 22)));
        const f = k * (1 + 0.12 * wave(t, 31));
        grow(jet, f, f, k * (1.15 + 0.3 * wave(t, 43)));
      };
    },
  },
  "frog-springs": {
    slot: "feet",
    make(root) {
      const feet = paws(root, "frogFoot", true);
      return (k, t) => {
        feet.forEach((m, i) => {
          const s = wave(t, 15, i < 2 ? 0 : 2.4);
          const wide = 1 + k * (0.24 - 0.12 * s);
          m.scale.set(wide, 1 + k * (0.35 + 0.55 * s), wide);
        });
      };
    },
  },
  "dandelion-puff": {
    slot: "back",
    make(root) {
      const top = new Group();
      root.add(top);
      add(top, "dandelionStem");
      const clock = add(top, "dandelionBall");
      clock.position.set(0, 0.56, 0.02);
      const seeds = add(top, "seeds");
      let turn = 0;
      return (k, t, dt) => {
        turn += dt * (0.4 + 5 * k);
        top.rotation.set(
          uprightTurn(root) + 0.45 - 0.25 * k + 0.05 * wave(t, 2.1),
          0,
          (0.06 + 0.12 * k) * wave(t, 2.6 + 3 * k),
        );
        clock.rotation.y = turn;
        clock.scale.setScalar(0.84 + k * (0.12 + 0.05 * wave(t, 9)));
        const u = (t * 1.3) % 1;
        seeds.position.set(0, 0.56 + 0.22 * u, 0.02 + 0.3 * u);
        seeds.rotation.y = -turn * 0.6;
        grow(seeds, k * (0.8 + u) * Math.min(1, (1 - u) * 4));
      };
    },
  },
  "gecko-gloves": {
    slot: "hands",
    make(root) {
      const hands = paws(root, "gecko", false);
      const halo = glow(root, "geckoHalo");
      return (k, t) => {
        hands.forEach((m, i) => {
          m.scale.setScalar(1 + k * (0.22 + 0.13 * wave(t, 9, i * Math.PI)));
          m.material = k > 0.3 ? LIT : TOY;
        });
        grow(halo, k * (0.62 + 0.07 * wave(t, 9)));
      };
    },
  },
  "beetle-wings": {
    slot: "back",
    make(root) {
      const sides = ([-1, 1] as const).map((side) => ({
        side,
        shell: add(root, "wingCase", TOY, side),
        wing: add(root, "wing", CLEAR, side),
      }));
      for (const { shell, wing } of sides) {
        shell.position.set(0, 0.05, -0.2);
        wing.position.set(0, 0.1, -0.1);
      }
      return (k, t) => {
        const idle = (1 - k) * 0.05 * Math.max(0, wave(t, 2));
        for (const { side, shell, wing } of sides) {
          shell.rotation.set(
            -0.55 * k,
            side * (0.95 * k + idle),
            side * (0.45 * k - 0.12),
          );
          grow(wing, k);
          wing.rotation.z = side * (0.22 + 0.55 * wave(t, 55));
        }
      };
    },
  },
  "firefly-boots": {
    slot: "feet",
    make(root) {
      const boots = paws(root, "boot", true);
      const halo = glow(root, "bootHalo");
      return (k, t) => {
        boots.forEach((m, i) => {
          m.material = k > 0.3 ? LIT : TOY;
          m.scale.setScalar(
            1 + k * (0.2 + 0.1 * wave(t, 10, i === 0 || i === 3 ? 0 : Math.PI)),
          );
        });
        grow(halo, k * (0.72 + 0.08 * wave(t, 10)));
      };
    },
  },
  "duck-boat": {
    slot: "under",
    make(root) {
      root.userData.rideHeight = 0.14;
      const boat = new Group();
      root.add(boat);
      add(boat, "duck");
      const wheels = [-0.36, 0.26].map((z) => {
        const m = add(boat, "duckWheels");
        m.position.set(0, 0.115, z);
        return m;
      });
      let turn = 0;
      return (k, t, dt) => {
        turn -= dt * (3 + 24 * k);
        boat.rotation.set(
          k * 0.035 * wave(t, 12),
          0,
          0.03 * wave(t, 3 + 7 * k),
        );
        for (const m of wheels) {
          m.rotation.x = turn;
          m.scale.set(1 + 0.04 * k, 1 + 0.25 * k, 1 + 0.25 * k);
          m.material = k > 0.5 ? LIT : TOY;
        }
      };
    },
  },
  "cloud-whale": {
    slot: "under",
    make(root) {
      root.userData.rideHeight = 0.33;
      const whale = new Group();
      root.add(whale);
      add(whale, "whale");
      const tail = add(whale, "whaleTail");
      tail.position.set(0, 0.24, 0.5);
      const fins = ([-1, 1] as const).map((side) => {
        const m = add(whale, "whaleFin", TOY, side);
        m.position.set(side * 0.27, 0.2, -0.22);
        return { m, side };
      });
      const spout = add(whale, "spout");
      spout.position.set(0, 0.37, -0.59);
      return (k, t) => {
        whale.rotation.z = 0.02 * wave(t, 2) + k * 0.03 * wave(t, 8);
        tail.rotation.x = 0.1 * wave(t, 2.4) + k * 0.4 * wave(t, 12);
        for (const { m, side } of fins)
          m.rotation.z =
            side * (0.1 * wave(t, 2.4) + k * (0.1 + 0.5 * wave(t, 12)));
        grow(spout, k, k * (1.05 + 0.2 * wave(t, 14)), k);
      };
    },
  },
  "comet-carrot": {
    slot: "under",
    make(root) {
      root.userData.rideHeight = 0.24;
      const rocket = new Group();
      root.add(rocket);
      add(rocket, "carrot");
      const fire = add(rocket, "cometFlame", FIRE);
      fire.position.set(0, 0.2, 0.52);
      const halo = glow(root, "cometHalo");
      halo.position.z = 0.3;
      return (k, t) => {
        rocket.position.x = k * 0.01 * wave(t, 50);
        rocket.rotation.z = 0.03 * wave(t, 2.2) * (1 - k);
        const f = k * (1.05 + 0.1 * wave(t, 29));
        grow(fire, f, f, k * (1.15 + 0.2 * wave(t, 41)));
        grow(halo, k * 0.7, k, k * (1 + 0.06 * wave(t, 13)));
      };
    },
  },
};

export function createGadgetModel(id: string): GadgetModel {
  const build = BUILDS[id];
  if (!build) throw new Error(`No model for gadget ${id}`);
  const object = new Group();
  const tick = build.make(object);
  let goal = 0;
  let k = 0;
  let time = 0;
  tick(0, 0, 0);
  return {
    object,
    slot: build.slot,
    setActive(on) {
      goal = on ? 1 : 0;
    },
    update(dt) {
      time += dt;
      k += (goal - k) * (1 - Math.exp(-dt * 9));
      if (goal === 0 && k < 0.01) k = 0;
      tick(k, time, dt);
    },
  };
}

/** A gadget on its own, switched on and with its pieces side by side. */
export function gadgetForDisplay(id: string): Object3D {
  const g = createGadgetModel(id);
  g.setActive(true);
  g.update(1.2);
  const spread = g.slot === "feet" ? 0.19 : 0.17;
  for (const child of [...g.object.children]) {
    if (child.name === "halo" || child.name.startsWith("front"))
      child.removeFromParent();
    if (child.name === "left" || child.name === "right") {
      const s = child.name === "left" ? -1 : 1;
      child.scale.setScalar(1);
      child.position.x = s * spread;
      child.position.z = s * 0.05;
    }
  }
  return g.object;
}

export interface SpeedLines {
  object: Object3D;
  update(dt: number, on: boolean): void;
}

/** Streaks rushing past a critter while its gadget works. One draw call. */
export function createSpeedLines(tier: Tier): SpeedLines {
  const m = new Mesh(gadgetShapes.get("speedLines"), STREAKS[tier]);
  let k = 0;
  let t = 0;
  m.visible = false;
  return {
    object: m,
    update(dt, on) {
      t += dt;
      k += ((on ? 1 : 0) - k) * (1 - Math.exp(-dt * 10));
      grow(m, k > 0.02 ? 1 : 0, 1, k * (0.85 + 0.35 * pulse(t, 23)));
      m.position.z = 0.35 * ((t * 3.1) % 1) - 0.1;
    },
  };
}
