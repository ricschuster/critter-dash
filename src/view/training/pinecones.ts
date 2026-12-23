/**
 * What rolls down a marked lane: pinecones on a trunk, a ball of the world on a
 * trail. A second before one rolls, it drops into the top of the lane, shakes
 * there, and the lane lights up.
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
import { Paint } from "../paint";
import { arrowTexture, markDanger, spotMatrix, type Workshop } from "./kit";
import type { TwistView } from "./twists";
import { paintRoller, type RollerKind } from "./worlds";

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

export function createPinecones(
  work: Workshop,
  { cones }: Course,
  kind: RollerKind,
  /** Flat ground, seen from farther off: the ball is a little bigger. */
  flat: boolean,
): TwistView {
  const shape = new Paint();
  paintRoller(shape, kind);
  const big = flat ? 1.12 : 1.02;
  const cone = work.own(
    new InstancedMesh(work.own(shape.build()), work.lit, cones.length),
  );
  markDanger(work, cone, cone.geometry);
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
  const hotLane = new Color(0xff2348);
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
        const spot = { x: across, d, h, size: size * big };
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
