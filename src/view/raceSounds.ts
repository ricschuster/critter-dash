/** Fires your critter's race sounds once each: splash, whoosh, quirk, cheer. */
import { racerFor } from "../core/simulation";
import type { RaceResult } from "../core/types";
import { relayLegs } from "./relay";
import { blip, boop, cheer, splash, swap, whoosh } from "./sound";
import type { Phase } from "./trackPath";

/** Start times of your gadget uses, also when one follows right on another. */
export function gadgetUseTimes(result: RaceResult, mine: number): number[] {
  return result.events.flatMap((e) =>
    e.type === "gadgetFire" && e.lane === mine ? [e.time] : [],
  );
}

interface Cue {
  time: number;
  play: () => void;
}

/** Whooshes, quirk and relay swap sounds of your critter, in time order. */
function cuesFor(result: RaceResult, mine: number): Cue[] {
  const cues = gadgetUseTimes(result, mine).map(
    (time): Cue => ({ time, play: whoosh }),
  );
  for (const e of result.events)
    if (e.type === "quirk" && e.lane === mine)
      cues.push({ time: e.time, play: e.helpful ? blip : boop });
  for (const leg of relayLegs(result, mine).slice(1))
    cues.push({ time: leg.time, play: swap });
  return cues.sort((a, b) => a.time - b.time);
}

export interface RaceSounds {
  /** New race (or none); clears what has fired. */
  reset(result: RaceResult | null): void;
  /** Call each frame while racing; does nothing when the clock is frozen. */
  update(time: number, phase: Phase, frozen: boolean): void;
}

export function createRaceSounds(mine: number): RaceSounds {
  let cues: Cue[] = [];
  let homeAt = Number.POSITIVE_INFINITY;
  let fired = 0;
  let cheered = false;
  let splashed = false;
  let lastPhase: Phase | null = null;
  return {
    reset(result) {
      cues = result ? cuesFor(result, mine) : [];
      homeAt = result
        ? racerFor(result, mine).finishTime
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
      for (let c = cues[fired]; c && time >= c.time; c = cues[fired]) {
        fired++;
        c.play();
      }
      if (!cheered && time >= homeAt) {
        cheered = true;
        cheer();
      }
    },
  };
}
