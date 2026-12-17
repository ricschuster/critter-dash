/** Start pan: a slow sweep along the six lanes during the countdown. */
import { PerspectiveCamera } from "three";
import type { CameraDirector } from "./cameraDirector";
import { type CameraPose, CHASE_VFOV } from "./chaseCamera";
import { laneX } from "./trackPath";

/** Seconds of pan; the same as the countdown. */
export const PAN_SECONDS = 3;
/** Share of the opening offset still left at the end (the blend removes it). */
const LEFTOVER = 0.12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};

export interface StartPanDirector extends CameraDirector {
  readonly camera: PerspectiveCamera;
  /** Seconds since the pan began; call with the chase pose each frame. */
  advance(dt: number, end: CameraPose): void;
  reset(): void;
}

export function createStartPan(): StartPanDirector {
  const camera = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  let t = 0;
  const left = laneX(0);
  const right = laneX(5);
  return {
    camera,
    update() {},
    reset() {
      t = 0;
    },
    advance(dt, end) {
      t = Math.min(PAN_SECONDS, t + dt);
      const u = t / PAN_SECONDS;
      // Sweep the aim across the lanes, then settle onto the chase aim.
      const sweep = left + (right - left) * smooth(u / 0.7);
      const settle = smooth((u - 0.7) / 0.3);
      const aimX = sweep + (end.aimX - sweep) * settle;
      // Start wider, higher and farther back; close in as the pan ends.
      const off = 1 - (1 - LEFTOVER) * smooth(u);
      camera.position.set(
        end.x + sweep * 0.45 * off,
        end.y + 2.2 * off,
        end.z + 5 * off,
      );
      camera.lookAt(aimX, end.aimY, end.aimZ - 1 * (1 - settle));
    },
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
  };
}
