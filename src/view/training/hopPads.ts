/** Run: springy drums that throw the critter over the logs behind them. */
import { InstancedMesh, Matrix4, Vector3 } from "three";
import type { Course } from "../../core/training";
import { Paint, SHAPES, type V3 } from "../paint";
import { spotMatrix, type Workshop } from "./kit";
import type { TwistView } from "./twists";

/** Seconds a pad swings after a leap. */
const SWING = 0.8;
const TOP = 0.42;

/** Blue, like nothing else on the trail, with arrows pointing ahead. */
function paintPad(): Paint {
  const p = new Paint();
  p.add(SHAPES.post, [0, 0, 0], [1.4, TOP, 1.4], 0x1257b0, 0x2f8fe8);
  // Drawn as flat drums: the top of a post is 0.8 of its foot.
  p.add(SHAPES.post, [0, TOP - 0.02, 0], [1.42, 0.05, 1.42], 0xffffff);
  p.add(SHAPES.post, [0, TOP, 0], [1.18, 0.06, 1.18], 0x2a86f0);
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

export function createHopPads(work: Workshop, { pads }: Course): TwistView {
  const mesh = work.own(
    new InstancedMesh(work.own(paintPad().build()), work.lit, pads.length),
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
