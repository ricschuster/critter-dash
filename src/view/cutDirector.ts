/** Cut director: chase by default, with a gadget close-up and a finish shot. */
import { PerspectiveCamera } from "three";
import type { RaceResult } from "../core/types";
import { blendCameras } from "./cameraBlend";
import type { CameraDirector, Focus } from "./cameraDirector";
import { CHASE_VFOV, type ChaseDirector } from "./chaseCamera";
import type { TrackPath } from "./trackPath";

export type CutKind = "gadget" | "finish";
export interface Cut {
  kind: CutKind;
  /** Race time in seconds. */
  start: number;
  end: number;
}

/** Seconds a cut takes to move the camera. */
export const CUT_BLEND = 0.4;
/** Length of the gadget close-up. */
export const GADGET_CUT_SECONDS = 2;
/** Finish shot opens this long before the leader crosses. */
export const FINISH_LEAD = 3;
/** Finish shot stays this long after your critter crosses. */
export const FINISH_TAIL = 1.5;
/** Your critter counts as far behind when it finishes this much after the leader. */
export const FAR_BEHIND = 4;
/** Least gap between two cuts. */
export const MIN_CUT_GAP = 4;
/** No gadget cut this close to the finish shot. */
export const GADGET_FINISH_GAP = 3;

/** Plan every cut of a race up front (pure; times are race seconds). */
export function planCuts(result: RaceResult, mine: number): Cut[] {
  const me = result.racers.find((r) => r.lane === mine);
  if (!me) return [];
  const leader = Math.min(...result.racers.map((r) => r.finishTime));
  const farBehind = me.finishTime - leader > FAR_BEHIND;
  const finish: Cut = {
    kind: "finish",
    start: Math.max(0, leader - FINISH_LEAD),
    end: farBehind ? leader : me.finishTime + FINISH_TAIL,
  };
  const cuts: Cut[] = [finish];
  const seg = me.segments.find((s) => s.gadgetActive);
  if (seg) {
    const gadget: Cut = {
      kind: "gadget",
      start: seg.startTime,
      end: seg.startTime + GADGET_CUT_SECONDS,
    };
    const gap = Math.max(finish.start - gadget.end, gadget.start - finish.end);
    if (gap >= Math.max(MIN_CUT_GAP, GADGET_FINISH_GAP)) cuts.unshift(gadget);
  }
  return cuts.sort((a, b) => a.start - b.start);
}

export interface CutDirector extends CameraDirector {
  readonly camera: PerspectiveCamera;
  /** Set (or clear) the cuts for a new race; the next frame snaps. */
  setPlan(cuts: Cut[]): void;
}

export function createCutDirector(
  chase: ChaseDirector & { reset(): void },
  getFocus: () => Focus,
  path: TrackPath,
): CutDirector {
  const out = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  const close = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  const finish = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  const from = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  const end = path.pointAt(path.length);
  finish.position.set(14, end.y + 2.5, end.z + 5);
  finish.lookAt(0, end.y + 0.5, end.z - 1);

  let cuts: Cut[] = [];
  let active: CutKind | "chase" = "chase";
  let first = true;
  let blend = CUT_BLEND;

  const target = (kind: CutKind | "chase"): PerspectiveCamera =>
    kind === "gadget" ? close : kind === "finish" ? finish : chase.camera;

  return {
    camera: out,
    setPlan(next) {
      cuts = next;
      active = "chase";
      first = true;
      chase.reset();
    },
    update(time, dt) {
      chase.update(time, dt);
      const f = getFocus();
      const side = f.x < 0 ? -1 : 1;
      close.position.set(f.x + side * 4, f.y + 1.6, f.z);
      close.lookAt(f.x, f.y + 0.5, f.z);

      const kind = cuts.find((c) => time >= c.start && time < c.end)?.kind;
      const want = kind ?? "chase";
      if (want !== active) {
        from.position.copy(out.position);
        from.quaternion.copy(out.quaternion);
        active = want;
        blend = first ? CUT_BLEND : 0;
      }
      const cam = target(active);
      if (blend < CUT_BLEND) {
        blend += dt;
        blendCameras(out, from, cam, blend / CUT_BLEND);
      } else {
        out.position.copy(cam.position);
        out.quaternion.copy(cam.quaternion);
      }
      first = false;
    },
    resize(w, h) {
      for (const c of [out, close, finish, from]) {
        c.aspect = w / h;
        c.updateProjectionMatrix();
      }
      chase.resize(w, h);
    },
  };
}
