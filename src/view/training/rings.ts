/** Fly: rows of rings, each in its own colour and worth more than the last. */
import {
  Color,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  TorusGeometry,
} from "three";
import type { Course } from "../../core/training";
import { Paint } from "../paint";
import { spotMatrix, type Workshop } from "./kit";
import type { TwistView } from "./twists";

const SIZE = 1.45;
/** Height of its middle, where the critter glides. */
const HIGH = 1;
/** Tipped back, so the high camera sees a round ring. */
const TIP = -0.32;
/** Seconds a ring takes to burst open once flown through. */
const BURST = 0.32;
/** None of them orange, like the treetops in the way. */
const RING_COLOURS = [0xffe14a, 0x4fe0ff, 0xb57bff, 0xff5fb0] as const;

export function createRings(work: Workshop, { rings }: Course): TwistView {
  const torus = new TorusGeometry(SIZE, 0.17, 7, 22);
  const flat = torus.toNonIndexed();
  const shape = new Paint().add(flat, [0, 0, 0], 1, 0xd8d8d8, 0xffffff);
  torus.dispose();
  flat.dispose();
  const paint = work.own(
    new MeshLambertMaterial({
      vertexColors: true,
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
    }),
  );
  const mesh = work.own(
    new InstancedMesh(work.own(shape.build()), paint, rings.length),
  );
  mesh.frustumCulled = false;
  work.group.add(mesh);
  const c = new Color();
  rings.forEach((r, i) => {
    mesh.setColorAt(i, c.set(RING_COLOURS[r.place] ?? RING_COLOURS[0]));
  });
  /** Seconds since each was flown through. */
  const since: (number | undefined)[] = rings.map(() => undefined);
  const m = new Matrix4();
  return {
    play(e) {
      if (e.type === "ring") since[e.id] = 0;
    },
    update(_run, dt, time) {
      rings.forEach((r, i) => {
        let size = 1 + 0.05 * Math.sin(time * 5 - r.place * 0.9);
        const t = since[i];
        if (t !== undefined) {
          since[i] = t + dt;
          size = t < BURST ? 1 + 0.9 * (t / BURST) : 0;
        }
        spotMatrix(m, work.path, {
          x: r.x,
          d: r.distance,
          h: HIGH,
          size,
          lean: [TIP, 0],
        });
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
