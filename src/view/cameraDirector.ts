import type { OrthographicCamera, PerspectiveCamera } from "three";

/** The seam for camera work: the race camera and the review cameras. */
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
  /** Distance along the path (metres), for planning ahead. */
  dist: number;
}
