/** What the scene on screen tells the page around it, once per frame. */
import { type Camera, type Object3D, Vector3, type WebGLRenderer } from "three";

/**
 * Just above the arrow over your critter, as shares of the picture's width and
 * height, for what the race HUD floats above it.
 */
export const overhead = { x: 0.5, y: 0.4, shown: false };

/** The same just below your critter's feet, for the cheer meter. */
export const underfoot = { x: 0.5, y: 0.5, shown: false };

const spot = new Vector3();

/** `root` is where the critter stands; the spot is `drop` metres below. */
export function trackUnderfoot(
  root: { x: number; y: number; z: number },
  camera: Camera,
  drop: number,
): void {
  spot.set(root.x, root.y - drop, root.z).project(camera);
  underfoot.x = (spot.x + 1) / 2;
  underfoot.y = (1 - spot.y) / 2;
  underfoot.shown = Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1 && spot.z < 1;
}

export function trackOverhead(
  over: Object3D,
  camera: Camera,
  lift = 1.05,
): void {
  over.localToWorld(spot.set(0, lift, 0)).project(camera);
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
