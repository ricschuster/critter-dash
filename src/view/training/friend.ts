/**
 * Chase: the friend who runs ahead and drops the acorns. It waits for you at
 * the start, runs off at "Go!", lets you come nearer with every acorn, and
 * cheers beside you at the end.
 */
import { Group, Quaternion, type Scene, Vector3 } from "three";
import { chaseGap, chasePath, type RunState } from "../../core/training";
import type { Critter } from "../../core/types";
import { createCritterModel } from "../critterModels";
import type { Phase } from "../trackPath";
import type { TrainingPath } from "./path";

/** Metres ahead while it waits for "Go!". */
const WAIT = 6.5;
/** How fast it runs off, and how gently it lets you come nearer. */
const RUN_OFF = 1.5;
const NEARER = 0.8;
/** Where it cheers: metres past the line, a little farther than you to stay in view. */
const HOME = 12.6;
const BESIDE = 1.5;
const TURN = 7;
const BIG = 1.35;

export interface Friend {
  /** Metres forward on the course. */
  readonly distance: number;
  update(run: RunState, d: number, dt: number, over: number): void;
}

export function createFriend(
  scene: Scene,
  path: TrainingPath,
  run: RunState,
  critter: Critter,
  phaseAt: (d: number, waiting: boolean) => Phase,
): Friend {
  const model = createCritterModel(critter);
  const body = new Group();
  // Larger than life, to be seen well from behind.
  body.scale.setScalar(BIG);
  body.add(model.root);
  scene.add(body);
  const way = chasePath(run.course);
  const { length } = run.course;
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const side = new Vector3(0, 0, 1);
  let gap = WAIT;
  let distance = WAIT;
  let facing = Math.PI;
  let x = 0;
  let cheered = false;
  return {
    get distance() {
      return distance;
    },
    update(run, d, dt, over) {
      const waiting = run.time === 0;
      if (!waiting) {
        const goal = chaseGap(run.points);
        const rate = gap < goal ? RUN_OFF : NEARER;
        gap += (goal - gap) * (1 - Math.exp(-dt * rate));
      }
      const before = distance;
      // It never runs back, whatever slows you down.
      distance = Math.min(length + HOME, Math.max(distance, d + gap));
      const home = distance >= length + HOME - 0.01;
      const speed = dt > 0 ? (distance - before) / dt : 0;
      const at = way(distance);
      const ends = Math.min(1, Math.max(0, (distance - length + 6) / 10));
      const goalX = at.x * (1 - ends) + BESIDE * ends;
      const last = x;
      x += (goalX - x) * (1 - Math.exp(-dt * 14));
      const lean = dt > 0 ? Math.min(1, Math.max(-1, (x - last) / dt / 9)) : 0;
      const back = waiting || home;
      facing += ((back ? Math.PI : 0) - facing) * (1 - Math.exp(-dt * TURN));
      path.place(body.position, x, distance, at.h);
      path.turn(body.quaternion, distance);
      body.quaternion
        .multiply(turn.setFromAxisAngle(up, facing - lean * 0.4))
        .multiply(turn.setFromAxisAngle(side, -lean * 0.3));
      if (home && over > 1.2 && !cheered) {
        cheered = true;
        model.react("celebrate");
      }
      const phase = at.h > 0 ? "glide" : phaseAt(distance, waiting);
      const pace = waiting && phase === "climbUp" ? 0.2 : 1;
      model.update(dt * pace, phase, 0, waiting || home ? 0 : speed);
    },
  };
}
