import {
  AmbientLight,
  Color,
  DirectionalLight,
  Fog,
  PCFShadowMap,
  Scene,
  WebGLRenderer,
} from "three";

import type { RaceResult } from "../core/types";
import type { CameraDirector } from "./cameraDirector";
import { createChaseDirector, surfaceHeightAt } from "./chaseCamera";
import {
  type RaceOptions,
  raceCritters,
  trackFor,
  yourLane,
} from "./raceOptions";
import { RacePlayer } from "./racePlayer";
import { createSideCamera, createStartCamera } from "./reviewCameras";
import { createTrackMeshes } from "./trackMeshes";
import { buildTrackPath } from "./trackPath";

export interface SceneHandle {
  /** Called every frame with a timestamp in ms. */
  onFrame: ((nowMs: number) => void) | null;
  /** Start playing a race (null puts everyone back at the start). */
  setRace(result: RaceResult | null): void;
  /** True once every racer has finished and the short hold has passed. */
  readonly finished: boolean;
  dispose(): void;
}

export function createScene(
  container: HTMLElement,
  opts: RaceOptions,
): SceneHandle {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  container.appendChild(renderer.domElement);

  const track = trackFor(opts);
  const path = buildTrackPath(track);

  const sky = new Color(0x87ceeb);
  const scene = new Scene();
  scene.background = sky;
  if (opts.cam !== "side") scene.fog = new Fog(sky, 60, 260);

  scene.add(new AmbientLight(0xffffff, 1.2));
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 1,
    far: 45,
  });
  scene.add(sun, sun.target);
  scene.add(createTrackMeshes(path, track));

  const player = new RacePlayer(path, raceCritters(), yourLane(opts), opts.at);
  scene.add(player.group);

  const chase =
    opts.cam === "chase"
      ? createChaseDirector(
          () => player.focus,
          (z) => surfaceHeightAt(path.points, z),
        )
      : null;
  const director: CameraDirector =
    chase ??
    (opts.cam === "side" ? createSideCamera(path) : createStartCamera());

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    director.resize(w, h);
  };
  resize();
  window.addEventListener("resize", resize);

  const handle: SceneHandle = {
    onFrame: null,
    setRace: (result) => player.setResult(result),
    get finished() {
      return player.finished;
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };

  let last = -1;
  renderer.setAnimationLoop((now: number) => {
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    player.update(dt, chase ? chase.distance / 9 : 1);
    director.update(player.time, dt);
    // The sun's shadow box follows your critter so nearby critters always cast.
    const f = player.focus;
    sun.target.position.set(f.x, f.y, f.z);
    sun.position.set(f.x + 6, f.y + 12, f.z + 8);
    renderer.render(scene, director.camera);
    handle.onFrame?.(now);
  });

  return handle;
}
