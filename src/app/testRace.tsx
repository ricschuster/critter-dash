/**
 * The race slice's own test page: the old menu (`?test`) and the review
 * options (`?auto`, `?at`, `?results`, `?cam`, `?seed` and the setup ones).
 */
import { render } from "preact";
import { play, preloadEffects } from "../audio/effects";
import { unlock } from "../audio/mixer";
import { festivalOf } from "../core/season";
import { simulateRace } from "../core/simulation";
import type { RaceResult } from "../core/types";
import { Overlay, type RacePhase } from "../ui/Overlay";
import {
  buildRaceInput,
  parseRaceOptions,
  randomSeed,
  reviewPlayers,
  yourLane,
} from "../view/raceOptions";
import { createScene } from "../view/scene";
import { expose } from "./expose";
import { today } from "./today";

const app = document.getElementById("app");
const ui = document.getElementById("ui");
if (!app || !ui) throw new Error("missing mount points");

const params = new URLSearchParams(location.search);
const opts = {
  ...parseRaceOptions(params),
  festival: festivalOf(today())?.id ?? null,
};
/** Review hook, with `auto` only: jump straight to the results screen. */
const jumpToResults = opts.auto && params.has("results");
const showFps = params.has("fps");
const reviewCam = opts.cam !== "chase";
const players = reviewPlayers(opts);
preloadEffects();
let scene = createScene(app, opts);

let result: RaceResult | null = null;
let hudCb: (() => void) | null = null;
let fpsCb: ((fps: number) => void) | null = null;
let frames = 0;
let windowStart = performance.now();
let ready = false;
let phase: RacePhase = "menu";
let finishedAt = 0;
let count: string | null = null;
let seed: number = opts.seed ?? randomSeed();

/** How long the HUD final place shows before the results. */
const FINISH_HOLD_MS = 1500;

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
  expose({ ready, phase, screen: "test" });
  render(
    <Overlay
      showFps={showFps}
      subscribeFps={subscribeFps}
      hud={
        result && (phase === "racing" || phase === "finished")
          ? {
              result,
              mine: yourLane(opts),
              players,
              getTime: () => scene.raceTime,
              subscribe: subscribeHud,
            }
          : null
      }
      menu={
        phase === "menu" && !reviewCam
          ? {
              trackId: opts.trackId,
              critterId: opts.critterId,
              gadget: opts.gadget,
              onChange,
              onRace,
            }
          : null
      }
      results={
        phase === "results" && result
          ? { result, mine: yourLane(opts), seed, onAgain, onBack }
          : null
      }
      seed={reviewCam || phase === "menu" ? null : seed}
      count={count}
    />,
    ui as HTMLElement,
  );
}

function startRace() {
  result = simulateRace(buildRaceInput(opts, seed));
  // `at` freezes the race clock for review shots, so it skips the countdown.
  if (opts.at !== null) {
    scene.setRace(result);
    phase = jumpToResults ? "results" : "racing";
  } else if (jumpToResults) {
    scene.setRace(result);
    phase = "results";
  } else {
    scene.startCountdown(result);
    phase = "countdown";
  }
  publish();
}

/** Keep the URL in step with the menu so a reload keeps the setup. */
function syncUrl() {
  const p = new URLSearchParams(location.search);
  p.set("track", opts.trackId);
  p.set("critter", opts.critterId);
  p.set("gadget", opts.gadget ? "1" : "0");
  history.replaceState(null, "", `?${p.toString()}`);
}

/** Track and critter changes rebuild the scene; the page is never reloaded. */
function rebuildScene() {
  scene.dispose();
  for (const c of app?.querySelectorAll("canvas") ?? []) c.remove();
  scene = createScene(app as HTMLElement, opts);
  scene.onFrame = onFrame;
}

function onChange(change: {
  trackId?: string;
  critterId?: string;
  gadget?: boolean;
}) {
  const rebuild =
    (change.trackId !== undefined && change.trackId !== opts.trackId) ||
    (change.critterId !== undefined && change.critterId !== opts.critterId);
  Object.assign(opts, change);
  syncUrl();
  if (rebuild) rebuildScene();
  publish();
}

function onRace() {
  unlock();
  startRace();
}

function onAgain() {
  unlock();
  seed = randomSeed();
  startRace();
}

function onBack() {
  seed = opts.seed ?? randomSeed();
  result = null;
  scene.setRace(null);
  phase = "menu";
  publish();
}

function onFrame(now: number) {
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
    if (label !== null && label !== "Go!") play("count");
    publish();
  }
  if (phase === "racing" && scene.finished) {
    phase = "finished";
    finishedAt = now;
    publish();
  }
  // Let the final "1st!" bounce show before the results come up.
  if (phase === "finished" && now - finishedAt > FINISH_HOLD_MS) {
    phase = "results";
    publish();
  }
  hudCb?.();
  frames++;
  if (now - windowStart >= 500) {
    fpsCb?.(Math.round((frames * 1000) / (now - windowStart)));
    frames = 0;
    windowStart = now;
  }
}
scene.onFrame = onFrame;

if (opts.auto && !reviewCam) startRace();
else publish();
