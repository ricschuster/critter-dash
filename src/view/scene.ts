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
import { createRaceCamera, NEAR_HIDE, RACE_VFOV } from "./raceCamera";
import {
  type RaceOptions,
  raceCritters,
  trackFor,
  yourLane,
} from "./raceOptions";
import { RacePlayer } from "./racePlayer";
import { createRaceSounds } from "./raceSounds";
import { createSideCamera, createStartCamera } from "./reviewCameras";
import {
  COUNT_SECONDS,
  COUNT_STEP,
  createStartFlyover,
  FLY_SECONDS,
} from "./startFlyover";
import { createTrackMeshes } from "./trackMeshes";
import { at, buildTrackPath } from "./trackPath";

/** Seconds the race camera takes over from the start shot at "Go!". */
const BLEND_SECONDS = 0.5;
/** Seconds "Go!" stays on screen after the race clock starts. */
export const GO_SECONDS = COUNT_STEP;

export type SceneStage = "waiting" | "countdown" | "racing";

export interface SceneHandle {
  /** Called every frame with a timestamp in ms. */
  onFrame: ((nowMs: number) => void) | null;
  /** Start playing a race (null puts everyone back at the start). */
  setRace(result: RaceResult | null): void;
  /** Run the fly-over and countdown, then the race clock starts. */
  startCountdown(result: RaceResult): void;
  readonly stage: SceneStage;
  /** The race clock in seconds (frozen at `at` for review shots). */
  readonly raceTime: number;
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
  if (opts.cam !== "side") scene.fog = new Fog(sky, 100, 420);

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

  const player = new RacePlayer(
    path,
    raceCritters(opts.critterId),
    yourLane(opts),
    opts.at,
  );
  scene.add(player.group);

  const race =
    opts.cam === "chase" ? createRaceCamera(path, () => player.focus) : null;
  const sounds = createRaceSounds(yourLane(opts));
  const newRace = (result: RaceResult | null) => {
    player.setResult(result);
    race?.reset();
    sounds.reset(result);
  };
  const director: CameraDirector =
    race ??
    (opts.cam === "side" ? createSideCamera(path) : createStartCamera());

  const fly = race
    ? createStartFlyover(at(path.points, path.points.length - 1).z)
    : null;
  const blendCam = new PerspectiveCamera(RACE_VFOV, 1, 0.1, 600);
  let stage: SceneStage = "waiting";
  /** Seconds since the tap; runs on past "Go!" until "Go!" has shown. */
  let cdTime = 0;
  let blendTime = BLEND_SECONDS;

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    director.resize(w, h);
    fly?.resize(w, h);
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
      cdTime = 0;
      blendTime = 0;
      stage = "countdown";
    },
    get stage() {
      return stage;
    },
    get raceTime() {
      return player.time;
    },
    get countdownLabel() {
      if (stage === "countdown" && cdTime >= FLY_SECONDS)
        return String(3 - Math.floor((cdTime - FLY_SECONDS) / COUNT_STEP));
      if (
        stage === "racing" &&
        cdTime >= COUNT_SECONDS &&
        cdTime < COUNT_SECONDS + GO_SECONDS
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
      // Free the GL context now; the menu rebuilds the scene on each pick.
      renderer.forceContextLoss();
    },
  };

  let last = -1;
  renderer.setAnimationLoop((now: number) => {
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    if (stage === "countdown") {
      cdTime += dt;
      if (cdTime >= COUNT_SECONDS) {
        stage = "racing";
        player.hold = false;
        cdTime = COUNT_SECONDS;
        blendTime = 0;
      }
    } else if (stage === "racing" && cdTime >= COUNT_SECONDS) {
      cdTime += dt;
    }
    player.update(dt, race ? race.distance / 9 : 1);
    if (stage === "racing" && !player.hold)
      sounds.update(player.time, player.phase, opts.at !== null);
    director.update(player.time, dt);
    let cam = director.camera;
    if (race && fly) {
      if (stage === "countdown") {
        fly.at(cdTime);
        cam = fly.camera;
      } else if (blendTime < BLEND_SECONDS) {
        blendTime += dt;
        fly.at(COUNT_SECONDS);
        blendCameras(
          blendCam,
          fly.camera,
          race.camera,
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
