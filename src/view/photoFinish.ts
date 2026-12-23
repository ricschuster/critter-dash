/** The slow motion of a close finish (note 10, section A). Pure numbers. */
import { racerFor } from "../core/simulation";
import type { RaceResult } from "../core/types";

/** Finishes this close to yours are a photo finish (seconds). */
export const PHOTO_GAP = 0.35;
/** Race seconds shown slowly, and how slowly: about one second to watch. */
export const PHOTO_SPAN = 0.4;
export const PHOTO_RATE = 0.38;

/** The slow stretch, around both finishes; null when nobody is that close. */
export function photoSpan(
  result: RaceResult,
  mine: number,
): { from: number; to: number } | null {
  const { finishTime } = racerFor(result, mine);
  let other: number | null = null;
  for (const r of result.racers) {
    const gap = Math.abs(r.finishTime - finishTime);
    if (r.lane === mine || gap > PHOTO_GAP) continue;
    if (other === null || gap < Math.abs(other - finishTime))
      other = r.finishTime;
  }
  if (other === null) return null;
  const from = (finishTime + other - PHOTO_SPAN) / 2;
  return { from, to: from + PHOTO_SPAN };
}

/** How fast the race plays at `time`: 1, or slow in a photo finish. */
export function playRate(
  result: RaceResult,
  mine: number,
  time: number,
): number {
  const span = photoSpan(result, mine);
  return span && time >= span.from && time < span.to ? PHOTO_RATE : 1;
}
