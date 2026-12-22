/** The relay team: four different critters, one for each terrain. */
import { findSpecies, leaningFactor, TERRAINS } from "../critters";
import { findOwned, type OwnedCritter, type Profile } from "../profile";
import type { Species, Terrain } from "../types";
import { cleanTeam } from "./state";

export type TeamIds = Record<Terrain, string>;

export function teamLegal(p: Profile, team: TeamIds): boolean {
  return cleanTeam(team, (id) => findOwned(p, id) !== undefined) !== null;
}

/**
 * The four different critters with the best total of leg skills; on a tie, the
 * ones that like their legs. With fewer than four critters some race twice.
 */
export function bestTeam(p: Profile): TeamIds {
  const repeats = p.critters.length < TERRAINS.length;
  // Leanings only break ties: skills are whole numbers.
  const worth = (c: OwnedCritter, t: Terrain) =>
    c.stats[t] + leaningFactor(findSpecies(c.speciesId) as Species, t) / 100;
  let best: string[] = [];
  let bestSum = -1;
  const search = (chosen: string[], sum: number) => {
    const terrain = TERRAINS[chosen.length];
    if (!terrain) {
      if (sum > bestSum) {
        best = chosen;
        bestSum = sum;
      }
      return;
    }
    for (const c of p.critters)
      if (repeats || !chosen.includes(c.speciesId))
        search([...chosen, c.speciesId], sum + worth(c, terrain));
  };
  search([], 0);
  const [run, swim, climb, fly] = best as [string, string, string, string];
  return { run, swim, climb, fly };
}

/** The team picked by hand while it is legal, or else the best one. */
export function relayTeam(p: Profile): TeamIds {
  const { relayTeam: chosen } = p.modes;
  return chosen && teamLegal(p, chosen) ? chosen : bestTeam(p);
}

/** Remembers a team; null goes back to the best one. */
export function setRelayTeam(p: Profile, team: TeamIds | null): Profile {
  if (team && !teamLegal(p, team)) return p;
  return { ...p, modes: { ...p.modes, relayTeam: team } };
}

/** Puts a critter on a leg. If it had another leg, the two trade places. */
export function swapTeam(
  p: Profile,
  terrain: Terrain,
  speciesId: string,
): Profile {
  const team = { ...relayTeam(p) };
  const other = TERRAINS.find((t) => team[t] === speciesId);
  if (other) team[other] = team[terrain];
  team[terrain] = speciesId;
  return setRelayTeam(p, team);
}
