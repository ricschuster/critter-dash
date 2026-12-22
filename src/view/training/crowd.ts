/** Little birds waiting past the finish, hopping when the critter is home. */
import {
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { createBird } from "../props";
import type { Workshop } from "./kit";

const COLOURS = [0xffd94a, 0xff8f6b, 0x6ec8ff, 0xffffff, 0xff9cc8];
/** Metres past the line: a loose half ring behind where the critter stops. */
const PLACES = [
  [-3.4, 14.6, 1.1],
  [-2.1, 16, 1],
  [-0.7, 17, 1.15],
  [0.8, 17, 0.95],
  [2.1, 16.2, 1.1],
  [3.4, 14.8, 1],
  [-4.4, 13, 0.95],
] as const;

export interface Crowd {
  update(time: number, happy: boolean): void;
}

export function createCrowd(work: Workshop, length: number): Crowd {
  const geo = work.own(createBird().build());
  const mesh = work.own(new InstancedMesh(geo, work.lit, PLACES.length));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.visible = false;
  work.group.add(mesh);
  PLACES.forEach((_, i) => {
    mesh.setColorAt(i, new Color(COLOURS[i % COLOURS.length]));
  });
  const m = new Matrix4();
  const at = new Vector3();
  const size = new Vector3();
  const q = new Quaternion();
  const own = new Quaternion();
  const e = new Euler();
  return {
    update(time, happy) {
      mesh.visible = happy;
      if (!happy) return;
      PLACES.forEach(([x, d, s], i) => {
        const hop = Math.max(0, Math.sin(time * 8 + i * 1.9));
        work.path.place(at, x, length + d, hop * 0.5);
        work.path.turn(q, length + d);
        q.multiply(own.setFromEuler(e.set(0, -x * 0.12, 0)));
        const flat = 1 - 0.12 * (1 - hop);
        m.compose(at, q, size.set(s / flat, s * flat, s / flat));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
