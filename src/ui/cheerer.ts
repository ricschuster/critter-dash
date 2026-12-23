/** The meter of someone who cheers: you, or one player of a family race. */
import { useRef } from "preact/hooks";
import type { CheerEvent } from "../core/types";
import {
  CHEER_TAPS,
  type CheerMeter,
  EMPTY_METER,
  isLoaded,
  STILL_TAPPING,
  sparksOf,
  tapMeter,
} from "../view/cheerMeter";
import { useFrames } from "./frames";

export interface CheererProps {
  /** The race clock in seconds. */
  getTime: () => number;
  /** Start times of the dashes so far. */
  dashes: readonly number[];
  /** The latest of them. */
  latest: CheerEvent | undefined;
  /** The critter is where a dash is perfect. */
  inSpot: () => boolean;
  /** The critter is where the Final Dash may start. */
  inStretch: () => boolean;
  /** Asks for a dash now; false when there is none to be had. */
  onDash: (time: number, sparks: number) => boolean;
}

export interface Cheerer {
  meter: { readonly current: CheerMeter };
  /** One tap: how many steps the meter is up, or null when a dash went off. */
  tap(): number | null;
}

/** `live` is false while taps are for show only, or while the race waits. */
export function useCheerer(p: CheererProps, live: boolean): Cheerer {
  const meter = useRef(EMPTY_METER);
  const race = useRef(p.dashes.length);
  // The race starts again after a lost picture: from an empty meter.
  if (p.dashes.length < race.current) meter.current = EMPTY_METER;
  race.current = p.dashes.length;

  // The last stretch begins under fingers that still tap: off it goes.
  useFrames(() => {
    if (!live || !isLoaded(meter.current, p.dashes) || !p.inStretch()) return;
    const time = p.getTime();
    if (time - meter.current.at > STILL_TAPPING) return;
    if (p.onDash(time, sparksOf(meter.current))) meter.current = EMPTY_METER;
  });

  return {
    meter,
    tap() {
      const time = p.getTime();
      const was = meter.current;
      const next = tapMeter(
        was,
        p.dashes,
        time,
        p.latest?.seconds,
        p.inStretch(),
      );
      meter.current = next.meter;
      if (next.dash && p.onDash(time, sparksOf(was))) return null;
      return Math.round(next.meter.fill * CHEER_TAPS) + next.meter.extra;
    },
  };
}
