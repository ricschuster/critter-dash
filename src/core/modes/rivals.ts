/** Computer critters for the modes: the cup rivals, met again. */
import { findSpecies, SPECIES } from "../critters";
import {
  CUP_KITS,
  CUPS,
  leanedStats,
  RIVALS_PER_RACE,
  rivalGadget,
} from "../cups";
import type { Rng } from "../rng";
import type { Critter, Gadget, Species, Team, Terrain, Track } from "../types";

export interface Rival {
  critter: Critter;
  gadget: Gadget | null;
  team?: Team;
}

/** All thirty cup rivals; the modes take their name, species and colour. */
const CAST: readonly Critter[] = CUPS.flatMap((c) =>
  (c.races[0]?.rivals ?? []).map((r) => r.critter),
);

/** Only species met in the cups race against the player, no mode prizes. */
export const RIVAL_SPECIES: readonly Species[] = SPECIES.filter((s) =>
  CAST.some((c) => c.speciesId === s.id),
);

export function pick<T>(rng: Rng, list: readonly T[]): T {
  return list[Math.floor(rng.next() * list.length)] as T;
}

export function shuffle<T>(rng: Rng, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * A rival of a species, with skills averaging a share of the ceiling. `taken`
 * holds the names in this race and gains the new one.
 */
export function castRival(
  rng: Rng,
  speciesId: string,
  share: number,
  ceiling: number,
  taken: Set<string>,
): Critter {
  const species = findSpecies(speciesId);
  const all = CAST.filter((c) => c.speciesId === speciesId);
  if (!species || all.length === 0) throw new Error(`No rival ${speciesId}`);
  const free = all.filter((c) => !taken.has(c.name));
  const { id, name, colour } = pick(rng, free.length > 0 ? free : all);
  taken.add(name);
  return {
    id,
    name,
    speciesId,
    colour,
    stats: leanedStats(species, share, ceiling),
  };
}

/** Species that like a terrain; every second one only as their second best. */
export function likingSpecies(rng: Rng, terrain: Terrain): string[] {
  const strong = shuffle(
    rng,
    RIVAL_SPECIES.filter((s) => s.strong === terrain),
  );
  const second = shuffle(
    rng,
    RIVAL_SPECIES.filter((s) => s.second === terrain),
  );
  return Array.from({ length: RIVALS_PER_RACE }, (_, i) => {
    const from = i % 2 === 0 ? strong : second;
    return (from[(i >> 1) % from.length] as Species).id;
  });
}

/** Gives the rivals the gadgets that rivals of this cup carry. */
export function equip(
  rivals: readonly Omit<Rival, "gadget">[],
  track: Track,
  cupIndex: number,
  rng: Rng,
): Rival[] {
  const kit = CUP_KITS[cupIndex] as (typeof CUP_KITS)[number];
  const badRival = Math.floor(rng.next() * RIVALS_PER_RACE);
  const taken: Gadget[] = [];
  return rivals.map((r, i) => {
    const [tier, level] = kit[i] as (typeof kit)[number];
    const gadget = rivalGadget(track, tier, level, i === badRival, i, taken);
    taken.push(gadget);
    return { ...r, gadget };
  });
}
