/**
 * One training run in 3D: the shared base of the four mini-games
 * (docs/design/05_training_mini_games.md). It steps the core rules, draws the
 * state and passes events on; the HUD and the rewards are the caller's.
 */
import {
  Color,
  type Fog,
  Group,
  PointLight,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { acornSemitones, play as sound } from "../audio/effects";
import { createStepper } from "../audio/movement";
import { setMusicDip } from "../audio/music";
import {
  CRITTER_LIMIT,
  createRun,
  FIXED_DT,
  heightAt,
  LEAP_LENGTH,
  type Lesson,
  LINE_MARKS,
  RUN_SPEED,
  type RunEvent,
  type RunState,
  type SpecialRun,
  type Stars,
  steerRun,
  stepRun,
  TWIST_KINDS,
  type TwistKind,
  tapTo,
} from "../core/training";
import { createPlayer, type PlayerKind } from "../core/training/players";
import type { Critter, Terrain, ThemeId } from "../core/types";
import { isCalm } from "./calm";
import { createCritterModel, releaseCritterArt } from "./critterModels";
import { createEffects } from "./effects";
import { createEnvironment, setupRenderer } from "./environment";
import { createQuality } from "./quality";
import { createTrainingCamera } from "./training/camera";
import { createCrowd } from "./training/crowd";
import { createFriend } from "./training/friend";
import { createSteering } from "./training/input";
import { createMagnetRing } from "./training/magnetRing";
import { createObstacles } from "./training/obstacles";
import { createOwnRing } from "./training/ownRing";
import { createPickups } from "./training/pickups";
import { createSetting } from "./training/settings";
import { createTwists } from "./training/twists";
import { worldLook } from "./training/worlds";

/** Seconds each of "3", "2", "1" and "Go!" shows. */
const COUNT_STEP = 0.5;
/** Over two a second, so well under the events and the tune. */
const ACORN_GAIN = 0.55;
/** Metres ahead of the critter that a tap can point at. */
const TAP_AHEAD = 24;
/** After the line: metres and seconds of slowing down, then the panel. */
const COAST = 9;
const COAST_SECONDS = 1.6;
const DONE_SECONDS = 2.1;
/** Seconds of squash after a leap. */
const LAND_SECONDS = 0.32;
/** The four rings of a row climb a chord; the calls for a line do too. */
const RING_NOTES = [0, 4, 7, 12];
const LINE_NOTES = [0, 4, 7];
/** Seconds for the critter to turn to the camera. */
const TURN_SECONDS = 0.45;

export type CountLabel = "3" | "2" | "1" | "Go!";

export type TrainingEvent =
  | { type: "count"; label: CountLabel | null }
  /** An acorn (1) or golden acorn (5) at a place on the screen, in pixels. */
  | { type: "collect"; worth: number; points: number; x: number; y: number }
  | { type: "star"; star: Stars }
  | { type: "steered" }
  /** An unbroken line of acorns: 1, 2 or 3 for 10, 20 or 30 of them. */
  | { type: "line"; level: number }
  /** A ring at a place on the screen, in pixels; `chain` is its place in a row. */
  | { type: "ring"; chain: number; worth: number; x: number; y: number }
  /** Used a twist of this terrain, or saw a ball go by. */
  | { type: "twist"; twist: Lesson }
  /** For whoever wants to make them felt: a soft bump, a golden acorn. */
  | { type: "bump" }
  | { type: "golden" }
  /** Crossed the line: the run counts from here. */
  | { type: "finish"; stars: Stars };

export interface TrainingOptions {
  terrain: Terrain;
  critter: Critter;
  seed: number;
  onEvent(event: TrainingEvent): void;
  /** The critter has cheered; time for the end panel. */
  onDone(stars: Stars): void;
  /** Runs the clock this many times as fast; 1 is normal. */
  speed?: number;
  /** How far training has grown: the highest open cup, from 0. */
  level?: number;
  /** Whose world it looks like; the meadow when left out. */
  world?: ThemeId;
  special?: SpecialRun | null;
  /** Runs ahead in a chase. */
  friend?: Critter | null;
  /** A twist that is new to the player: show it at its simplest. */
  lesson?: Lesson | null;
  /** A simulated player steers, for tests and review. */
  bot?: PlayerKind;
}

export interface TrainingScene {
  /** Stops the clock, or counts down again and goes on. */
  setPaused(paused: boolean): void;
  readonly run: Readonly<RunState>;
  /** Draw calls of the last frame, shadows included. */
  readonly drawCalls: number;
  dispose(): void;
}

export function createTrainingScene(
  container: HTMLElement,
  opts: TrainingOptions,
): TrainingScene {
  const { onEvent } = opts;
  const speedUp = opts.speed ?? 1;
  const renderer = new WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  setupRenderer(renderer);
  container.appendChild(renderer.domElement);

  const { level = 0, special = null, lesson = null } = opts;
  const run = createRun(opts.seed, opts.terrain, { level, special, lesson });
  const { length, magnet } = run.course;
  const bot = opts.bot ? createPlayer(opts.bot, opts.seed) : null;
  const look = worldLook(opts.world ?? "meadow", special);
  const setting = createSetting(opts.terrain, run.course, look);
  const { path, work, theme } = setting;

  const scene = new Scene();
  scene.add(work.group);
  const env = createEnvironment(scene, theme, setting.environment);
  const fog = scene.fog as Fog | null;
  const farFog = new Color(setting.fog ?? theme.sky.horizon);
  const nearFog = new Color(theme.sky.horizon);
  const obstacles = createObstacles(
    work,
    setting.obstacles,
    run.course.obstacles,
  );
  const twists = createTwists(work, run.course, opts.terrain, look, lesson);
  const pickups = createPickups(work.group, path, setting.pickup, run);
  const crowd = createCrowd(work, length);
  const footfall = createStepper(theme.id);
  const effects = createEffects({ dust: theme.dust });
  const ring = createMagnetRing();
  const own = createOwnRing();
  scene.add(effects.object, ring.object, own.object);

  const model = createCritterModel(opts.critter);
  const body = new Group();
  body.add(model.root);
  scene.add(body);
  const friend =
    special === "chase" && opts.friend
      ? createFriend(scene, path, run, opts.friend, setting.phase)
      : null;
  // A warm lantern goes with the critter on a night run.
  const lantern =
    special === "night" ? new PointLight(0xffd9a0, 46, 30, 1.4) : null;
  if (lantern) scene.add(lantern);

  const cam = createTrainingCamera(
    path,
    length,
    setting.cameraHeight,
    run.course.speed / RUN_SPEED,
  );
  const quality = createQuality(renderer, env.sun, () => resize());
  let width = 1;
  let height = 1;
  const resize = () => {
    width = container.clientWidth || window.innerWidth;
    height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(width, height, false);
    cam.resize(width, height);
  };
  resize();
  window.addEventListener("resize", resize);
  const steering = createSteering(
    container,
    {
      placeAt: (px, py) => placeAt(px, py),
      tapTo: (place) => tapTo(run, place),
      goal: () => run.targetX,
    },
    () => onEvent({ type: "steered" }),
  );

  let stage: "count" | "run" | "over" = "count";
  let paused = false;
  let label: CountLabel | null = null;
  /** Seconds into the countdown; "Go!" shows on for a moment after it. */
  let count = 0;
  /** Seconds since the finish line. */
  let over = 0;
  let stars: Stars = 1;
  let done = false;
  let time = 0;
  let owed = 0;
  let drawCalls = 0;
  /** The critter as drawn: eased a little, so steps never show. */
  let x = 0;
  let sideways = 0;
  let cheered = false;
  /** Metres off the ground in a leap, and seconds since the last landing. */
  let high = 0;
  let landed = LAND_SECONDS;
  const met = new Set<Lesson>();
  const focus = { x: 0, d: 0, time: 0 };
  const at = new Vector3();
  const feet = new Vector3();
  const lean = new Quaternion();
  const AXIS = {
    x: new Vector3(1, 0, 0),
    y: new Vector3(0, 1, 0),
    z: new Vector3(0, 0, 1),
  };

  const show = (next: CountLabel | null) => {
    if (next === label) return;
    label = next;
    if (next) sound(next === "Go!" ? "go" : "count");
    onEvent({ type: "count", label: next });
  };

  /** Where a place on the course is on the screen, in pixels. */
  const toScreen = (px: number, d: number) => {
    path.place(at, px, d, setting.pickup.h + high).project(cam.camera);
    return { x: ((at.x + 1) / 2) * width, y: ((1 - at.y) / 2) * height };
  };

  /**
   * The other way round: metres from the middle of the trail, at the height of
   * the acorns, so that a finger on an acorn means that acorn.
   */
  const placeAt = (clientX: number, clientY: number) => {
    const box = container.getBoundingClientRect();
    const spot = (px: number, ahead: number) => {
      path.place(at, px, focus.d + ahead, setting.pickup.h).project(cam.camera);
      return {
        x: box.left + ((at.x + 1) / 2) * box.width,
        y: box.top + ((1 - at.y) / 2) * box.height,
      };
    };
    // The nearest row that is as high on the screen as the finger, or higher.
    let ahead = 0;
    while (ahead < TAP_AHEAD && spot(0, ahead).y > clientY) ahead += 0.5;
    const left = spot(-CRITTER_LIMIT, ahead).x;
    const right = spot(CRITTER_LIMIT, ahead).x;
    const share = (clientX - left) / (right - left);
    return (Math.min(1, Math.max(0, share)) * 2 - 1) * CRITTER_LIMIT;
  };

  const meet = (kind: TwistKind) => {
    const { own } = TWIST_KINDS[opts.terrain];
    const twist = own === kind ? "own" : "borrowed";
    if (met.has(twist)) return;
    met.add(twist);
    onEvent({ type: "twist", twist });
  };

  const play = (e: RunEvent) => {
    twists.play(e);
    switch (e.type) {
      case "acorn":
      case "golden": {
        const golden = e.type === "golden";
        if (golden) sound("golden");
        else
          sound("acorn", {
            semitones: acornSemitones(e.streak),
            gain: ACORN_GAIN,
          });
        path.place(at, x, focus.d - 0.3, setting.pickup.h + high);
        effects.burst("sparkle", at, golden ? 26 : 5);
        onEvent({
          type: "collect",
          worth: golden ? 5 : 1,
          points: run.points,
          ...toScreen(x, focus.d),
        });
        if (golden) onEvent({ type: "golden" });
        break;
      }
      case "line": {
        const level = LINE_MARKS.findIndex((mark) => mark === e.count) + 1;
        sound("lead", { semitones: LINE_NOTES[level - 1] ?? 0, gain: 0.8 });
        onEvent({ type: "line", level });
        break;
      }
      case "leap":
        sound("whoosh", { semitones: 3 });
        path.place(at, x, focus.d, 0.3);
        if (opts.terrain === "swim") {
          sound("splash");
          effects.burst("splash", at, 26);
        } else effects.burst("dust", at, 14, 0xffffff);
        meet("pads");
        break;
      case "land":
        landed = 0;
        path.place(at, x, focus.d, 0.2);
        if (opts.terrain === "swim") {
          sound("splash");
          effects.burst("splash", at, 24);
        } else {
          sound("step-soft", { gain: 1.6 });
          effects.burst("dust", at, 16);
        }
        break;
      case "current":
        sound("whoosh");
        path.place(at, x, focus.d, 0.2);
        if (opts.terrain === "swim") {
          sound("splash", { gain: 0.8 });
          model.react("slide");
          effects.burst("splash", at, 18);
        } else effects.burst("dust", at, 14, 0xffffff);
        meet("currents");
        break;
      case "coneWarning":
        sound("box-shake");
        break;
      case "coneRolls":
        break;
      case "conePast":
        meet("cones");
        break;
      case "ring":
        sound("golden", {
          semitones: RING_NOTES[e.chain - 1] ?? 0,
          gain: 0.55,
        });
        if (e.full) {
          sound("whoosh", { semitones: 2 });
          model.react("barrel");
        }
        path.place(at, e.x, e.distance, setting.pickup.h);
        effects.burst("sparkle", at, 8 + e.chain * 4);
        onEvent({
          type: "collect",
          worth: e.worth,
          points: run.points,
          ...toScreen(e.x, e.distance),
        });
        onEvent({
          type: "ring",
          chain: e.chain,
          worth: e.worth,
          ...toScreen(e.x, e.distance),
        });
        meet("rings");
        break;
      case "magnetStart":
        sound("magnet");
        path.place(at, x, focus.d, setting.pickup.h);
        effects.burst("sparkle", at, 18, 0xff5a6e);
        break;
      case "magnetEnd":
        break;
      case "bump": {
        sound("boing");
        if (opts.terrain === "swim") sound("splash");
        model.react("stumble");
        obstacles.bump(e.distance, e.x);
        // A pinecone sheds the same leaves as a branch.
        const { puff } = setting.obstacles[e.kind === "cone" ? "log" : e.kind];
        path.place(at, e.x, e.distance, 0.8);
        effects.burst(puff.kind, at, undefined, puff.colour);
        onEvent({ type: "bump" });
        break;
      }
      case "starReached":
        sound(`star-${e.star}`);
        onEvent({ type: "star", star: e.star });
        break;
      case "finish":
        stage = "over";
        stars = e.stars;
        sound("cheer");
        path.place(at, 0, length + 1, 3);
        effects.burst("confetti", at);
        onEvent({ type: "finish", stars: e.stars });
        break;
    }
  };

  const step = (dt: number) => {
    if (stage === "over") return;
    if (stage === "count") {
      count += dt;
      if (!bot) steerRun(run, steering.take(dt), dt);
      if (count < COUNT_STEP * 3) {
        show(String(3 - Math.floor(count / COUNT_STEP)) as CountLabel);
        return;
      }
      stage = "run";
      if (opts.terrain === "fly" && run.distance === 0) sound("whoosh");
      show("Go!");
      return;
    }
    if (label) {
      count += dt;
      if (count >= COUNT_STEP * 4) show(null);
    }
    if (bot) {
      // The bot expects to be asked before every fixed step.
      owed += dt;
      while (owed >= FIXED_DT && !run.finished) {
        owed -= FIXED_DT;
        for (const e of stepRun(run, bot(run), FIXED_DT)) play(e);
      }
    } else for (const e of stepRun(run, steering.take(dt), dt)) play(e);
  };

  const draw = (dt: number, real: number) => {
    time += dt;
    let d = run.distance + run.speed * (bot ? owed : run.pending);
    let speed = stage === "run" ? run.speed : 0;
    let turned = 0;
    if (stage === "over") {
      over += dt;
      const t = Math.min(1, over / COAST_SECONDS);
      d = length + COAST * (1 - (1 - t) ** 2);
      speed = ((2 * COAST) / COAST_SECONDS) * (1 - t);
      turned = Math.min(
        1,
        Math.max(0, (over - COAST_SECONDS + 0.4) / TURN_SECONDS),
      );
      if (turned > 0.6 && !cheered) {
        cheered = true;
        model.react("celebrate");
        path.place(at, x, d, 2.6);
        effects.burst("confetti", at);
      }
    }
    const before = x;
    const goal = stage === "over" ? run.x * Math.max(0, 1 - over) : run.x;
    x += (goal - x) * (1 - Math.exp(-dt * 50));
    const rate = dt > 0 ? (x - before) / dt : 0;
    sideways += (rate - sideways) * (1 - Math.exp(-dt * 13));

    focus.x = x;
    focus.d = d;
    focus.time = time;
    high = heightAt(run, d);
    path.place(body.position, x, d, high);
    path.turn(body.quaternion, d);
    const s = Math.min(1, Math.max(-1, sideways / 11));
    body.quaternion
      .multiply(lean.setFromAxisAngle(AXIS.y, -s * 0.42 + turned * Math.PI))
      .multiply(lean.setFromAxisAngle(AXIS.z, -s * 0.34));
    const waiting = stage === "count" && run.distance === 0;
    const leaping =
      run.leapFrom === null ? 0 : (d - run.leapFrom) / LEAP_LENGTH;
    // Up in the air it spreads its limbs, long and thin, and lands in a squash.
    const long = 1 + 0.16 * Math.sin(Math.PI * leaping);
    landed = Math.min(LAND_SECONDS, landed + dt);
    const flat = 1 - 0.3 * Math.sin((Math.PI * landed) / LAND_SECONDS);
    body.scale.set(1 / Math.sqrt(flat * long), flat, long / Math.sqrt(flat));
    const phase = high > 0 ? "glide" : setting.phase(d, waiting);
    // A climber waiting for "Go!" holds on almost still.
    const pace = stage === "count" && phase === "climbUp" ? 0.2 : 1;
    model.update(dt * pace, phase, high > 0 ? 0.55 - 1.1 * leaping : 0, speed);
    if (stage === "run" && high === 0) footfall(real, phase, speed);

    if (speed > 1 && high === 0) {
      path.place(feet, x, d - 0.75, 0.2);
      setting.trail(effects, feet, dt);
      if (phase === "run" && Math.abs(sideways) > 5)
        effects.trail("dust", feet, dt * 2);
      if (run.current >= 0)
        effects.trail(
          opts.terrain === "swim" ? "splash" : "sparkle",
          feet,
          dt * 1.6,
        );
      if (special === "rush") effects.trail("sparkle", feet, dt * 2);
    }
    // Leaves, snow or sparkles in the air.
    if (theme.ambient && !isCalm()) {
      path.place(
        at,
        (Math.random() * 2 - 1) * 8,
        d + Math.random() * 20,
        2 + Math.random() * 4,
      );
      effects.trail(theme.ambient, at, dt * 2);
    }
    // Low in front at the end, to light the happy face.
    if (lantern) {
      const low = Math.min(1, over);
      path.place(lantern.position, x * 0.8, d - 1 - low * 3.5, 5.5 - low * 2);
    }
    friend?.update(run, d, dt, over);
    pickups.update(
      run,
      time,
      cam.camera.quaternion,
      friend?.distance ?? Number.POSITIVE_INFINITY,
    );
    obstacles.update(dt, time);
    twists.update(run, dt, time, cam.camera.quaternion);
    setting.update(dt, focus);
    crowd.update(time, over > 0);
    ring.update(over > 0 ? 0 : run.magnetLeft / magnet, time);
    // The magnet's ring takes the place of its own.
    own.update(ring.object.visible ? 0 : Math.max(0, 1 - over * 2));
    for (const { object } of [ring, own]) {
      if (!object.visible) continue;
      path.place(object.position, x, d, 0.25);
      path.turn(object.quaternion, d);
    }
    effects.update(dt);
    env.update(dt, body.position);
    // High up the fog is sky blue; near the end it turns to the horizon's.
    fog?.color.lerpColors(
      farFog,
      nearFog,
      Math.min(1, Math.max(0, (d - length + 25) / 25)),
    );
    cam.update(dt, x, d, speed, over, high);
    renderer.render(scene, cam.camera);
    drawCalls = renderer.info.render.calls;
  };

  let last = -1;
  // Behind the curtain: no shader is left to build in the middle of the run.
  renderer.compile(scene, cam.camera);

  renderer.setAnimationLoop((now: number) => {
    const real = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    if (paused) return;
    quality.frame(now);
    const dt = real * speedUp;
    step(dt);
    draw(dt, real);
    if (over > DONE_SECONDS && !done) {
      done = true;
      opts.onDone(stars);
    }
  });

  return {
    run,
    get drawCalls() {
      return drawCalls;
    },
    setPaused(on) {
      if (on === paused) return;
      paused = on;
      setMusicDip(on);
      last = -1;
      // Whatever the thumb did meanwhile is forgotten.
      steering.take(0);
      if (!on && stage === "run") {
        stage = "count";
        count = 0;
      }
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      setMusicDip(false);
      steering.dispose();
      pickups.dispose();
      ring.dispose();
      own.dispose();
      effects.dispose();
      work.dispose();
      env.dispose();
      releaseCritterArt();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
