import { render } from "preact";
import { simulateRace } from "./core/simulation";
import type { RaceResult } from "./core/types";
import { Overlay, type RacePhase } from "./ui/Overlay";
import {
  buildRaceInput,
  parseRaceOptions,
  randomSeed,
  yourLane,
} from "./view/raceOptions";
import { createScene } from "./view/scene";
import { beep, unlock } from "./view/sound";

declare global {
  interface Window {
    __critterDash?: { ready: boolean; phase: RacePhase };
  }
}

const app = document.getElementById("app");
const ui = document.getElementById("ui");
if (!app || !ui) throw new Error("missing mount points");

const params = new URLSearchParams(location.search);
const opts = parseRaceOptions(params);
const showFps = params.has("fps");
const reviewCam = opts.cam !== "chase";
const scene = createScene(app, opts);

let result: RaceResult | null = null;
let hudCb: (() => void) | null = null;
let fpsCb: ((fps: number) => void) | null = null;
let frames = 0;
let windowStart = performance.now();
let ready = false;
let phase: RacePhase = "waiting";
let count: string | null = null;
let seed: number = opts.seed ?? randomSeed();

const subscribeFps = (cb: (fps: number) => void) => {
  fpsCb = cb;
};

const subscribeHud = (cb: () => void) => {
  hudCb = cb;
  return () => {
    if (hudCb === cb) hudCb = null;
  };
};

function publish() {
  window.__critterDash = { ready, phase };
  render(
    <Overlay
      showFps={showFps}
      subscribeFps={subscribeFps}
      hud={
        result && (phase === "racing" || phase === "finished")
          ? {
              result,
              mine: yourLane(opts),
              getTime: () => scene.raceTime,
              subscribe: subscribeHud,
            }
          : null
      }
      phase={phase}
      seed={reviewCam ? null : seed}
      count={count}
      tappable={!reviewCam}
      onTap={onTap}
    />,
    ui as HTMLElement,
  );
}

function startRace() {
  result = simulateRace(buildRaceInput(opts, seed));
  // `at` freezes the race clock for review shots, so it skips the countdown.
  if (opts.at !== null) {
    scene.setRace(result);
    phase = "racing";
  } else {
    scene.startCountdown(result);
    phase = "countdown";
  }
  publish();
}

function onTap() {
  unlock();
  if (phase === "racing" || phase === "countdown") return;
  if (phase === "finished") seed = randomSeed();
  startRace();
}

scene.onFrame = (now) => {
  if (!ready) {
    ready = true;
    publish();
  }
  if (phase === "countdown" && scene.stage === "racing") {
    phase = "racing";
    publish();
  }
  const label = scene.countdownLabel;
  if (label !== count) {
    count = label;
    if (label !== null) beep(label === "Go!");
    publish();
  }
  if (phase === "racing" && scene.finished) {
    phase = "finished";
    publish();
  }
  hudCb?.();
  frames++;
  if (now - windowStart >= 500) {
    fpsCb?.(Math.round((frames * 1000) / (now - windowStart)));
    frames = 0;
    windowStart = now;
  }
};

if (opts.auto && !reviewCam) startRace();
else publish();
