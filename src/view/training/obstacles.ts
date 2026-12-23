/** Logs and bushes of a course, in the look of the setting. */
import { InstancedMesh, Matrix4, Vector3 } from "three";
import type { Obstacle, ObstacleKind } from "../../core/training";
import { markDanger, spotMatrix, type Workshop } from "./kit";
import type { ObstacleLook } from "./setting";

/** Width of the log shape as painted. */
const LOG_WIDTH = 2.4;
/** Seconds a bumped obstacle wobbles. */
const WOBBLE = 0.7;

export interface Obstacles {
  /** The obstacle at that place squashes and wobbles. */
  bump(distance: number, x: number): void;
  update(dt: number, time: number): void;
}

export function createObstacles(
  work: Workshop,
  looks: Record<ObstacleKind, ObstacleLook>,
  all: readonly Obstacle[],
): Obstacles {
  const sets = (["log", "bush"] as const).map((kind) => {
    const look = looks[kind];
    const items = all
      .filter((o) => o.kind === kind)
      .map((o) => ({ ...o, wobble: 0 }));
    const solid = work.own(look.shape.build());
    const geo = look.trim
      ? work.own(look.shape.merge(look.trim, [0, 0, 0], 1, 0).build())
      : solid;
    const mesh = work.own(
      new InstancedMesh(geo, work.lit, Math.max(1, items.length)),
    );
    mesh.count = items.length;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    markDanger(work, mesh, solid);
    work.group.add(mesh);
    return { look, items, mesh };
  });
  const m = new Matrix4();
  const s = new Vector3();
  const place = (set: (typeof sets)[number], i: number, time: number): void => {
    const o = set.items[i];
    if (!o) return;
    const { bob, h } = set.look;
    const w = o.wobble > 0 ? (o.wobble / WOBBLE) ** 2 : 0;
    const shake = Math.sin(o.wobble * 26) * w;
    spotMatrix(m, work.path, {
      x: o.x,
      d: o.distance,
      h: h + Math.sin(time * 1.7 + i * 2) * bob,
      size: 1,
      // Every other bush is turned; logs always lie across.
      turn: o.kind === "bush" ? (i % 3) * 0.7 - 0.7 : 0,
      lean: [
        shake * 0.12,
        shake * 0.16 + (bob ? Math.sin(time + i) * 0.04 : 0),
      ],
    });
    const wide = o.kind === "log" ? o.width / LOG_WIDTH : 1;
    m.scale(s.set(wide * (1 + shake * 0.1), 1 - shake * 0.28, 1));
    set.mesh.setMatrixAt(i, m);
  };
  for (const set of sets) for (const i of set.items.keys()) place(set, i, 0);
  return {
    bump(distance, x) {
      for (const { items } of sets)
        for (const o of items)
          if (o.distance === distance && o.x === x) o.wobble = WOBBLE;
    },
    update(dt, time) {
      for (const set of sets) {
        let moved = false;
        set.items.forEach((o, i) => {
          if (o.wobble <= 0 && set.look.bob === 0) return;
          o.wobble = Math.max(0, o.wobble - dt);
          place(set, i, time);
          moved = true;
        });
        if (moved) set.mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
