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
  sections: parts.map(([kind, refSeconds]) => ({ kind, refSeconds })),
});

/** Test tracks from docs/design/04_race_slice.md ("Tracks and sections"). */
export const TRACKS: readonly Track[] = [
  track("meadow-mix", "Meadow Mix", [
    ["run", 5],
    ["swim", 5],
    ["climb", 4],
    ["glide", 2],
    ["run", 4],
    ["swim", 5],
    ["climb", 3],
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
    ["run", 3],
    ["climb", 5],
    ["climb", 5],
    ["glide", 4],
    ["run", 3],
    ["climb", 6],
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

/** Returns a list of problems; empty means valid. */
export function validateTrack(t: Track): string[] {
  const errors: string[] = [];
  if (!t.id) errors.push("id is empty");
  if (!t.name) errors.push("name is empty");
  // 4 to 8 sections: the note says 5 to 8, but its Sprint Field has 4 (docs/design/04_race_slice.md).
  if (t.sections.length < 4 || t.sections.length > 8) {
    errors.push(`needs 4 to 8 sections, has ${t.sections.length}`);
  }
  if (!(t.cupCeiling > 0)) errors.push("cupCeiling must be above 0");
  t.sections.forEach((s, i) => {
    if (!isSectionKind(s.kind))
      errors.push(`section ${i}: unknown kind "${String(s.kind)}"`);
    if (!(s.refSeconds > 0))
      errors.push(`section ${i}: refSeconds must be above 0`);
  });
  const total = trackRefSeconds(t);
  if (total < 28 || total > 32)
    errors.push(`total refSeconds ${total} is outside 28 to 32`);
  return errors;
}
