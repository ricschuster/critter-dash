import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { setMusicDip } from "../audio/music";
import type { FestivalId } from "../core/season";
import { racerFor } from "../core/simulation";
import type { RaceInput, RaceResult } from "../core/types";
import { isCalm } from "./calm";
import { blendCameras } from "./cameraBlend";
import type { CameraDirector } from "./cameraDirector";
import { kickAt } from "./cameraKick";
import { CRITTER_MID, releaseCritterArt } from "./critterModels";
import { createEffects } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { bestLane } from "./family";
import { createFlakes } from "./festival/flakes";
import { raceSnow } from "./festival/track";
import { SWING_AFTER, swingPose } from "./finishSwing";
import { releaseGadgetArt } from "./gadgetModels";
import { photoSpan, playRate } from "./photoFinish";
import { createQuality } from "./quality";
import {
  BLEND_PULL,
  type CameraPose,
  createRaceCamera,
  NEAR_HIDE,
  RACE_VFOV,
} from "./raceCamera";
import {
  buildRaceInput,
  type RaceOptions,
  reviewPlayers,
  yourLane,
} from "./raceOptions";
import { RacePlayer } from "./racePlayer";
import { createRaceSounds } from "./raceSounds";
import {
  createDrawReadout,
  overhead,
  trackFamily,
  trackOverhead,
  whereabouts,
} from "./readout";
import { createSideCamera, createStartCamera } from "./reviewCameras";
import {
  COUNT_SECONDS,
  COUNT_STEP,
  createStartFlyover,
  FLY_SECONDS,
} from "./startFlyover";
import { rainy, themeFor } from "./themes";
import { createTrackMeshes } from "./trackMeshes";
import { at, buildTrackPath } from "./trackPath";
import { createWeather } from "./weather";

/** Seconds the race camera takes over from the start shot at "Go!". */
const BLEND_SECONDS = 0.5;
/** Colours of the sparkles in the air at a gadget fest. */
const FEST = [0xff8fd0, 0xffd84a, 0x8fe8ff, 0xb8ff9a] as const;
/** Sparkles a second. */
const FEST_RATE = 26;
/** Seconds a race takes to be at full speed again after a pause. */
const RESUME_SECONDS = 0.6;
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
  /** The race under way goes on with another cheer dash from now on. */
  swapResult(result: RaceResult): void;
  /** Your critter, or the one of a lane, or all of the family reacts to a cheer. */
  perk(lane?: number): void;
  /** What is on screen now, to show until the next scene is there. */
  picture(): HTMLCanvasElement;
  /** Everything stands still, or gently gets going again. */
  setPaused(paused: boolean): void;
  readonly stage: SceneStage;
  /** The race clock in seconds (frozen at `at` for review shots). */
  readonly raceTime: number;
  /** "3", "2", "1", "Go!" or null when nothing should show. */
  readonly countdownLabel: string | null;
  /** True once every racer has finished and the short hold has passed. */
  readonly finished: boolean;
  dispose(): void;
}

/** A race of the game; without one the scene follows its URL options. */
export interface RaceSetup {
  /** The track, and the racers in lane order. */
  input: RaceInput;
  /** Runs everything this many times as fast; 1 is normal. */
  speed: number;
  /** Your lane; PLAYER_LANE when left out. */
  mine?: number;
  /** Family race: these lanes get a marker with a name. */
  players?: { lane: number; name: string; colour: string }[];
  /** The festival that runs: its arches, decor and snow. */
  festival?: FestivalId | null;
}

export function createScene(
  container: HTMLElement,
  opts: RaceOptions,
  setup?: RaceSetup,
): SceneHandle {
  const renderer = new WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);

  const input = setup?.input ?? buildRaceInput(opts, 0);
  const { track, rule, entries } = input;
  const path = buildTrackPath(track);

  const usual = themeFor(track, window.location.search);
  const theme = rule === "rain" ? rainy(usual) : usual;
  const scene = new Scene();
  const festival = (setup ? setup.festival : opts.festival) ?? null;
  const world = createTrackMeshes(path, track, theme, rule, festival);
  scene.add(world.group);
  const env = createEnvironment(scene, theme, {
    floorY: world.bottom - 15,
    cloudY: world.bottom - 4,
    zRange: [30, at(path.points, path.points.length - 1).z - 30],
    clouds: world.gapClouds,
    fog: opts.cam !== "side",
  });
  const effects = createEffects({ dust: theme.dust, clear: 4.5 });
  scene.add(effects.object);
  const weather = createWeather(rule, path);
  if (weather) scene.add(weather.object);
  const snow = rule === "rain" ? null : raceSnow(festival, theme.id);
  const flakes = snow && createFlakes(snow);
  if (flakes) scene.add(flakes.object);

  const mine = setup?.mine ?? yourLane(opts);
  const players = setup ? setup.players : reviewPlayers(opts);
  /** The lanes of a family race; empty without one. */
  const family = players?.map((p) => p.lane) ?? [];
  const player = new RacePlayer(path, entries, mine, opts.at, effects, players);
  player.equip(entries);
  scene.add(player.group);

  const race =
    opts.cam === "chase"
      ? createRaceCamera(
          path,
          () => player.focus,
          () => player.rival,
          () => (isCalm() ? 0 : player.pusher.value),
          family.length ? () => player.family : null,
          player.fieldSize,
        )
      : null;
  const sounds = createRaceSounds(mine, theme.id, family);
  let playing: RaceResult | null = null;
  /** The look at your critter after the line: since when, whom, and from where. */
  let swing: { t: number; lane: number; from: CameraPose } | null = null;
  /** In a family race it waits for all of the family, and goes to the best. */
  /** Whose finish it is: yours, or that of the best of the family. */
  const starOf = (result: RaceResult) =>
    family.length ? bestLane(result, family) : mine;
  const swingTo = (): number | null => {
    if (!playing || opts.at !== null || isCalm()) return null;
    const result = playing;
    const star = starOf(result);
    const last = Math.max(
      ...(family.length ? family : [mine]).map(
        (l) => racerFor(result, l).finishTime,
      ),
    );
    const from = Math.max(last + SWING_AFTER, photoSpan(result, star)?.to ?? 0);
    return player.time < from ? null : star;
  };
  const newRace = (result: RaceResult | null) => {
    playing = result;
    swing = null;
    player.setResult(result);
    race?.reset();
    sounds.reset(result);
  };
  const director: CameraDirector =
    race ??
    (opts.cam === "side" ? createSideCamera(path) : createStartCamera());

  const fly = race ? createStartFlyover(path.points) : null;
  const blendCam = new PerspectiveCamera(RACE_VFOV, 1, 0.1, 600);
  let stage: SceneStage = "waiting";
  /** Seconds since the tap; runs on past "Go!" until "Go!" has shown. */
  let cdTime = 0;
  let blendTime = BLEND_SECONDS;

  /** The camera of the last frame. */
  let shot: CameraDirector["camera"] | null = null;
  let paused = false;
  /** Real seconds since the last pause. */
  let going = RESUME_SECONDS;

  const quality = createQuality(renderer, env.sun, () => resize());
  const draws = createDrawReadout(renderer);
  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(w, h, false);
    director.resize(w, h);
    fly?.resize(w, h);
    blendCam.aspect = w / h;
    blendCam.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);
  // Overwritten by the first frame before anyone sees it.
  player.warmUp(() => {
    fly?.at(COUNT_SECONDS);
    renderer.render(scene, fly?.camera ?? director.camera);
  });
  // Behind the curtain: what only comes into view later would otherwise build
  // its shader in the middle of the race.
  renderer.compile(scene, director.camera);

  const handle: SceneHandle = {
    onFrame: null,
    setRace: (result) => {
      stage = "racing";
      newRace(result);
    },
    startCountdown: (result) => {
      newRace(result);
      player.hold = true;
      sounds.intro();
      cdTime = 0;
      blendTime = 0;
      stage = "countdown";
    },
    swapResult(result) {
      playing = result;
      player.swapResult(result);
      sounds.swap(result);
    },
    perk: (lane) => player.perk(lane),
    picture() {
      const { domElement: from } = renderer;
      const copy = document.createElement("canvas");
      copy.width = from.width;
      copy.height = from.height;
      // Drawn again first: the browser empties the canvas after each frame.
      if (shot) renderer.render(scene, shot);
      copy.getContext("2d")?.drawImage(from, 0, 0);
      return copy;
    },
    setPaused(on) {
      if (on === paused) return;
      paused = on;
      if (!on) going = 0;
      setMusicDip(on);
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
      sounds.stop();
      if (paused) setMusicDip(false);
      overhead.shown = false;
      whereabouts.clear();
      window.removeEventListener("resize", resize);
      effects.dispose();
      player.dispose();
      weather?.dispose();
      flakes?.dispose();
      world.dispose();
      env.dispose();
      releaseCritterArt();
      releaseGadgetArt();
      renderer.dispose();
      // Free the GL context now; the menu rebuilds the scene on each pick.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };

  const gaze = new Vector3();
  /** Low and close to the front of whoever is the hero of the finish. */
  const swingRound = (camera: PerspectiveCamera, dt: number) => {
    if (!swing) {
      const lane = swingTo();
      if (lane === null) return;
      const { x, y, z } = camera.position;
      const spot = player.spotOf(lane);
      camera.getWorldDirection(gaze);
      gaze.multiplyScalar(camera.position.distanceTo(spot)).add({ x, y, z });
      const aim = { aimX: gaze.x, aimY: gaze.y, aimZ: gaze.z };
      swing = { t: 0, lane, from: { x, y, z, ...aim } };
    }
    swing.t += dt;
    player.closeUp(swing.lane, swing.t);
    const spot = player.spotOf(swing.lane);
    const p = swingPose(
      swing.t,
      swing.from,
      spot,
      camera.aspect,
      player.sizeOf(swing.lane),
    );
    camera.position.set(p.x, p.y, p.z);
    camera.lookAt(p.aimX, p.aimY, p.aimZ);
  };

  const air = { x: 0, y: 0, z: 0 };
  let last = -1;
  renderer.setAnimationLoop((now: number) => {
    const real = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    if (paused) {
      last = -1;
      return;
    }
    going = Math.min(RESUME_SECONDS, going + real);
    const slow =
      playing && stage === "racing" && opts.at === null && !isCalm()
        ? playRate(playing, starOf(playing), player.time)
        : 1;
    const pace = 0.1 + 0.9 * (going / RESUME_SECONDS);
    const dt = real * (setup?.speed ?? 1) * slow * pace;
    last = now;
    quality.frame(now);
    if (stage === "countdown") {
      cdTime += dt;
      if (cdTime >= COUNT_SECONDS) {
        stage = "racing";
        player.hold = false;
        sounds.go();
        cdTime = COUNT_SECONDS;
        blendTime = 0;
      }
    } else if (stage === "racing" && cdTime >= COUNT_SECONDS) {
      cdTime += dt;
    }
    player.update(dt, race ? race.distance / 9 : 1);
    if (stage === "racing" && !player.hold)
      sounds.update(
        player.time,
        player.phase,
        real,
        opts.at !== null,
        player.pass,
      );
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
          BLEND_PULL,
        );
        cam = blendCam;
      } else {
        const kick = kickAt(
          isCalm() ? Number.POSITIVE_INFINITY : player.sinceBoost,
          player.boostPower,
        );
        race.camera.fov = RACE_VFOV + kick.fov;
        race.camera.translateX(kick.x);
        race.camera.translateY(kick.y);
        race.camera.updateProjectionMatrix();
        if (stage === "racing") swingRound(race.camera, dt);
      }
      player.hideNear(cam.position, NEAR_HIDE);
    }
    const f = player.focus;
    const somewhere = () => {
      air.x = f.x - 5 + (Math.random() * 2 - 1) * 9;
      air.y = f.y + 2 + Math.random() * 3;
      air.z = f.z - 5 + (Math.random() * 2 - 1) * 12;
      return air;
    };
    // Leaves, snow or fireflies in the air around your critter.
    if (theme.ambient)
      for (let i = 0; i < 2; i++) effects.trail(theme.ambient, somewhere(), dt);
    if (rule === "gadget-fest" && Math.random() < FEST_RATE * dt)
      effects.burst(
        "sparkle",
        somewhere(),
        1,
        FEST[Math.floor(Math.random() * FEST.length)],
      );
    weather?.update(dt, f);
    // Toward the camera, which looks down from behind.
    flakes?.update(dt, { x: f.x + 2, y: f.y + 4.5, z: f.z - 1 }, isCalm());
    effects.update(dt);
    world.update(dt, isCalm() ? 0 : player.glee);
    // Water, clouds, and the sun's shadow box, which follows your critter.
    env.update(dt, f);
    player.face(cam, renderer.domElement.clientHeight);
    shot = cam;
    draws.begin();
    renderer.render(scene, cam);
    draws.end(now);
    trackOverhead(player.headTop(gaze), cam);
    for (const lane of family) {
      gaze.copy(player.spotOf(lane));
      gaze.y += CRITTER_MID;
      trackFamily(lane, gaze, cam);
    }
    handle.onFrame?.(now);
  });

  return handle;
}
