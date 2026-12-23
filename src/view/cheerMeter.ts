/** The cheer meter: taps fill it, a rest drains it. Pure; times in race seconds. */
import {
  CHEER_MAX,
  CHEER_SECONDS,
  CHEER_SPACING,
  canCheer,
} from "../core/cheers";

/** Taps that fill the empty meter. */
export const CHEER_TAPS = 8;
/** Seconds from full to empty. */
export const DRAIN_SECONDS = 4;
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
 * the next one is allowed. So a full meter always means a dash.
 */
function roomAt(
  dashes: readonly number[],
  time: number,
  lasts: number,
): number {
  if (canCheer(dashes, time)) return 1;
  if (dashes.length >= CHEER_MAX) return 0;
  const since = time - (dashes[dashes.length - 1] ?? 0) - lasts;
  return Math.min(0.99, Math.max(0, since / (CHEER_SPACING - lasts)));
}

export function fillAt(
  meter: CheerMeter,
  dashes: readonly number[],
  time: number,
  /** Seconds the latest dash lasts; a perfect one is longer. */
  lasts = CHEER_SECONDS,
): number {
  const idle = Math.max(0, time - meter.at - DRAIN_WAIT);
  const left = Math.max(0, meter.fill - idle / DRAIN_SECONDS);
  return Math.min(roomAt(dashes, time, lasts), left);
}

/** One tap. With `dash` the meter was full: it is empty again and a dash is due. */
export function tapMeter(
  meter: CheerMeter,
  dashes: readonly number[],
  time: number,
  lasts = CHEER_SECONDS,
): { meter: CheerMeter; dash: boolean } {
  const fill = Math.min(
    roomAt(dashes, time, lasts),
    fillAt(meter, dashes, time, lasts) + 1 / CHEER_TAPS,
  );
  const dash = fill >= 1 - 1e-9;
  return { meter: { fill: dash ? 0 : fill, at: time }, dash };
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
