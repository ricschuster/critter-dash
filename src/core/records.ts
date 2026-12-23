/** The player's own best time on each cup, star and trail track. */
import { CUPS } from "./cups";
import { TRAIL_TRACKS } from "./modes/courses";
import { STAR_CUPS } from "./modes/stars";
import type { Profile } from "./profile";

/** Seconds by track id, to the tenth that the results show. */
export type Records = Record<string, number>;

const RECORD_TRACKS: ReadonlySet<string> = new Set([
  ...[...CUPS, ...STAR_CUPS].flatMap((c) => c.races.map((r) => r.track.id)),
  ...Object.values(TRAIL_TRACKS).flatMap((list) => list.map((t) => t.id)),
]);

const toTenth = (seconds: number): number => Number(seconds.toFixed(1));

/** The best time so far; undefined for none, or on a track without records. */
export const bestTime = (p: Profile, trackId: string): number | undefined =>
  p.records[trackId];

/** Beaten by at least a tenth. A first time is a start, not a record. */
export function isRecord(p: Profile, trackId: string, seconds: number) {
  const best = bestTime(p, trackId);
  return best !== undefined && toTenth(seconds) < best;
}

export function recordTime(
  p: Profile,
  trackId: string,
  seconds: number,
): Profile {
  if (!RECORD_TRACKS.has(trackId)) return p;
  const best = bestTime(p, trackId);
  const time = toTenth(seconds);
  if (best !== undefined && time >= best) return p;
  return { ...p, records: { ...p.records, [trackId]: time } };
}

/** Longer than any race can take. */
const MOST_SECONDS = 600;

export function cleanRecords(raw: Record<string, unknown>): Records {
  const records: Records = {};
  for (const [id, time] of Object.entries(raw))
    if (
      RECORD_TRACKS.has(id) &&
      typeof time === "number" &&
      time > 0 &&
      time <= MOST_SECONDS
    )
      records[id] = toTenth(time);
  return records;
}
