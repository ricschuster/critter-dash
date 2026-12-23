/** What the scene on screen tells the page around it, once per frame. */
import { type Camera, Vector3, type WebGLRenderer } from "three";

/**
 * Just above your critter's head, or the arrow while there is one, as shares of
 * the picture's width and height: for the bubble of a quirk.
 */
export const overhead = { x: 0.5, y: 0.4, shown: false };

/**
 * Where each critter of the family is, by lane, in the same shares; beyond 0 to
 * 1 when it is outside the picture.
 */
export const whereabouts = new Map<number, { x: number; y: number }>();

const spot = new Vector3();

export function trackOverhead(over: Vector3, camera: Camera): void {
  spot.copy(over).project(camera);
  overhead.x = (spot.x + 1) / 2;
  overhead.y = (1 - spot.y) / 2;
  overhead.shown = Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1 && spot.z < 1;
}

export function trackFamily(lane: number, at: Vector3, camera: Camera): void {
  spot.copy(at).applyMatrix4(camera.matrixWorldInverse);
  const { elements } = camera.projectionMatrix;
  // Beside or behind the camera is far out, on the side where it is.
  const depth = Math.max(0.5, -spot.z);
  whereabouts.set(lane, {
    x: (1 + (spot.x * (elements[0] as number)) / depth) / 2,
    y: (1 - (spot.y * (elements[5] as number)) / depth) / 2,
  });
}

/**
 * With `?fps`: writes draw calls and triangles, shadows included, beside the
 * frame rate (the `.fps` box shows `--draws`). Call `begin` before rendering
 * and `end` after; without `?fps` both do nothing.
 */
export function createDrawReadout(renderer: WebGLRenderer) {
  const on = new URLSearchParams(window.location.search).has("fps");
  if (on) renderer.info.autoReset = false;
  let next = 0;
  let peak = 0;
  return {
    begin(): void {
      if (on) renderer.info.reset();
    },
    end(now: number): void {
      if (!on) return;
      const { calls, triangles } = renderer.info.render;
      peak = Math.max(peak, calls);
      if (now < next) return;
      next = now + 500;
      const text = `"${calls} calls\\a top ${peak}\\a ${Math.round(triangles / 1000)}k tris"`;
      document.documentElement.style.setProperty("--draws", text);
    },
  };
}
