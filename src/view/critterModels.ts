/**
 * Placeholder critter models: chunky low-poly primitives, flat shaded, in the
 * racer's colour. About 1 m long (along -z, the running direction) and 0.6 m
 * tall at unit size, then scaled by CRITTER_SCALE. Real art replaces them later.
 */
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  SphereGeometry,
} from "three";
import type { Critter } from "../core/types";
import type { Phase } from "./trackPath";

export interface CritterModel {
  root: Group;
  /** Pose for this frame. pitch in radians (up positive), speed in m/s. */
  update(dt: number, phase: Phase, pitch: number, speed: number): void;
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
export const CRITTER_TOP = 0.85 * CRITTER_SCALE;

const SPH = new SphereGeometry(1, 8, 6);
const BOX = new BoxGeometry(1, 1, 1);
const CONE = new ConeGeometry(1, 1, 6);

const flat = (c: Color | number) =>
  new MeshStandardMaterial({ color: c, flatShading: true });

function part(
  parent: Object3D,
  geo: Mesh["geometry"],
  mat: Material,
  pos: [number, number, number],
  scale: [number, number, number],
): Mesh {
  const m = new Mesh(geo, mat);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.castShadow = true;
  parent.add(m);
  return m;
}

const LEG_SPOTS: [number, number, number][] = [
  [-0.16, -0.12, -0.22], // front left
  [0.16, -0.12, -0.22], // front right
  [-0.16, -0.12, 0.22], // rear left
  [0.16, -0.12, 0.22], // rear right
];

export function createCritterModel(critter: Critter): CritterModel {
  const root = new Group();
  const body = new Group();
  const rig = new Group();
  body.scale.setScalar(CRITTER_SCALE);
  root.add(body);
  body.add(rig);

  const col = new Color(critter.colour);
  const skin = flat(col);
  const dark = flat(col.clone().multiplyScalar(0.55));
  const limb = flat(col.clone().multiplyScalar(0.8));
  const white = flat(0xffffff);
  const black = flat(0x15110e);

  const legs = LEG_SPOTS.map((p) => {
    const pivot = new Group();
    pivot.position.set(...p);
    rig.add(pivot);
    part(pivot, BOX, limb, [0, -0.11, 0], [0.1, 0.22, 0.12]);
    return pivot;
  });
  const flaps: Group[] = [];

  const eyes = (z: number, y: number, r: number) => {
    for (const s of [-1, 1]) part(rig, SPH, black, [s * 0.09, y, z], [r, r, r]);
  };

  switch (critter.speciesId) {
    case "fox": {
      part(rig, SPH, skin, [0, 0, 0], [0.24, 0.22, 0.46]);
      part(rig, SPH, white, [0, -0.08, -0.2], [0.18, 0.12, 0.2]);
      part(rig, SPH, skin, [0, 0.13, -0.42], [0.17, 0.16, 0.17]);
      const snout = part(rig, CONE, skin, [0, 0.1, -0.6], [0.09, 0.28, 0.09]);
      snout.rotation.x = -Math.PI / 2;
      part(rig, SPH, black, [0, 0.11, -0.74], [0.04, 0.04, 0.04]);
      for (const s of [-1, 1])
        part(rig, CONE, dark, [s * 0.09, 0.34, -0.4], [0.07, 0.2, 0.07]);
      const tail = part(rig, SPH, skin, [0, 0.08, 0.6], [0.14, 0.14, 0.34]);
      tail.rotation.x = -0.35;
      part(rig, SPH, white, [0, 0.15, 0.9], [0.11, 0.11, 0.12]);
      eyes(-0.55, 0.19, 0.03);
      break;
    }
    case "flying-squirrel": {
      part(rig, SPH, skin, [0, 0, 0], [0.22, 0.22, 0.4]);
      part(rig, SPH, white, [0, -0.08, -0.15], [0.15, 0.12, 0.2]);
      part(rig, SPH, skin, [0, 0.13, -0.36], [0.18, 0.17, 0.17]);
      for (const s of [-1, 1]) {
        part(rig, SPH, white, [s * 0.1, 0.2, -0.48], [0.085, 0.085, 0.05]);
        part(rig, SPH, black, [s * 0.1, 0.2, -0.52], [0.045, 0.045, 0.03]);
        part(rig, CONE, dark, [s * 0.11, 0.34, -0.33], [0.05, 0.1, 0.05]);
        const pivot = new Group();
        pivot.position.set(s * 0.2, 0, 0);
        rig.add(pivot);
        part(pivot, BOX, limb, [s * 0.15, 0, 0], [0.3, 0.02, 0.42]);
        flaps.push(pivot);
      }
      part(rig, SPH, dark, [0, 0.25, 0.5], [0.17, 0.3, 0.17]);
      break;
    }
    default: {
      // Beaver: round body, big head, flat dark paddle tail.
      part(rig, SPH, skin, [0, 0, 0], [0.3, 0.27, 0.46]);
      part(rig, SPH, skin, [0, 0.1, -0.42], [0.2, 0.19, 0.19]);
      part(rig, SPH, dark, [0, 0.07, -0.6], [0.07, 0.06, 0.05]);
      part(rig, BOX, white, [0, -0.02, -0.62], [0.08, 0.07, 0.02]);
      for (const s of [-1, 1])
        part(rig, SPH, dark, [s * 0.13, 0.27, -0.38], [0.06, 0.06, 0.05]);
      const tail = part(rig, BOX, dark, [0, -0.06, 0.7], [0.34, 0.05, 0.5]);
      tail.rotation.x = 0.12;
      eyes(-0.55, 0.16, 0.03);
      break;
    }
  }

  let anim = 0;
  let gait = 0;
  let pitchNow = 0;
  let first = true;

  return {
    root,
    update(dt, phase, pitch, speed) {
      anim += dt;
      pitchNow = first
        ? pitch
        : pitchNow + (pitch - pitchNow) * (1 - Math.exp(-dt * 14));
      first = false;
      body.rotation.x = pitchNow;

      let lift = 0.34;
      let bob = 0;
      let roll = 0;
      let swing = 0;
      let base = 0;
      let spread = 0;
      let flap = 0.3;
      const idle = speed < 0.05;

      switch (phase) {
        case "run":
          gait += dt * (idle ? 0 : 2.4 + speed * 0.95);
          bob = idle
            ? Math.abs(Math.sin(anim * 3)) * 0.03
            : Math.abs(Math.sin(gait)) * 0.07;
          swing = idle ? 0 : 0.9 * Math.sin(gait);
          break;
        case "swim":
          gait += dt * 5;
          lift = 0.02;
          bob = Math.sin(anim * 2.2) * 0.04;
          roll = Math.sin(anim * 1.6) * 0.05;
          swing = 0.5 * Math.sin(gait);
          break;
        case "climbUp":
          gait += dt * 9;
          lift = 0.3;
          roll = Math.sin(gait) * 0.2;
          base = -0.6;
          swing = 0.7 * Math.sin(gait);
          break;
        case "lip":
          // Hauling over the edge up to standing.
          gait += dt * 7;
          lift = 0.12;
          bob = Math.abs(Math.sin(gait)) * 0.05;
          roll = Math.sin(gait) * 0.1;
          base = -0.3;
          swing = 0.6 * Math.sin(gait);
          break;
        case "glide":
        case "fly":
          lift = 0.42;
          bob = Math.sin(anim * 2) * 0.05;
          roll = Math.sin(anim * 1.5) * 0.1;
          spread = 0.95;
          flap = 1;
          break;
      }

      rig.position.y = lift + bob;
      rig.rotation.z = roll;
      legs.forEach((leg, i) => {
        const sign = i === 0 || i === 3 ? 1 : -1;
        leg.rotation.x = base + sign * swing;
        leg.rotation.z = (i % 2 === 0 ? -1 : 1) * spread;
      });
      for (const f of flaps) f.scale.x = 0.25 + 0.75 * flap;
    },
  };
}

/** A small bright arrow that bounces above your critter. */
export function createMarker(): Group {
  const g = new Group();
  const mat = new MeshBasicMaterial({ color: 0xffd400, fog: false });
  const cone = new Mesh(CONE, mat);
  cone.scale.set(0.24, 0.42, 0.24);
  cone.rotation.x = Math.PI;
  const stem = new Mesh(BOX, mat);
  stem.scale.set(0.12, 0.2, 0.12);
  stem.position.y = 0.3;
  g.add(cone, stem);
  return g;
}
