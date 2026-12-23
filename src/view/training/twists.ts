/**
 * Draws the twist of a course, and points it out to someone who has not met it
 * yet: the "you" arrow bounces over where to go. No words.
 */
import type { Quaternion } from "three";
import type { Course, Point, RunEvent, RunState } from "../../core/training";
import { createMarker } from "../critterModels";
import { createCurrents } from "./currents";
import { createHopPads } from "./hopPads";
import type { Workshop } from "./kit";
import { createPinecones } from "./pinecones";
import { createRings } from "./rings";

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
function lessonOf(course: Course): (Point & { h: number }) | null {
  const [pad] = course.pads;
  const [current] = course.currents;
  const [cone] = course.cones;
  const [ring] = course.rings;
  if (pad) return { ...pad, h: 1.3 };
  if (current) return { x: current.x, distance: current.distance + 1, h: 1 };
  // The safe side of the lane, where the pinecone will pass.
  if (cone)
    return { x: cone.x > 0 ? -1.6 : 1.6, distance: cone.distance, h: 1.8 };
  return ring ? { ...ring, h: 2.8 } : null;
}

export function createTwists(
  work: Workshop,
  course: Course,
  lesson: boolean,
): Twists {
  const views: TwistView[] = [];
  if (course.pads.length > 0) views.push(createHopPads(work, course));
  if (course.currents.length > 0) views.push(createCurrents(work, course));
  if (course.cones.length > 0) views.push(createPinecones(work, course));
  if (course.rings.length > 0) views.push(createRings(work, course));

  const to = lesson ? lessonOf(course) : null;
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
