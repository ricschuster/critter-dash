/** Cheer dashes: their rules (docs/design/10_release_quality.md, sections A, R1, S3 and T5). */
import { sectionLength, sectionType } from "./sections";
import type { Track } from "./types";

/** Dashes in one race. The last one is the Final Dash. */
export const CHEER_MAX = 3;
/** The Final Dash starts this near the finish: seconds at base speed. */
export const FINAL_SECONDS = 8;
/** Seconds from the start of one dash to the earliest start of the next. */
export const CHEER_SPACING = 5;
/** Extra speed during a dash; it multiplies with gadgets and quirks. */
export const CHEER_BOOST = 0.1;
/** Seconds a dash lasts. */
export const CHEER_SECONDS = 2;
/** Sparks that taps light on the Final Dash while it waits. */
export const SPARKS_MAX = 3;
/** Seconds the Final Dash lasts without a spark, and more for each. */
export const FINAL_DASH_SECONDS = 1.7;
export const SPARK_SECONDS = 0.2;
/** Seconds a perfect dash lasts longer. */
export const PERFECT_EXTRA = 0.2;

/** Where a perfect dash starts: a jump, the top of a wall, the last stretch. */
export type SpotKind = "jump" | "top" | "last";

export interface PerfectSpot {
  kind: SpotKind;
  /** Metres along the track. */
  from: number;
  to: number;
}

/** Seconds at base speed that a spot reaches back before its edge, and on after it. */
const REACH = { jump: [0.3, 1.2], top: [1, 0.5] } as const;
/** Seconds at base speed of the last stretch. */
const LAST_SECONDS = 3;

/** The spots of a track, in order and never overlapping. */
export function perfectSpots(track: Track): PerfectSpot[] {
  const parts = track.sections.map((s) => ({
    kind: s.kind,
    length: sectionLength(s),
    speed: sectionType(s.kind).baseSpeed,
  }));
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const spots: PerfectSpot[] = [];
  const add = (kind: SpotKind, from: number, to: number) => {
    const last = spots[spots.length - 1];
    // A jump right off a wall top is two spots side by side.
    const start = Math.max(0, from, last?.to ?? 0);
    if (to > start) spots.push({ kind, from: start, to: Math.min(total, to) });
  };
  let at = 0;
  parts.forEach((part, i) => {
    const before = parts[i - 1];
    const after = parts[i + 1];
    const end = at + part.length;
    if (part.kind === "glide")
      add(
        "jump",
        at - REACH.jump[0] * (before?.speed ?? 0),
        Math.min(end, at + REACH.jump[1] * part.speed),
      );
    if (part.kind === "climb")
      add(
        "top",
        Math.max(at, end - REACH.top[0] * part.speed),
        end +
          REACH.top[1] * (after && after.kind !== "glide" ? after.speed : 0),
      );
    at = end;
  });
  const last = parts[parts.length - 1];
  if (last) {
    const from = Math.max(
      total - last.length,
      total - LAST_SECONDS * last.speed,
    );
    // It takes over from a spot it meets.
    while (
      spots.length &&
      (spots[spots.length - 1] as PerfectSpot).from >= from
    )
      spots.pop();
    const near = spots[spots.length - 1];
    if (near && near.to > from) near.to = from;
    spots.push({ kind: "last", from, to: total });
  }
  return spots;
}

/** The spot a critter `dist` metres along is in, or null. */
export function spotAt(
  spots: readonly PerfectSpot[],
  dist: number,
): PerfectSpot | null {
  return spots.find((s) => dist >= s.from && dist < s.to) ?? null;
}

/** Where the last stretch begins, and the Final Dash may start (metres). */
export function finalFrom(track: Track): number {
  let left = FINAL_SECONDS;
  let after = 0;
  for (const s of [...track.sections].reverse()) {
    const seconds = Math.min(left, s.refSeconds);
    after += seconds * sectionType(s.kind).baseSpeed;
    left -= seconds;
  }
  const total = track.sections.reduce((sum, s) => sum + sectionLength(s), 0);
  return Math.max(0, total - after);
}

/** The next dash would be the Final Dash. */
export const isFinalNext = (dashes: readonly number[]): boolean =>
  dashes.length === CHEER_MAX - 1;

/** Seconds a dash lasts; `sparks` only for the Final Dash. */
export const dashSeconds = (perfect: boolean, sparks?: number): number =>
  (sparks === undefined
    ? CHEER_SECONDS
    : FINAL_DASH_SECONDS + SPARK_SECONDS * sparks) +
  (perfect ? PERFECT_EXTRA : 0);

/** As many sparks as there may be: 0 to SPARKS_MAX. */
export const wholeSparks = (sparks = 0): number =>
  Math.min(SPARKS_MAX, Math.max(0, Math.floor(sparks) || 0));

/**
 * Whether a dash may start at `time`, after these ones: from "Go!" on,
 * CHEER_SPACING after the one before, and the Final Dash only with
 * `inStretch`, the critter past `finalFrom`.
 */
export function canCheer(
  dashes: readonly number[],
  time: number,
  inStretch: boolean,
): boolean {
  const last = dashes[dashes.length - 1];
  return (
    Number.isFinite(time) &&
    time >= 0 &&
    dashes.length < CHEER_MAX &&
    (inStretch || !isFinalNext(dashes)) &&
    (last === undefined || time - last >= CHEER_SPACING)
  );
}
