/**
 * Climb: pinecones that roll down a marked lane. A second before one rolls, it
 * drops into the top of the lane, shakes there, and the lane lights up.
 */
import {
  CircleGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import {
  CONE_WIDTH,
  type Course,
  LANE_ABOVE,
  LANE_BELOW,
} from "../../core/training";
import { mix, Paint, SHAPES } from "../paint";
import { arrowTexture, spotMatrix, type Workshop } from "./kit";
import type { TwistView } from "./twists";

const RADIUS = 0.66;
/** Off the bark, whose scales stick out a little. */
const LANE_H = 0.2;
const LANE_LENGTH = LANE_ABOVE + LANE_BELOW;
const ARROW = 2.1;
/** Lanes further ahead are not drawn. */
const LANE_FROM = 70;
/** Seconds to drop in, and to hop off at the end. */
const DROP = 0.4;
const HOP_OFF = 0.7;

/** Lies across the lane, so it rolls about its long axis. */
function paintCone(): Paint {
  const p = new Paint();
  const dark = 0x5a2a18;
  p.add(SHAPES.ball, [0, 0, 0], [0.84, 0.56, 0.56], dark, 0x8a4626);
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const x = -0.68 + (r * 1.36) / (rows - 1);
    const around = 0.57 * Math.sqrt(Math.max(0.12, 1 - (x / 0.86) ** 2));
    for (let i = 0; i < 7; i++) {
      const a = ((i + (r % 2) / 2) / 7) * Math.PI * 2;
      const at = (k: number) =>
        [x, Math.cos(a) * around * k, Math.sin(a) * around * k] as const;
      p.add(SHAPES.dot, at(1), [0.2, 0.2, 0.2], mix(dark, 0xb86a38, 0.7));
      p.add(SHAPES.dot, at(1.22), [0.09, 0.09, 0.09], 0xe8b478);
    }
  }
  for (const [y, z] of [
    [0.2, 0],
    [-0.12, 0.17],
    [-0.12, -0.17],
  ] as const)
    p.add(SHAPES.bead, [0.92, y, z], [0.24, 0.13, 0.13], 0x3fa83f, 0x9ae24c);
  return p;
}

export function createPinecones(work: Workshop, { cones }: Course): TwistView {
  const cone = work.own(
    new InstancedMesh(work.own(paintCone().build()), work.lit, cones.length),
  );
  cone.castShadow = true;
  const shade = work.own(
    new InstancedMesh(
      work.own(new CircleGeometry(1, 16).rotateX(-Math.PI / 2)),
      work.own(
        new MeshBasicMaterial({
          color: 0x2a1208,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      ),
      cones.length,
    ),
  );
  shade.renderOrder = 2;
  cone.frustumCulled = shade.frustumCulled = false;
  work.group.add(shade, cone);

  // The arrows point down the trunk, the way it will come.
  const map = work.own(
    arrowTexture({ back: [255, 255, 255, 135], edge: 235, arrow: 235 }),
  );
  map.repeat.y = -LANE_LENGTH / ARROW;
  const plane = work.own(
    new PlaneGeometry(CONE_WIDTH + 0.3, LANE_LENGTH).rotateX(-Math.PI / 2),
  );
  const lanes = cones.map((c) => {
    const paint = work.own(
      new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    const mesh = new Mesh(plane, paint);
    const d = c.distance + (LANE_ABOVE - LANE_BELOW) / 2;
    work.path.place(mesh.position, c.x, d, LANE_H);
    work.path.turn(mesh.quaternion, d);
    mesh.renderOrder = 1;
    work.group.add(mesh);
    return { mesh, paint };
  });

  const calmLane = new Color(0xfff0c8);
  const hotLane = new Color(0xff5a1e);
  const m = new Matrix4();
  const nowhere = new Matrix4().makeScale(0, 0, 0);
  return {
    update(run, _dt, time) {
      map.offset.y = (time * 1.6) % 1;
      cone.visible = shade.visible = run.cones.some(
        (c) =>
          c.phase !== "waiting" && (c.phase !== "gone" || c.time < HOP_OFF),
      );
      run.cones.forEach((state, i) => {
        const { x } = cones[i] as { x: number };
        const lane = lanes[i];
        const { phase, time: t } = state;
        if (lane) {
          const hot = phase === "warning" || phase === "rolling";
          const pulse =
            phase === "warning" ? 0.6 + 0.4 * Math.sin(t * 19) : hot ? 0.75 : 0;
          lane.paint.color.lerpColors(calmLane, hotLane, pulse);
          lane.paint.opacity =
            phase === "gone" ? Math.max(0, 0.9 - t * 3) : hot ? 0.95 : 0.5;
          const ahead = (cones[i]?.distance ?? 0) - run.distance;
          lane.mesh.visible =
            lane.paint.opacity > 0 && ahead > -20 && ahead < LANE_FROM;
        }
        if (phase === "waiting" || (phase === "gone" && t >= HOP_OFF)) {
          cone.setMatrixAt(i, nowhere);
          shade.setMatrixAt(i, nowhere);
          return;
        }
        let h = RADIUS + 0.1;
        let across = x;
        let d = state.distance;
        let size = 1;
        let shake = 0;
        let roll = 0;
        if (phase === "warning") {
          const fall = Math.max(0, 1 - t / DROP);
          h += 5 * fall * fall;
          shake = fall > 0 ? 0 : 0.28 * Math.sin(t * 40);
        } else {
          roll = (LANE_ABOVE + (cones[i]?.distance ?? 0) - d) / RADIUS;
          h += 0.12 * Math.abs(Math.sin(roll * 1.5));
        }
        if (phase === "gone") {
          // Off to the side it came down on, clear of the critter.
          const out = t / HOP_OFF;
          across += Math.sign(x || 1) * 6 * out;
          h += 6 * out * (1 - out);
          d -= 5 * out;
          roll += t * 9;
          size = 1 - out ** 3;
        }
        const spot = { x: across, d, h, size: size * 1.02 };
        cone.setMatrixAt(
          i,
          spotMatrix(m, work.path, { ...spot, lean: [roll, shake] }),
        );
        const near = 1 / (1 + (h - RADIUS) * 0.5);
        shade.setMatrixAt(
          i,
          spotMatrix(m, work.path, {
            ...spot,
            h: LANE_H + 0.03,
            size: phase === "gone" ? 0 : 0.95 * near,
          }),
        );
      });
      cone.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true;
    },
  };
}
