/** Overtakes, yours and theirs, as the race goes by (note 10, R1). Pure. */
import { positionAt, racerFor } from "../core/simulation";
import type { RaceResult } from "../core/types";

export interface Pass {
  /** The other critter. */
  lane: number;
  /** You passed it; false when it passed you. */
  up: boolean;
  /** Your place now. */
  place: number;
  /** You took the lead, and not just a moment ago. */
  first: boolean;
  time: number;
}

/** The jostle right after "Go!" is no news (race seconds). */
export const PASS_FROM = 2;
/** Clear by this much, so that two side by side do not flicker (metres). */
const CLEAR = 0.5;
/** Seconds before taking the lead is a big moment again. */
const FIRST_EVERY = 5;

export interface PassWatch {
  /** Call each frame; the newest pass since the last call, or null. */
  update(result: RaceResult, time: number): Pass | null;
}

/**
 * It only looks at the past, so a race solved again with another dash goes on
 * without a jump.
 */
export function createPassWatch(mine: number): PassWatch {
  const ahead = new Map<number, boolean>();
  let ledAt = Number.NEGATIVE_INFINITY;
  return {
    update(result, time) {
      if (time <= 0 || time >= racerFor(result, mine).finishTime) return null;
      const me = positionAt(result, mine, time);
      let news: { lane: number; up: boolean } | null = null;
      for (const { lane } of result.racers) {
        if (lane === mine) continue;
        const gap = positionAt(result, lane, time) - me;
        const was = ahead.get(lane);
        const now = Math.abs(gap) < CLEAR && was !== undefined ? was : gap > 0;
        ahead.set(lane, now);
        if (was !== undefined && was !== now) news = { lane, up: was };
      }
      if (!news || time < PASS_FROM) return null;
      const place = 1 + [...ahead.values()].filter(Boolean).length;
      const first = news.up && place === 1 && time - ledAt >= FIRST_EVERY;
      if (first) ledAt = time;
      return { ...news, place, first, time };
    },
  };
}
