import type { SectionKind, SectionType, TrackSection } from "./types";

/** The 11 section types; base speeds in m/s (tuning start, design note "Speed"). */
export const SECTION_TYPES: readonly SectionType[] = [
  { kind: "flat", terrain: "run", baseSpeed: 9 },
  { kind: "hill", terrain: "run", baseSpeed: 6 },
  { kind: "mud", terrain: "run", baseSpeed: 5 },
  { kind: "pool", terrain: "swim", baseSpeed: 4 },
  { kind: "river", terrain: "swim", baseSpeed: 5 },
  { kind: "wall", terrain: "climb", baseSpeed: 2.5 },
  { kind: "tree", terrain: "climb", baseSpeed: 3 },
  { kind: "cliff", terrain: "climb", baseSpeed: 2 },
  { kind: "gap", terrain: "fly", baseSpeed: 10 },
  { kind: "updraft", terrain: "fly", baseSpeed: 6 },
  { kind: "slide", terrain: "fly", baseSpeed: 12 },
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
