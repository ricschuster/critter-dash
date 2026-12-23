/**
 * The load screen's progress and its end. The screen itself is in index.html,
 * so that it shows before any script. Nothing here may import the game.
 */
import { isCalm } from "../view/calm";
import { holdExposed } from "./expose";

/** So that it does not flash by. */
const MIN_MS = 1500;
/** Then the game opens, whatever is still missing. */
export const MAX_MS = 8000;
const FADE_MS = 300;
const TICK_MS = 50;

export interface Steps {
  /** The game's code has run. */
  code: boolean;
  facesDrawn: number;
  /** Null until the faces to draw are known. */
  faces: number | null;
  /** The first screen is ready to be seen. */
  screen: boolean;
}

/** How much of the work is done, from 0 to 1. */
export function workDone({ code, facesDrawn, faces, screen }: Steps): number {
  const drawn =
    faces === null ? 0 : faces === 0 ? 1 : Math.min(1, facesDrawn / faces);
  return (code ? 0.3 : 0) + 0.4 * drawn + (screen ? 0.3 : 0);
}

export const minTime = (speed: number): number => MIN_MS / speed;

/** The bar never runs ahead of the work or of the time, and never goes back. */
export function barAt(
  before: number,
  done: number,
  elapsed: number,
  min: number,
): number {
  if (elapsed >= MAX_MS) return 1;
  return Math.max(before, Math.min(done, elapsed / min));
}

export function isOver(done: number, elapsed: number, min: number): boolean {
  return elapsed >= MAX_MS || (done >= 1 && elapsed >= min);
}

const steps: Steps = {
  code: false,
  facesDrawn: 0,
  faces: null,
  screen: false,
};
let running = false;

export const isLoading = (): boolean => running;

/** The faces are about to be drawn: this many of them. */
export function codeLoaded(faces: number): void {
  steps.code = true;
  steps.faces = faces;
}

export function faceDrawn(): void {
  steps.facesDrawn++;
}

export function screenReady(): void {
  steps.screen = true;
}

/** Takes the screen away and opens the game below to taps and tests. */
function remove(): void {
  document.getElementById("loading")?.remove();
  document.getElementById("ui")?.removeAttribute("inert");
}

export const skipLoading = remove;

export function startLoading(speed: number): void {
  const screen = document.getElementById("loading");
  const bar = screen?.querySelector('[role="progressbar"]');
  const fill = bar?.querySelector("i");
  if (!screen || !bar || !fill) {
    remove();
    return;
  }
  running = true;
  const release = holdExposed();
  const [painted] = performance.getEntriesByName("first-contentful-paint");
  const start = painted?.startTime ?? performance.now();
  const min = minTime(speed);
  let shown = 0;
  const end = () => {
    remove();
    release();
    // Start-time measurements read this (docs/android.md).
    performance.mark("critter-dash-ready");
  };
  // A timer, not frames: a hidden page draws none, and must still get through.
  const timer = setInterval(() => {
    const done = workDone(steps);
    const elapsed = performance.now() - start;
    shown = barAt(shown, done, elapsed, min);
    fill.style.transform = `translateX(${(shown - 1) * 100}%)`;
    bar.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
    if (!isOver(done, elapsed, min)) return;
    clearInterval(timer);
    running = false;
    if (isCalm() || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return end();
    screen.classList.add("gone");
    setTimeout(end, FADE_MS);
  }, TICK_MS);
}
