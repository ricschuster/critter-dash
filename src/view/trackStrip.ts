/**
 * The side view of a track for the race setup: heights as on the real path,
 * widths by reference seconds (a cliff would be too thin to see to scale).
 * Pure: no DOM, no three.
 */
import type { SectionKind, Track } from "../core/types";
import { at, buildTrackPath } from "./trackPath";

export interface StripPart {
  kind: SectionKind;
  /** Pixels, y down. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface Strip {
  /** Neighbours of one kind are joined. */
  parts: StripPart[];
  /** Height of the start ground. */
  groundY: number;
}

/** A climb is drawn narrower than its time, so that it looks steep. */
const CLIMB_WIDTH = 0.6;
/** Most pixels a metre of height takes. */
const MAX_SCALE = 5;

/** Fits a track into width x height, with room `pad` above and below. */
export function trackStrip(
  track: Track,
  width: number,
  height: number,
  pad: { x: number; top: number; bottom: number },
): Strip {
  const sections = buildTrackPath(track).sections;
  const weight = (i: number) => {
    const s = at(track.sections, i);
    return s.refSeconds * (s.kind === "climb" ? CLIMB_WIDTH : 1);
  };
  const total = sections.reduce((sum, _, i) => sum + weight(i), 0);
  const ys = [0, ...sections.map((s) => s.yEnd)];
  const top = Math.max(...ys);
  const low = Math.min(...ys);
  const room = height - pad.top - pad.bottom;
  const scale = Math.min(MAX_SCALE, room / Math.max(1, top - low));
  // Flat tracks sit in the middle of the room rather than at the bottom.
  const slack = (room - (top - low) * scale) / 2;
  const yOf = (y: number) => pad.top + slack + (top - y) * scale;

  const parts: StripPart[] = [];
  let x = pad.x;
  sections.forEach((s, i) => {
    const x1 = x + ((width - 2 * pad.x) * weight(i)) / total;
    const last = parts[parts.length - 1];
    if (last?.kind === s.kind) {
      last.x1 = x1;
      last.y1 = yOf(s.yEnd);
    } else
      parts.push({
        kind: s.kind,
        x0: x,
        x1,
        y0: yOf(s.yStart),
        y1: yOf(s.yEnd),
      });
    x = x1;
  });
  return { parts, groundY: yOf(0) };
}
