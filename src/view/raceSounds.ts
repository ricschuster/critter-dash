/** Fires your critter's race sounds once each: splash, whoosh, cheer. */
import type { RaceResult } from "../core/types";
import { cheer, splash, whoosh } from "./sound";
import type { Phase } from "./trackPath";

/** Start times of your gadget uses (contiguous gadget segments are one use). */
export function gadgetUseTimes(result: RaceResult, mine: number): number[] {
  const me = result.racers.find((r) => r.lane === mine);
  const times: number[] = [];
  let prevActive = false;
  for (const s of me?.segments ?? []) {
    if (s.gadgetActive && !prevActive) times.push(s.startTime);
    prevActive = s.gadgetActive;
  }
  return times;
}

export interface RaceSounds {
  /** New race (or none); clears what has fired. */
  reset(result: RaceResult | null): void;
  /** Call each frame while racing; does nothing when the clock is frozen. */
  update(time: number, phase: Phase, frozen: boolean): void;
}

export function createRaceSounds(mine: number): RaceSounds {
  let whooshAt: number[] = [];
  let winAt = Number.POSITIVE_INFINITY;
  let fired = 0;
  let cheered = false;
  let splashed = false;
  let lastPhase: Phase | null = null;
  return {
    reset(result) {
      whooshAt = result ? gadgetUseTimes(result, mine) : [];
      winAt = result
        ? Math.min(...result.racers.map((r) => r.finishTime))
        : Number.POSITIVE_INFINITY;
      fired = 0;
      cheered = false;
      splashed = false;
      lastPhase = null;
    },
    update(time, phase, frozen) {
      if (frozen) return;
      if (!splashed && phase === "swim" && lastPhase && lastPhase !== "swim") {
        splashed = true;
        splash();
      }
      lastPhase = phase;
      while (fired < whooshAt.length && time >= (whooshAt[fired] as number)) {
        fired++;
        whoosh();
      }
      if (!cheered && time >= winAt) {
        cheered = true;
        cheer();
      }
    },
  };
}
