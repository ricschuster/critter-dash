/** Fixed review cameras (?cam=side and ?cam=start). */
import { OrthographicCamera, PerspectiveCamera } from "three";
import type { CameraDirector } from "./cameraDirector";
import { at, type TrackPath } from "./trackPath";

/** Side view: whole track, orthographic, vertical scale exaggerated. */
export function createSideCamera(path: TrackPath): CameraDirector {
  const VERT = 3;
  const zMax = 8;
  const zMin = at(path.points, path.points.length - 1).z - 8;
  const ys = path.points.map((p) => p.y);
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2 + 2;
  const cz = (zMin + zMax) / 2;
  const halfW = ((zMax - zMin) / 2) * 1.02;
  const camera = new OrthographicCamera(-halfW, halfW, 1, -1, 0.1, 700);
  camera.position.set(300, cy, cz);
  camera.lookAt(0, cy, cz);
  return {
    camera,
    update() {},
    resize(w, h) {
      camera.top = halfW / (w / h);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[5] *= VERT;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    },
  };
}

/** Fixed perspective view of the start. */
export function createStartCamera(): CameraDirector {
  const camera = new PerspectiveCamera(50, 1, 0.1, 500);
  camera.position.set(-4, 3.5, 8);
  camera.lookAt(0, 0.8, -4);
  return {
    camera,
    update() {},
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
  };
}
