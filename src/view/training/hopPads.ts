/**
 * Springy pads that throw the critter over what lies behind them. The top with
 * its yellow arrows is the same everywhere; below it is a drum on a trail, a
 * fountain in a river and the stem of a mushroom on a trunk.
 */
import { InstancedMesh, Matrix4, Vector3 } from "three";
import type { Course } from "../../core/training";
import type { Terrain } from "../../core/types";
import { Paint, SHAPES, type V3 } from "../paint";
import { spotMatrix, type Workshop } from "./kit";
import type { TwistView } from "./twists";
import type { WorldLook } from "./worlds";

/** Seconds a pad swings after a leap. */
const SWING = 0.8;
const TOP = 0.42;

/** Like nothing else on the course, with arrows pointing ahead. */
function paintPad(terrain: Terrain, { pad }: WorldLook): Paint {
  const p = new Paint();
  const [low, high] = pad;
  if (terrain === "swim") {
    // Foam, and arcs of water that spring up and fall outward.
    p.add(SHAPES.dome, [0, 0.04, 0], [1.95, 0.07, 1.95], 0xffffff);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + 0.35;
      for (let k = 0; k < 5; k++) {
        const t = k / 4;
        const out = 1.38 + 0.62 * t;
        const size = 0.21 - 0.07 * t;
        p.add(
          SHAPES.bead,
          [Math.cos(a) * out, 0.25 + 3.6 * t * (1.1 - t), Math.sin(a) * out],
          [size, size * 1.25, size],
          0x9fe8ff,
          0xffffff,
        );
      }
    }
  }
  if (terrain === "climb") {
    // White spots round the rim of the cap.
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698;
      p.add(
        SHAPES.dot,
        [Math.cos(a) * 1.33, TOP * 0.55, Math.sin(a) * 1.33],
        0.17,
        0xffffff,
      );
    }
  }
  p.add(SHAPES.post, [0, 0, 0], [1.4, TOP, 1.4], low, high);
  // Drawn as flat drums: the top of a post is 0.8 of its foot.
  p.add(SHAPES.post, [0, TOP - 0.02, 0], [1.42, 0.05, 1.42], 0xffffff);
  p.add(SHAPES.post, [0, TOP, 0], [1.18, 0.06, 1.18], high);
  const y = TOP + 0.08;
  for (const z of [0.52, -0.08]) {
    for (const s of [-1, 1]) {
      const inner: V3 = [0, y, z - 0.4];
      const low: V3 = [0, y, z - 0.06];
      const tip: V3 = [s * 0.62, y, z + 0.32];
      const out: V3 = [s * 0.62, y, z];
      if (s > 0) p.quad(low, tip, out, inner, 0xffe45c);
      else p.quad(inner, out, tip, low, 0xffe45c);
    }
  }
  return p;
}

export function createHopPads(
  work: Workshop,
  { pads }: Course,
  terrain: Terrain,
  look: WorldLook,
): TwistView {
  const mesh = work.own(
    new InstancedMesh(
      work.own(paintPad(terrain, look).build()),
      work.lit,
      pads.length,
    ),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  work.group.add(mesh);
  /** Seconds since each was leapt from. */
  const since = pads.map(() => SWING);
  const m = new Matrix4();
  const s = new Vector3();
  return {
    play(e) {
      if (e.type === "leap") since[e.id] = 0;
    },
    update(_run, dt, time) {
      pads.forEach((pad, i) => {
        const t = Math.min(SWING, (since[i] ?? SWING) + dt);
        since[i] = t;
        const left = 1 - t / SWING;
        // Breathes a little, so it looks springy from afar.
        const idle = 0.06 * Math.sin(time * 6);
        const high = 1 + idle - 0.75 * Math.cos(t * 22) * left * left;
        spotMatrix(m, work.path, { x: pad.x, d: pad.distance, h: 0, size: 1 });
        m.scale(s.set(1 - idle * 0.4, Math.max(0.25, high), 1 - idle * 0.4));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
