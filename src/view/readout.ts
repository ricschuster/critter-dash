/** What the scene on screen tells the page around it, once per frame. */
import { type Camera, Vector3, type WebGLRenderer } from "three";

/**
 * Just above your critter's head, or the arrow while there is one, as shares of
 * the picture's width and height: for the bubble of a quirk.
 */
export const overhead = { x: 0.5, y: 0.4, shown: false };

const spot = new Vector3();

export function trackOverhead(over: Vector3, camera: Camera): void {
  spot.copy(over).project(camera);
  overhead.x = (spot.x + 1) / 2;
  overhead.y = (1 - spot.y) / 2;
  overhead.shown = Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1 && spot.z < 1;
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
