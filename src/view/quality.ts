/**
 * Adaptive picture quality for any scene: when frames stay slow, draw fewer
 * pixels, then smaller shadows. It only ever steps down, so it cannot flap,
 * and later scenes start where the last one ended.
 */
import type { DirectionalLight, WebGLRenderer } from "three";

/** Frames slower than this on average are too slow (ms). */
export const SLOW_FRAME = 22;
/** How long the average must stay slow before a step (ms). */
export const SLOW_SPAN = 2000;
/** Rest after a step or a pause, while the new size settles (ms). */
export const SETTLE = 500;
/** A gap this long is a pause or a loading hitch, not a slow frame (ms). */
const PAUSE = 1000;

export const MAX_PIXEL_RATIO = 2;

export interface QualityStep {
  pixelRatio: number;
  shadowMap: number;
}

/** Best first: pixel ratio down to 1, then the shadow map size. */
export function qualitySteps(
  deviceRatio: number,
  shadowMap: number,
): QualityStep[] {
  const top = Math.min(deviceRatio, MAX_PIXEL_RATIO);
  const ratios = [top, ...[1.5, 1.25, 1].filter((r) => r < top)];
  const low = ratios[ratios.length - 1] as number;
  const maps = [1024, 512].filter((s) => s < shadowMap);
  return [
    ...ratios.map((pixelRatio) => ({ pixelRatio, shadowMap })),
    ...maps.map((s) => ({ pixelRatio: low, shadowMap: s })),
  ];
}

export interface QualityMeter {
  readonly level: number;
  /** Feed each frame's length; true when the level just went down a step. */
  sample(frameMs: number): boolean;
}

/** `steps` is how many levels there are; `level` 0 is the best. */
export function createQualityMeter(steps: number, start = 0): QualityMeter {
  let level = Math.max(0, Math.min(start, steps - 1));
  let rest = SETTLE;
  let time = 0;
  let frames = 0;
  const restart = (wait: number) => {
    rest = wait;
    time = 0;
    frames = 0;
  };
  return {
    get level() {
      return level;
    },
    sample(ms) {
      if (level >= steps - 1 || ms <= 0) return false;
      if (ms > PAUSE) {
        restart(SETTLE);
        return false;
      }
      if (rest > 0) {
        rest -= ms;
        return false;
      }
      time += ms;
      frames++;
      if (time < SLOW_SPAN) return false;
      const slow = time / frames > SLOW_FRAME;
      restart(slow ? SETTLE : 0);
      if (slow) level++;
      return slow;
    },
  };
}

/** Level the last scene ended on, for the next one. */
let lastLevel = 0;

export interface Quality {
  /** Use this for the renderer whenever the scene is resized. */
  readonly pixelRatio: number;
  /** Call once per frame with its timestamp (ms). */
  frame(nowMs: number): void;
}

/**
 * Runs the meter for a scene. `resize` must set the renderer's pixel ratio
 * from `pixelRatio` and its size; it is called after each step down.
 */
export function createQuality(
  renderer: WebGLRenderer,
  sun: DirectionalLight,
  resize: () => void,
): Quality {
  const steps = qualitySteps(window.devicePixelRatio, sun.shadow.mapSize.x);
  const meter = createQualityMeter(steps.length, lastLevel);
  const step = () => steps[meter.level] as QualityStep;
  const setShadow = () => {
    const size = step().shadowMap;
    if (sun.shadow.mapSize.x === size) return;
    sun.shadow.mapSize.set(size, size);
    // The renderer makes a new map of the new size.
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    renderer.shadowMap.needsUpdate = true;
  };
  setShadow();
  let last = -1;
  return {
    get pixelRatio() {
      return step().pixelRatio;
    },
    frame(now) {
      const down = last >= 0 && meter.sample(now - last);
      last = now;
      if (!down) return;
      lastLevel = meter.level;
      setShadow();
      resize();
    },
  };
}
