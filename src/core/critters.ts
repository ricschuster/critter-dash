import type { Critter, Species, Terrain } from "./types";

export const TERRAINS: readonly Terrain[] = ["run", "swim", "climb", "fly"];

export const SPECIES: readonly Species[] = [
  { id: "beaver", strong: "swim", second: "run", weak: "climb" },
  { id: "fox", strong: "run", second: "climb", weak: "swim" },
  { id: "flying-squirrel", strong: "fly", second: "climb", weak: "swim" },
];

export function findSpecies(id: string): Species | undefined {
  return SPECIES.find((s) => s.id === id);
}

/** Speed multiplier from leanings: strong 1.08, second 1.03, weak 0.92, else 1. */
export function leaningFactor(species: Species, terrain: Terrain): number {
  if (terrain === species.strong) return 1.08;
  if (terrain === species.second) return 1.03;
  if (terrain === species.weak) return 0.92;
  return 1;
}

const critter = (
  id: string,
  name: string,
  speciesId: string,
  colour: string,
  [run, swim, climb, fly]: readonly [number, number, number, number],
): Critter => ({
  id,
  name,
  speciesId,
  colour,
  stats: { run, swim, climb, fly },
});

/** The six M1 racers (docs/design/04_race_slice.md, "Critters in M1"). Placeholders. */
export const M1_CRITTERS: readonly Critter[] = [
  critter("bodo", "Bodo", "beaver", "#8b5a2b", [16, 18, 10, 12]),
  critter("bea", "Bea", "beaver", "#d2a679", [10, 12, 6, 8]),
  critter("finn", "Finn", "fox", "#e8661c", [18, 8, 14, 10]),
  critter("fay", "Fay", "fox", "#f2b134", [12, 6, 10, 6]),
  critter("sky", "Sky", "flying-squirrel", "#6c8ebf", [12, 8, 14, 18]),
  critter("sol", "Sol", "flying-squirrel", "#b8a1d9", [8, 4, 8, 12]),
];

export function power(c: Critter): number {
  return TERRAINS.reduce((sum, t) => sum + c.stats[t], 0);
}

/** Returns a list of problems; empty means valid. */
export function validateCritter(c: Critter): string[] {
  const errors: string[] = [];
  if (!c.id) errors.push("id is empty");
  if (!c.name.trim()) errors.push("name is empty");
  if (!findSpecies(c.speciesId))
    errors.push(`unknown species "${c.speciesId}"`);
  if (!/^#[0-9a-fA-F]{6}$/.test(c.colour))
    errors.push(`colour "${c.colour}" is not #rrggbb`);
  for (const t of TERRAINS) {
    const v = c.stats[t];
    if (!Number.isInteger(v) || v < 0 || v > 100)
      errors.push(`stat ${t} must be an integer 0 to 100`);
  }
  return errors;
}
