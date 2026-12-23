import { isSectionKind, sectionLength } from "./sections";
import type { SectionKind, Track } from "./types";

const track = (
  id: string,
  name: string,
  parts: readonly (readonly [SectionKind, number])[],
): Track => ({
  id,
  name,
  cupCeiling: 20,
  theme: "meadow",
  sections: parts.map(([kind, refSeconds]) => ({ kind, refSeconds })),
});

/** Test tracks from docs/design/04_race_slice.md ("Tracks and sections"). */
export const TRACKS: readonly Track[] = [
  track("meadow-mix", "Meadow Mix", [
    ["run", 4],
    ["swim", 5],
    ["climb", 4],
    ["run", 3],
    ["glide", 2],
    ["swim", 5],
    ["climb", 3],
    ["run", 2],
    ["glide", 2],
  ]),
  track("splash-run", "Splash Run", [
    ["run", 5],
    ["swim", 6],
    ["run", 4],
    ["swim", 6],
    ["run", 4],
    ["swim", 5],
  ]),
  track("high-steps", "High Steps", [
    ["run", 2],
    ["climb", 5],
    ["climb", 5],
    ["run", 2],
    ["glide", 4],
    ["climb", 6],
    ["run", 2],
    ["glide", 4],
  ]),
  track("sprint-field", "Sprint Field", [
    ["run", 8],
    ["run", 6],
    ["run", 6],
    ["run", 10],
  ]),
];

export function trackRefSeconds(t: Track): number {
  return t.sections.reduce((sum, s) => sum + s.refSeconds, 0);
}

export function trackLength(t: Track): number {
  return t.sections.reduce((sum, s) => sum + sectionLength(s), 0);
}

/** Least and most sections, and reference seconds, of a track. */
export interface TrackSize {
  sections: readonly [number, number];
  seconds: readonly [number, number];
}
/** docs/design/04_race_slice.md. */
const USUAL_SIZE: TrackSize = { sections: [4, 10], seconds: [28, 32] };
/** The Star Cups run about a quarter longer, with more changes of terrain. */
export const STAR_SIZE: TrackSize = { sections: [9, 12], seconds: [36, 40] };

/** Returns a list of problems; empty means valid. */
export function validateTrack(t: Track, size = USUAL_SIZE): string[] {
  const errors: string[] = [];
  if (!t.id) errors.push("id is empty");
  if (!t.name) errors.push("name is empty");
  const [fewest, most] = size.sections;
  if (t.sections.length < fewest || t.sections.length > most) {
    errors.push(
      `needs ${fewest} to ${most} sections, has ${t.sections.length}`,
    );
  }
  if (!(t.cupCeiling > 0)) errors.push("cupCeiling must be above 0");
  t.sections.forEach((s, i) => {
    if (!isSectionKind(s.kind))
      errors.push(`section ${i}: unknown kind "${String(s.kind)}"`);
    if (!(s.refSeconds > 0))
      errors.push(`section ${i}: refSeconds must be above 0`);
    if (s.kind === "glide" && t.sections[i - 1]?.kind !== "run")
      errors.push(`section ${i}: a glide must follow a run`);
  });
  const total = trackRefSeconds(t);
  const [low, high] = size.seconds;
  if (total < low || total > high)
    errors.push(`total refSeconds ${total} is outside ${low} to ${high}`);
  return errors;
}
