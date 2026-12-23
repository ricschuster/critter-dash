/** Cheer dashes: their rules (docs/design/10_release_quality.md, sections A and R1). */
import { sectionLength, sectionType } from "./sections";
import type { Track } from "./types";

/** Dashes in one race. */
export const CHEER_MAX = 3;
/** Seconds from the start of one dash to the earliest start of the next. */
export const CHEER_SPACING = 5;
/** Extra speed during a dash; it multiplies with gadgets and quirks. */
export const CHEER_BOOST = 0.1;
/** Seconds a dash lasts. */
export const CHEER_SECONDS = 2;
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

/** Seconds a dash lasts. */
export const dashSeconds = (perfect: boolean): number =>
  CHEER_SECONDS + (perfect ? PERFECT_EXTRA : 0);

/**
 * The dashes that count: in time order, from "Go!" on, each at least
 * CHEER_SPACING after the last one that counts, and no more than CHEER_MAX.
 * What counts before a moment never depends on what is asked for after it.
 */
export function validCheers(asked: readonly number[] = []): number[] {
  const kept: number[] = [];
  for (const t of [...asked].sort((a, b) => a - b))
    if (canCheer(kept, t)) kept.push(t);
  return kept;
}

/** Whether a dash may start at `time`, after these ones. */
export function canCheer(dashes: readonly number[], time: number): boolean {
  const last = dashes[dashes.length - 1];
  return (
    Number.isFinite(time) &&
    time >= 0 &&
    dashes.length < CHEER_MAX &&
    (last === undefined || time - last >= CHEER_SPACING)
  );
}
