/** Puts a scene's subject into the part of the screen that menus leave free. */
import type { PerspectiveCamera } from "three";

/** A rectangle on the screen, in pixels from the top left. */
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * How far off a camera must be for `wide` by `high` metres to fit in `area`,
 * on a screen `screenH` pixels high. `fov` is upright, in degrees.
 */
export function distanceFor(
  area: Area,
  screenH: number,
  fov: number,
  wide: number,
  high: number,
): number {
  const metresPerPixel = Math.max(
    wide / Math.max(1, area.w),
    high / Math.max(1, area.h),
  );
  return (metresPerPixel * screenH) / (2 * Math.tan((fov * Math.PI) / 360));
}

/** Moves what the camera looks at to the middle of `area`. */
export function centreOn(
  camera: PerspectiveCamera,
  area: Area,
  w: number,
  h: number,
): void {
  camera.setViewOffset(
    w,
    h,
    Math.round(w / 2 - area.x - area.w / 2),
    Math.round(h / 2 - area.y - area.h / 2),
    w,
    h,
  );
}
