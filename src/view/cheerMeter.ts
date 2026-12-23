/** The cheer meter: taps fill it, a rest drains it. Pure; times in race seconds. */
import {
  CHEER_MAX,
  CHEER_SECONDS,
  CHEER_SPACING,
  canCheer,
  isFinalNext,
} from "../core/cheers";

/** Taps that fill the empty meter. */
export const CHEER_TAPS = 8;
/** Seconds from full to empty. */
export const DRAIN_SECONDS = 4;
/** A full Final Dash goes off by itself this soon after a tap (seconds). */
export const STILL_TAPPING = 1;
/** The drain waits this long after a tap, so that slow little fingers get there. */
export const DRAIN_WAIT = 0.7;

export interface CheerMeter {
  /** Share filled right after the last tap. */
  fill: number;
  /** When that was. */
  at: number;
}

export const EMPTY_METER: CheerMeter = { fill: 0, at: 0 };

/**
 * The most the meter can hold: nothing during a dash, and then it grows until
 * the next one is allowed. So a full meter means a dash; only the Final Dash
 * waits, full, for the last stretch.
 */
function roomAt(
  dashes: readonly number[],
  time: number,
  lasts: number,
): number {
  if (canCheer(dashes, time, true)) return 1;
  if (dashes.length >= CHEER_MAX) return 0;
  const since = time - (dashes[dashes.length - 1] ?? 0) - lasts;
  return Math.min(0.99, Math.max(0, since / (CHEER_SPACING - lasts)));
}

/** The meter is full of the Final Dash, which waits for the last stretch. */
export const isLoaded = (
  meter: CheerMeter,
  dashes: readonly number[],
): boolean => isFinalNext(dashes) && meter.fill >= 1;

export function fillAt(
  meter: CheerMeter,
  dashes: readonly number[],
  time: number,
  /** Seconds the latest dash lasts; a perfect one is longer. */
  lasts = CHEER_SECONDS,
): number {
  if (isLoaded(meter, dashes)) return 1;
  const idle = Math.max(0, time - meter.at - DRAIN_WAIT);
  const left = Math.max(0, meter.fill - idle / DRAIN_SECONDS);
  return Math.min(roomAt(dashes, time, lasts), left);
}

/**
 * One tap. With `dash` the meter was full: it is empty again and a dash is due.
 * The Final Dash is only due `inStretch`.
 */
export function tapMeter(
  meter: CheerMeter,
  dashes: readonly number[],
  time: number,
  lasts = CHEER_SECONDS,
  inStretch = true,
): { meter: CheerMeter; dash: boolean } {
  const fill = Math.min(
    roomAt(dashes, time, lasts),
    fillAt(meter, dashes, time, lasts) + 1 / CHEER_TAPS,
  );
  const full = fill >= 1 - 1e-9;
  const dash = full && canCheer(dashes, time, inStretch);
  return { meter: { fill: dash ? 0 : full ? 1 : fill, at: time }, dash };
}

/** Share of a running dash still to come; 0 when none runs. */
export function dashLeft(
  dashes: readonly number[],
  time: number,
  lasts = CHEER_SECONDS,
): number {
  const last = dashes[dashes.length - 1];
  if (last === undefined || time < last) return 0;
  return Math.max(0, 1 - (time - last) / lasts);
}
