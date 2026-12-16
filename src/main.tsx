import { render } from "preact";
import { simulateRace } from "./core/simulation";
import { Overlay, type RacePhase } from "./ui/Overlay";
import {
  buildRaceInput,
  parseRaceOptions,
  randomSeed,
} from "./view/raceOptions";
import { createScene } from "./view/scene";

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

let fpsCb: ((fps: number) => void) | null = null;
let frames = 0;
let windowStart = performance.now();
let ready = false;
let phase: RacePhase = "waiting";
let seed: number = opts.seed ?? randomSeed();

const subscribeFps = (cb: (fps: number) => void) => {
  fpsCb = cb;
};

function publish() {
  window.__critterDash = { ready, phase };
  render(
    <Overlay
      showFps={showFps}
      subscribeFps={subscribeFps}
      phase={phase}
      seed={reviewCam ? null : seed}
      tappable={!reviewCam}
      onTap={onTap}
    />,
    ui as HTMLElement,
  );
}

function startRace() {
  scene.setRace(simulateRace(buildRaceInput(opts, seed)));
  phase = "racing";
  publish();
}

function onTap() {
  if (phase === "racing") return;
  if (phase === "finished") seed = randomSeed();
  startRace();
}

scene.onFrame = (now) => {
  if (!ready) {
    ready = true;
    publish();
  }
  if (phase === "racing" && scene.finished) {
    phase = "finished";
    publish();
  }
  frames++;
  if (now - windowStart >= 500) {
    fpsCb?.(Math.round((frames * 1000) / (now - windowStart)));
    frames = 0;
    windowStart = now;
  }
};

if (opts.auto && !reviewCam) startRace();
else publish();
