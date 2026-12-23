/** The skills of made-up rivals near the ceiling. */
import { findSpecies, TERRAINS } from "../critters";
import { leanedStats } from "../cups";
import { scaleStats } from "../skills";
import type { Critter, Species, Terrain } from "../types";

/**
 * A leaned rival's skills without the loss at the ceiling: what one skill
 * would have above it goes to the others, up to all four at the ceiling.
 */
export function keptStats(
  critter: Critter,
  share: number,
  ceiling: number,
): Record<Terrain, number> {
  const roomy = ceiling * TERRAINS.length;
  const species = findSpecies(critter.speciesId) as Species;
  const leaned = leanedStats(species, (share * ceiling) / roomy, roomy);
  const total = TERRAINS.reduce((a, t) => a + leaned[t], 0);
  return scaleStats(leaned, total, ceiling);
}
