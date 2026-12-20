import type { SectionKind, SectionType, TrackSection } from "./types";

/** The four section kinds; base speeds in m/s (tuning start, design note "Speed"). */
export const SECTION_TYPES: readonly SectionType[] = [
  { kind: "run", terrain: "run", baseSpeed: 9 },
  { kind: "swim", terrain: "swim", baseSpeed: 4.5 },
  { kind: "climb", terrain: "climb", baseSpeed: 2.5 },
  { kind: "glide", terrain: "fly", baseSpeed: 12 },
];

const BY_KIND = new Map<SectionKind, SectionType>(
  SECTION_TYPES.map((t) => [t.kind, t]),
);

export function isSectionKind(kind: string): kind is SectionKind {
  return BY_KIND.has(kind as SectionKind);
}

export function sectionType(kind: SectionKind): SectionType {
  const t = BY_KIND.get(kind);
  if (!t) throw new Error(`Unknown section kind: ${String(kind)}`);
  return t;
}

/** Length in metres: reference seconds times base speed. */
export function sectionLength(section: TrackSection): number {
  return section.refSeconds * sectionType(section.kind).baseSpeed;
}
