import {
  AmbientLight,
  Color,
  DirectionalLight,
  Fog,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";

import type { RaceResult } from "../core/types";
import { blendCameras } from "./cameraBlend";
import type { CameraDirector } from "./cameraDirector";
import {
  CHASE_VFOV,
  createChaseDirector,
  NEAR_HIDE,
  surfaceHeightAt,
} from "./chaseCamera";
import { createCutDirector, planCuts } from "./cutDirector";
import {
  type RaceOptions,
  raceCritters,
  trackFor,
  yourLane,
} from "./raceOptions";
import { RacePlayer } from "./racePlayer";
import { createRaceSounds } from "./raceSounds";
import { createSideCamera, createStartCamera } from "./reviewCameras";
import { createStartPan, PAN_SECONDS } from "./startPan";
import { createTrackMeshes } from "./trackMeshes";
import { buildTrackPath } from "./trackPath";

/** Seconds the chase takes over from the start pan. */
const BLEND_SECONDS = 0.4;
/** Seconds "Go!" stays on screen after the race clock starts. */
export const GO_SECONDS = 0.7;

export type SceneStage = "waiting" | "countdown" | "racing";

export interface SceneHandle {
  /** Called every frame with a timestamp in ms. */
  onFrame: ((nowMs: number) => void) | null;
  /** Start playing a race (null puts everyone back at the start). */
  setRace(result: RaceResult | null): void;
  /** Run the start pan and countdown, then the race clock starts. */
  startCountdown(result: RaceResult): void;
  readonly stage: SceneStage;
  /** "3", "2", "1", "Go!" or null when nothing should show. */
  readonly countdownLabel: string | null;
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
  const cuts = chase
    ? createCutDirector(chase, () => player.focus, path)
    : null;
  const sounds = createRaceSounds(yourLane(opts));
  const newRace = (result: RaceResult | null) => {
    player.setResult(result);
    cuts?.setPlan(result ? planCuts(result, yourLane(opts)) : []);
    sounds.reset(result);
  };
  const director: CameraDirector =
    cuts ??
    (opts.cam === "side" ? createSideCamera(path) : createStartCamera());

  const pan = chase ? createStartPan() : null;
  const blendCam = new PerspectiveCamera(CHASE_VFOV, 1, 0.1, 500);
  let stage: SceneStage = "waiting";
  let cdTime = 0;
  let blendTime = BLEND_SECONDS;

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    director.resize(w, h);
    pan?.resize(w, h);
    blendCam.aspect = w / h;
    blendCam.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  const handle: SceneHandle = {
    onFrame: null,
    setRace: (result) => {
      stage = "racing";
      newRace(result);
    },
    startCountdown: (result) => {
      newRace(result);
      player.hold = true;
      pan?.reset();
      cdTime = 0;
      blendTime = 0;
      stage = "countdown";
    },
    get stage() {
      return stage;
    },
    get countdownLabel() {
      if (stage === "countdown") return String(3 - Math.floor(cdTime));
      if (
        stage === "racing" &&
        cdTime >= PAN_SECONDS &&
        cdTime < PAN_SECONDS + GO_SECONDS
      )
        return "Go!";
      return null;
    },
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
    if (stage === "countdown") {
      cdTime += dt;
      if (cdTime >= PAN_SECONDS) {
        stage = "racing";
        player.hold = false;
        cdTime = PAN_SECONDS;
        blendTime = 0;
      }
    } else if (stage === "racing" && cdTime >= PAN_SECONDS) {
      cdTime += dt;
    }
    player.update(dt, chase ? chase.distance / 9 : 1);
    if (stage === "racing" && !player.hold)
      sounds.update(player.time, player.phase, opts.at !== null);
    director.update(player.time, dt);
    let cam = director.camera;
    if (chase && pan) {
      if (stage === "countdown") {
        pan.advance(dt, chase.pose());
        cam = pan.camera;
      } else if (blendTime < BLEND_SECONDS) {
        blendTime += dt;
        blendCameras(
          blendCam,
          pan.camera,
          director.camera,
          blendTime / BLEND_SECONDS,
        );
        cam = blendCam;
      }
      player.hideNear(cam.position, NEAR_HIDE);
    }
    // The sun's shadow box follows your critter so nearby critters always cast.
    const f = player.focus;
    sun.target.position.set(f.x, f.y, f.z);
    sun.position.set(f.x + 6, f.y + 12, f.z + 8);
    renderer.render(scene, cam);
    handle.onFrame?.(now);
  });

  return handle;
}
