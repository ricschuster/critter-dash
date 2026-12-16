import type { OrthographicCamera, PerspectiveCamera } from "three";

/**
 * The seam for camera work. Package A2 has only the chase director; start pan,
 * gadget close-up and finish cuts (package B) plug in behind the same shape.
 */
export interface CameraDirector {
  readonly camera: PerspectiveCamera | OrthographicCamera;
  /** time is race time in seconds, dt the frame time in seconds. */
  update(time: number, dt: number): void;
  resize(width: number, height: number): void;
}

export interface Focus {
  x: number;
  y: number;
  z: number;
}
