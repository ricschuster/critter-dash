/** The rival nearest to you: for the gap chip and the race camera. Pure. */
import { positionAt, racerFor, timeAt } from "../core/simulation";
import type { RaceResult } from "../core/types";

export interface NearRival {
  lane: number;
  /** Metres along the track; positive when the rival is ahead. */
  metres: number;
  /** Seconds one of you was where the other is now; never negative. */
  seconds: number;
}

/** Another rival takes over only when nearer by this many metres. */
const SWITCH_BY = 1.5;

/**
 * Null before "Go!" and once you are home. `keep` is the lane shown until now:
 * it stays while another one is hardly nearer, so that the face does not flicker.
 * It looks only at the past, so a dash that starts now changes nothing.
 */
export function nearestRival(
  result: RaceResult,
  mine: number,
  time: number,
  keep: number | null = null,
): NearRival | null {
  if (time <= 0 || time >= racerFor(result, mine).finishTime) return null;
  const at = positionAt(result, mine, time);
  let lane = -1;
  let least = Number.POSITIVE_INFINITY;
  for (const r of result.racers) {
    if (r.lane === mine) continue;
    const away =
      Math.abs(positionAt(result, r.lane, time) - at) -
      (r.lane === keep ? SWITCH_BY : 0);
    if (away >= least) continue;
    least = away;
    lane = r.lane;
  }
  if (lane < 0) return null;
  const there = positionAt(result, lane, time);
  const metres = there - at;
  const passed =
    metres > 0 ? timeAt(result, lane, at) : timeAt(result, mine, there);
  return { lane, metres, seconds: Math.max(0, time - passed) };
}
