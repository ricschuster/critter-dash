import {
  AmbientLight,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  Fog,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";

import { TRACKS } from "../core/tracks";
import { createTrackMeshes } from "./trackMeshes";
import { at, buildTrackPath, laneX } from "./trackPath";

const COLOURS = [0xff5a5f, 0xffb400, 0x7bd957, 0x33b5e5, 0xa77bff, 0xff7ac6];

export interface SceneHandle {
  /** Called every frame with a timestamp in ms. */
  onFrame: ((nowMs: number) => void) | null;
  dispose(): void;
}

export function createScene(container: HTMLElement): SceneHandle {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  container.appendChild(renderer.domElement);

  // Review-only URL options: ?track=<id>&cam=side|start.
  const params = new URLSearchParams(window.location.search);
  const track =
    TRACKS.find((t) => t.id === params.get("track")) ?? at(TRACKS, 0);
  const sideCam = params.get("cam") === "side";
  const path = buildTrackPath(track);

  const sky = new Color(0x87ceeb);
  const scene = new Scene();
  scene.background = sky;
  if (!sideCam) scene.fog = new Fog(sky, 60, 260);

  scene.add(new AmbientLight(0xffffff, 1.2));
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    top: 12,
    bottom: -12,
    near: 1,
    far: 40,
  });
  scene.add(sun);

  scene.add(createTrackMeshes(path, track));

  const critters: Mesh[] = COLOURS.map((colour, i) => {
    const m = new Mesh(
      new CapsuleGeometry(0.45, 0.6, 4, 8),
      new MeshStandardMaterial({ color: colour, flatShading: true }),
    );
    m.castShadow = true;
    m.position.set(laneX(i), 0.75, 0);
    scene.add(m);
    return m;
  });

  // Side view for review: whole track, orthographic, vertical scale exaggerated.
  const VERT = 3;
  const zMax = 8;
  const zMin = at(path.points, path.points.length - 1).z - 8;
  const ys = path.points.map((p) => p.y);
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2 + 2;
  const cz = (zMin + zMax) / 2;
  const halfW = ((zMax - zMin) / 2) * 1.02;
  const ortho = new OrthographicCamera(-halfW, halfW, 1, -1, 0.1, 700);
  ortho.position.set(300, cy, cz);
  ortho.lookAt(0, cy, cz);
  const persp = new PerspectiveCamera(50, 1, 0.1, 500);
  persp.position.set(-4, 3.5, 8);
  persp.lookAt(0, 0.8, -4);
  const camera = sideCam ? ortho : persp;

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    persp.aspect = w / h;
    persp.updateProjectionMatrix();
    ortho.top = halfW / (w / h);
    ortho.bottom = -ortho.top;
    ortho.updateProjectionMatrix();
    ortho.projectionMatrix.elements[5] *= VERT;
    ortho.projectionMatrixInverse.copy(ortho.projectionMatrix).invert();
  };
  resize();
  window.addEventListener("resize", resize);

  const handle: SceneHandle = {
    onFrame: null,
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };

  renderer.setAnimationLoop((now: number) => {
    const t = now / 1000;
    critters.forEach((c, i) => {
      c.position.y = 0.75 + Math.abs(Math.sin(t * 3 + i)) * 0.25;
    });
    renderer.render(scene, camera);
    handle.onFrame?.(now);
  });

  return handle;
}
