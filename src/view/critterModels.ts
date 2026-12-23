/**
 * Critter models: species of smooth, chunky toy animals built from code
 * (src/view/critters/). A critter faces -z with its feet at y = 0 on the path
 * point, about 0.55 wide and 0.8 tall in unit metres, scaled by CRITTER_SCALE.
 *
 * Attach slots, for gadgets (createGadgetModel) and anything else worn:
 * - Units are the critter's own unit metres (1 unit = CRITTER_SCALE metres on
 *   the track), before a small per-species size factor. Axes in every slot:
 *   +x the critter's right, +y up out of the slot, -z forward (nose side).
 * - "head": origin on top of the skull. The usual skull is a ball of radius
 *   0.25 whose centre is at y = -0.2; eyes near (0.11, -0.18, -0.21).
 *   Worn hats use the same anchor.
 * - "back": origin on the skin in the middle of the back, +y away from the
 *   back, -z toward the head. The back is about 0.36 wide and 0.45 long.
 * - "hands" and "feet": origin at the centre of a paw about 0.15 wide, 0.1 tall
 *   and 0.18 long; the sole is at y = -0.045 and the leg goes up along +y.
 *   Children of the object named "left" and "right" are moved onto the two
 *   paws. In "feet" those are the hind paws; "frontLeft" and "frontRight" ride
 *   the front paws too (dropped on the birds, which have only two feet). In
 *   "hands" the birds wear them near their wing tips. Anything else in the
 *   object stays at the body's middle, at sole height (y = 0 on the ground):
 *   it leans and hops with the body but does not swing with the legs.
 *   Octopus and spider have two limbs on each leg bone: the second wears a
 *   copy that follows the paw mesh, so all eight are dressed.
 * - "under": origin on the ground below the body's middle, for things ridden
 *   on. Set `object.userData.rideHeight` (unit metres) to lift the critter
 *   that far; it then sits still instead of running.
 * What the critter wears (Critter.hat and Critter.wear) is part of its mesh. A
 * gadget in "back" hides the thing worn on the back, and one in "head" the
 * glasses; both return on detach(). Hats, neck things and moustaches stay.
 * attach() replaces what was in the slot. detach() puts moved children back in
 * the object, so the caller can keep and animate references to its own parts.
 */
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
} from "three";
import type { Critter } from "../core/types";
import { createAnimator, type Reaction } from "./critters/animate";
import { hatGeometry } from "./critters/hats";
import type { Fit, Part } from "./critters/parts";
import { patternFor } from "./critters/pattern";
import { clamp01, mirror } from "./critters/sculpt";
import {
  createSkin,
  type Finish,
  releaseSkins,
  type SkinPiece,
} from "./critters/skin";
import { partsFor } from "./critters/species";
import { hatFit, wearGeometry } from "./critters/wear";
import type { Phase } from "./trackPath";

export type { Reaction } from "./critters/animate";
export type AttachSlot = "head" | "back" | "hands" | "feet" | "under";

export interface CritterModel {
  root: Group;
  /** The head bone, for framing portraits and close-ups. */
  readonly head: Object3D;
  /** Unit metres, tilts with the track: for props shown round the critter. */
  readonly stage: Object3D;
  /** Pose for this frame. pitch in radians (up positive), speed in m/s. */
  update(dt: number, phase: Phase, pitch: number, speed: number): void;
  /** Wear an object (see the header); replaces what is in the slot. */
  attach(slot: AttachSlot, object: Object3D): void;
  detach(slot: AttachSlot): void;
  /** Play a one-shot move on top of whatever it is doing. */
  react(kind: Reaction, size?: number): void;
}

/**
 * View-only size factor. The unit models are about 0.6 m wide; scaled by this
 * they are about 1.3 m wide in a 1.6 m lane, chunky like the reference game
 * (three quarters of a lane or more, settled 2026-12-16).
 */
export const CRITTER_SCALE = 2.2;
/** Height of a critter's middle above its path point (metres, scaled). */
export const CRITTER_MID = 0.45 * CRITTER_SCALE;
/** Height of the top of a critter's head above its path point (metres). */
export const CRITTER_TOP = 0.95 * CRITTER_SCALE;

const mirrored = new WeakMap<BufferGeometry, BufferGeometry>();
function leftOf(g: BufferGeometry): BufferGeometry {
  let m = mirrored.get(g);
  if (!m) {
    m = mirror(g);
    mirrored.set(g, m);
  }
  return m;
}

/**
 * Critter art is shared by all scenes and outlives them. Call this when a
 * scene's renderer is thrown away: it frees the graphics memory and lets go of
 * the old renderer. Safe at any time; whatever is still shown uploads again.
 */
export function releaseCritterArt(): void {
  releaseSkins();
}

function anchor(
  parent: Object3D,
  fit: { at: [number, number, number]; tilt?: number; scale: number },
  side = 1,
): Group {
  const g = new Group();
  g.position.set(fit.at[0] * side, fit.at[1], fit.at[2]);
  g.rotation.x = fit.tilt ?? 0;
  g.scale.setScalar(fit.scale);
  parent.add(g);
  return g;
}

/** A steady number per critter, so a row of them does not move in step. */
function seedOf(text: string): number {
  let h = 7;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return (h / 9973) * 6;
}

export function createCritterModel(critter: Critter): CritterModel {
  const parts = partsFor(critter.speciesId, critter.colour);
  const { fit, traits } = parts;
  const root = new Group();
  /** Scale and track pitch. */
  const body = new Group();
  body.scale.setScalar(CRITTER_SCALE * (critter.size ?? 1));
  root.add(body);
  /** Whole-critter hop, spin and squash, about the feet. */
  const jump = new Group();
  body.add(jump);
  /** Lean and roll, about the body's middle. */
  const rig = new Group();
  const mid = parts.torso.at[1];
  rig.position.y = mid;
  jump.add(rig);
  const inner = new Group();
  inner.position.y = -mid;
  rig.add(inner);

  // Every part is a bone; one mesh with all their shapes follows them.
  const bones: Bone[] = [];
  const shapes: { part: Part; side: number; finish: Finish }[] = [];
  const bone = (
    parent: Object3D,
    part: Part,
    side = 1,
    finish: Finish = "fur",
  ): Bone => {
    const b = new Bone();
    b.position.set(part.at[0] * side, part.at[1], part.at[2]);
    parent.add(b);
    bones.push(b);
    shapes.push({ part, side, finish });
    return b;
  };

  const torso = bone(inner, parts.torso);
  const head = bone(inner, parts.head);
  head.rotation.order = "YXZ";
  const eyes = bone(head, parts.eyes, 1, "gloss");
  const ears = parts.ear
    ? [bone(head, parts.leftEar ?? parts.ear, -1), bone(head, parts.ear)]
    : [];
  const legs = [
    bone(inner, parts.front, -1),
    bone(inner, parts.front),
    bone(inner, parts.hind, -1),
    bone(inner, parts.hind),
  ] as const;
  const sails = parts.sail
    ? [bone(legs[0], parts.sail, -1), bone(legs[1], parts.sail)]
    : [];
  const shins = parts.shin
    ? [bone(legs[2], parts.shin, -1), bone(legs[3], parts.shin)]
    : [];
  const tail = parts.tail ? bone(inner, parts.tail) : null;
  const tip = tail && parts.tip ? bone(tail, parts.tip) : null;
  const flaps = parts.flap
    ? [bone(torso, parts.flap, -1), bone(torso, parts.flap)]
    : [];

  // What is worn on the face and the back has a bone of its own, so that it can
  // step aside for a gadget and still be part of the one mesh.
  const wear = critter.wear ?? {};
  const wearPieces: { geo: BufferGeometry; bone: Bone }[] = [];
  const caped = wear.back?.endsWith("-cape") ?? false;
  const dress = (slot: "neck" | "face" | "back"): Bone | null => {
    const id = wear[slot];
    const geo = id && wearGeometry(slot, id, critter.speciesId, parts, caped);
    if (!geo) return null;
    const b = new Bone();
    (slot === "face" ? head : torso).add(b);
    bones.push(b);
    wearPieces.push({ geo, bone: b });
    return b;
  };
  dress("neck");
  const faceBone = dress("face");
  const backBone = dress("back");
  /** A mask goes where glasses are; a moustache can stay. */
  const giveWay = (slot: AttachSlot, on: boolean) => {
    const b =
      slot === "back"
        ? backBone
        : slot === "head" && wear.face !== "moustache"
          ? faceBone
          : null;
    b?.scale.setScalar(on ? 1e-4 : 1);
  };

  const headSlot = anchor(head, fit.head);
  const backSlot = anchor(torso, fit.back);
  const under = new Group();
  jump.add(under);
  /** For hand and foot objects that do not split into paws. */
  const middle = new Group();
  inner.add(middle);
  const paws = {
    handL: anchor(legs[0], fit.hand, -1),
    handR: anchor(legs[1], fit.hand),
    footL: anchor(shins[0] ?? legs[2], fit.foot, -1),
    footR: anchor(shins[1] ?? legs[3], fit.foot),
  };
  /** The second limbs of octopus and spider, by the limb they copy. */
  const seconds = new Map<Group, Group>();
  const second = (first: Group, fit2: Fit["hand2"], side: number) => {
    const bone = first.parent;
    if (fit2 && bone) seconds.set(first, anchor(bone, fit2, side));
  };
  second(paws.handL, fit.hand2, -1);
  second(paws.handR, fit.hand2, 1);
  second(paws.footL, fit.foot2, -1);
  second(paws.footR, fit.foot2, 1);
  const spots: Record<
    AttachSlot,
    { base: Group; limbs: Record<string, Group> }
  > = {
    head: { base: headSlot, limbs: {} },
    back: { base: backSlot, limbs: {} },
    under: { base: under, limbs: {} },
    hands: {
      base: middle,
      limbs: { left: paws.handL, right: paws.handR },
    },
    feet: {
      base: middle,
      limbs: {
        left: paws.footL,
        right: paws.footR,
        frontLeft: paws.handL,
        frontRight: paws.handR,
      },
    },
  };

  const hat = critter.hat ? hatGeometry(critter.hat) : null;
  /** Too thin for a fur pattern, unless they are wings. */
  const plain = new Set([
    parts.hind,
    parts.shin,
    traits.biped ? undefined : parts.front,
  ]);
  const pieces = (): SkinPiece[] => {
    const list = shapes.map(
      ({ part, side, finish }, i): SkinPiece => ({
        geo: side < 0 ? leftOf(part.geo) : part.geo,
        bone: i,
        finish,
        noShadow: finish === "gloss",
        ...(finish === "fur" &&
          !plain.has(part) && {
            pattern: part === parts.head ? "behind" : "all",
          }),
      }),
    );
    if (hat) {
      const place = anchor(head, hatFit(critter.hat ?? "", fit));
      place.updateMatrix();
      list.push({
        geo: hat,
        bone: bones.indexOf(head),
        finish: "hat",
        matrix: new Matrix4().copy(place.matrix),
      });
      place.removeFromParent();
    }
    for (const { geo, bone: b } of wearPieces)
      list.push({ geo, bone: bones.indexOf(b), finish: "hat" });
    return list;
  };
  body.add(
    createSkin(
      [
        critter.speciesId,
        critter.colour,
        hat ? critter.hat : "",
        wear.neck ?? "",
        wear.face ?? "",
        wear.back ?? "",
      ]
        .join("|")
        .toLowerCase(),
      bones,
      pieces,
      hat !== null || wearPieces.length > 0,
      critter.looks?.includes("pattern")
        ? patternFor(critter.speciesId, critter.colour)
        : undefined,
    ),
  );

  const worn = new Map<
    AttachSlot,
    { object: Object3D; moved: Object3D[]; twins: [Mesh, Mesh][] }
  >();
  const detach = (slot: AttachSlot) => {
    const w = worn.get(slot);
    if (!w) return;
    for (const m of w.moved) {
      m.visible = true;
      w.object.add(m);
    }
    for (const [, copy] of w.twins) copy.removeFromParent();
    w.object.removeFromParent();
    worn.delete(slot);
    giveWay(slot, false);
  };

  const animator = createAnimator(traits, seedOf(critter.id));
  let pitchNow = 0;
  let rideNow = 0;
  let first = true;

  const model: CritterModel = {
    root,
    head,
    stage: body,
    attach(slot, object) {
      detach(slot);
      const { base, limbs } = spots[slot];
      base.add(object);
      const moved: Object3D[] = [];
      const twins: [Mesh, Mesh][] = [];
      for (const child of [...object.children]) {
        const limb = limbs[child.name];
        if (!limb) continue;
        limb.add(child);
        moved.push(child);
        const other = seconds.get(limb);
        if (other && child instanceof Mesh) {
          const copy = child.clone();
          other.add(copy);
          twins.push([child, copy]);
        }
        if (traits.biped && child.name.startsWith("front"))
          child.visible = false;
      }
      worn.set(slot, { object, moved, twins });
      giveWay(slot, true);
    },
    detach,
    react: (kind, size) => animator.react(kind, size),
    update(dt, phase, pitch, speed) {
      const ride = Number(worn.get("under")?.object.userData.rideHeight) || 0;
      const k = first ? 1 : 1 - Math.exp(-dt * 14);
      first = false;
      pitchNow += (pitch - pitchNow) * k;
      rideNow += (ride - rideNow) * k;
      body.rotation.x = pitchNow;

      const f = animator.update(dt, phase, speed, ride > 0);
      jump.position.set(f.side, f.up, 0);
      jump.rotation.y = f.spin;
      jump.scale.set(
        1 / Math.sqrt(f.squash),
        f.squash,
        1 / Math.sqrt(f.squash),
      );
      for (const { twins } of worn.values())
        for (const [paw, copy] of twins) {
          copy.scale.copy(paw.scale);
          copy.quaternion.copy(paw.quaternion);
          copy.position.copy(paw.position);
          copy.material = paw.material;
        }
      rig.position.y = mid + rideNow;
      rig.rotation.set(f.rock, 0, f.roll);
      const thin = 1 / Math.sqrt(f.stretch);
      torso.scale.set(thin * f.breathe, thin * f.breathe, f.stretch);
      head.rotation.set(f.headPitch, f.headYaw, f.headRoll);
      eyes.scale.y = f.eyes;
      // Rolled into a ball: head down on the chest, legs pulled in.
      head.position.set(
        parts.head.at[0],
        parts.head.at[1] + (mid + 0.07 - parts.head.at[1]) * f.curl,
        parts.head.at[2] + (-0.06 - parts.head.at[2]) * f.curl,
      );
      for (const leg of legs)
        leg.scale.setScalar(1 - 0.6 * f.curl - 0.97 * f.tuck);
      // Pulled into the shell: the head shrinks away behind its front edge.
      head.position.y += (mid + 0.02 - head.position.y) * f.tuck;
      head.position.z += (-0.04 - head.position.z) * f.tuck;
      head.scale.setScalar(1 - 0.62 * f.tuck);
      tail?.scale.setScalar(1 - 0.97 * f.tuck);
      ears.forEach((e, i) => {
        e.rotation.x = f.ear[i as 0 | 1];
      });

      legs.forEach((leg, i) => {
        const side = i % 2 ? 1 : -1;
        const front = i < 2;
        const p = f.pose;
        if (front && traits.biped) {
          // Wings hang at the sides, beat when moving and open wide to fly.
          const open =
            0.16 + p.frontOut * 1.05 + f.arms * 1.2 + Math.abs(f.flutter) * 0.5;
          // Wing skins turn flat to the air, however far the body leans.
          const flat = sails.length > 0 ? 0.95 * p.flap * (1 - f.wrap) : 0;
          leg.position.y = parts.front.at[1] - 0.11 * f.wrap;
          leg.position.z = parts.front.at[2] - (0.2 + 0.012 * side) * f.wrap;
          leg.rotation.set(
            p.frontOut > 1 ? flat : p.frontSwing * 0.25 * f.flutter,
            -side * 1.65 * f.wrap,
            side *
              ((open + f.flutter * 0.5 * p.frontOut) * (1 - f.wrap) -
                0.1 * f.wrap),
          );
          return;
        }
        const shin = front ? undefined : shins[i - 2];
        if (shin) {
          const kick = clamp01(f.kick[(i - 2) as 0 | 1]);
          leg.rotation.set(
            0.3 * Math.max(0, f.legs[i as 2 | 3]) * (1 - kick) - 2 * kick,
            -side * p.frontTurn * 0.6,
            side * p.hindOut * 0.5,
          );
          shin.rotation.x = 1.75 * kick;
          return;
        }
        leg.rotation.set(
          f.legs[i as 0 | 1 | 2 | 3] + (front ? f.arms : 0),
          side * (front ? p.frontTurn : -p.frontTurn * 0.6),
          side * (front ? p.frontOut + f.arms * 0.2 : p.hindOut),
        );
      });

      const wide = Math.max(f.sail, clamp01(f.arms * 0.6)) * (1 - f.wrap);
      for (const s of sails)
        s.scale.set(1, 0.8 + 0.2 * wide, 0.6 + 0.4 * Math.max(wide, f.wrap));

      tail?.rotation.set(f.tail.x - (traits.tailRest ?? 0), f.tail.y, 0);
      tip?.rotation.set(f.tip.x, f.tip.y, 0);
      flaps.forEach((m, i) => {
        const side = i ? 1 : -1;
        const open = f.pose.flap;
        m.scale.x = 0.3 + 0.7 * open;
        m.rotation.z =
          side * (-1.4 * (1 - open) + open * (0.1 + f.flutter * 0.9));
      });
    },
  };
  return model;
}

/** Outline of the marker arrow: tip at the origin, about 0.8 wide. */
const ARROW: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.42, 0.46],
  [0.17, 0.46],
  [0.17, 0.86],
  [-0.17, 0.86],
  [-0.17, 0.46],
  [-0.42, 0.46],
];

/** The arrow and a dark copy grown by `rim`, in one flat geometry. */
function arrowGeometry(
  rim: number,
  colour: string | undefined,
): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const add = (
    points: readonly (readonly [number, number])[],
    z: number,
    top: Color,
    low: Color,
  ) => {
    for (const [a, b, c] of [
      [0, 1, 6],
      [2, 3, 4],
      [2, 4, 5],
    ] as const)
      for (const i of [a, b, c]) {
        const [x, y] = points[i] as readonly [number, number];
        pos.push(x, y, z);
        const k = y > 0.5 ? top : low;
        col.push(k.r, k.g, k.b);
      }
  };
  const ink = new Color(0x3b2f4a);
  const grown = ARROW.map(([x, y], i): [number, number] => {
    const s = Math.sign(x);
    if (i === 0) return [0, -rim * 1.5];
    // The two wing corners stick out further than the stem.
    if (i === 1 || i === 6) return [x + s * rim * 2.2, y + rim];
    if (i === 2 || i === 5) return [x + s * rim, y + rim];
    return [x + s * rim, y + rim];
  });
  add(grown, 0, ink, ink);
  if (colour === undefined)
    add(ARROW, 0.02, new Color(0xffe45c), new Color(0xffb300));
  else add(ARROW, 0.02, new Color(colour), new Color(colour));
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  return g;
}

/**
 * The "you" arrow that bounces above your critter. Flat, pointing down at its
 * origin; turn it to the camera each frame. One draw call. In a family race
 * each player has one in their own colour.
 */
export function createMarker(colour?: string): Mesh {
  const m = new Mesh(
    arrowGeometry(0.09, colour),
    new MeshBasicMaterial({
      vertexColors: true,
      fog: false,
      toneMapped: false,
      side: 2,
      // Drawn last and over everything: a wall must not swallow it.
      depthTest: false,
      transparent: true,
    }),
  );
  m.renderOrder = 20;
  return m;
}
