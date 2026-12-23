/**
 * Draws the twist of a course, and points it out to someone who has not met it
 * yet: the "you" arrow bounces over where to go. No words.
 */
import type { Quaternion } from "three";
import {
  type Course,
  type Lesson,
  type Point,
  type RunEvent,
  type RunState,
  TWIST_KINDS,
  type TwistKind,
} from "../../core/training";
import type { Terrain } from "../../core/types";
import { createMarker } from "../critterModels";
import { createCurrents } from "./currents";
import { createHopPads } from "./hopPads";
import type { Workshop } from "./kit";
import { createPinecones } from "./pinecones";
import { createRings } from "./rings";
import type { WorldLook } from "./worlds";

export interface TwistView {
  play?(event: RunEvent): void;
  update(run: RunState, dt: number, time: number): void;
}

export interface Twists {
  play(event: RunEvent): void;
  /** `facing` is the camera's turn, for the arrow. */
  update(run: RunState, dt: number, time: number, facing: Quaternion): void;
}

/** The arrow shows from this far off. */
const POINT_FROM = 42;

/** Where the arrow points in a first lesson. */
function lessonOf(
  course: Course,
  kind: TwistKind,
): (Point & { h: number }) | null {
  const [pad] = course.pads;
  const [current] = course.currents;
  const [cone] = course.cones;
  const [ring] = course.rings;
  switch (kind) {
    case "pads":
      return pad ? { ...pad, h: 1.3 } : null;
    case "currents":
      return current
        ? { x: current.x, distance: current.distance + 1, h: 1 }
        : null;
    case "cones":
      // The safe side of the lane, where the ball will pass.
      return cone
        ? { x: cone.x > 0 ? -1.6 : 1.6, distance: cone.distance, h: 1.8 }
        : null;
    case "rings":
      return ring ? { ...ring, h: 2.8 } : null;
  }
}

export function createTwists(
  work: Workshop,
  course: Course,
  terrain: Terrain,
  look: WorldLook,
  lesson: Lesson | null,
): Twists {
  const views: TwistView[] = [];
  if (course.pads.length > 0)
    views.push(createHopPads(work, course, terrain, look));
  if (course.currents.length > 0)
    views.push(createCurrents(work, course, terrain === "fly"));
  if (course.cones.length > 0)
    views.push(
      createPinecones(
        work,
        course,
        terrain === "climb" ? look.climbRoller : look.roller,
        terrain !== "climb",
      ),
    );
  if (course.rings.length > 0) views.push(createRings(work, course));

  const to = lesson ? lessonOf(course, TWIST_KINDS[terrain][lesson]) : null;
  const arrow = to ? createMarker() : null;
  if (arrow) {
    work.own(arrow.geometry);
    for (const m of [arrow.material].flat()) work.own(m);
    arrow.scale.setScalar(1.7);
    arrow.visible = false;
    work.group.add(arrow);
  }
  return {
    play(e) {
      for (const v of views) v.play?.(e);
    },
    update(run, dt, time, facing) {
      for (const v of views) v.update(run, dt, time);
      if (!arrow || !to) return;
      const ahead = to.distance - run.distance;
      arrow.visible = ahead > 0 && ahead < POINT_FROM;
      if (!arrow.visible) return;
      const hop = 0.5 * Math.abs(Math.sin(time * 5));
      work.path.place(arrow.position, to.x, to.distance, to.h + hop);
      arrow.quaternion.copy(facing);
    },
  };
}
