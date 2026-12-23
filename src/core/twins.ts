/**
 * No twins (docs/design/10_release_quality.md, S2): a made-up rival of the
 * player's own species makes room for another of the cast, just as strong.
 */
import { findSpecies, leaningFactor, TERRAINS } from "./critters";
import { SIM_CONFIG } from "./simulation";
import type { Critter, Species, Terrain, ThemeId } from "./types";

/** Someone who can race in place of a rival; the world is where it lives. */
export interface StandIn {
  critter: Pick<Critter, "id" | "name" | "speciesId" | "colour">;
  theme: ThemeId;
}

/** How unlike two species are at racing; 0 is the same. */
function unlike(a: Species, b: Species): number {
  return TERRAINS.reduce(
    (sum, t) => sum + Math.abs(leaningFactor(a, t) - leaningFactor(b, t)),
    0,
  );
}

/**
 * The skills with which `to` is as fast on every terrain as `from` was with
 * `stats`, rounded so that they add up to the same power.
 */
function sameStrength(
  stats: Record<Terrain, number>,
  from: Species,
  to: Species,
  ceiling: number,
): Record<Terrain, number> {
  const out = { ...stats };
  const { statOffset } = SIM_CONFIG;
  for (const t of TERRAINS) {
    const ratio = leaningFactor(from, t) / leaningFactor(to, t);
    const same = (stats[t] + statOffset * ceiling) * ratio;
    const skill = Math.round(same - statOffset * ceiling);
    out[t] = Math.min(ceiling, Math.max(1, skill));
  }
  const total = (s: Record<Terrain, number>) =>
    TERRAINS.reduce((sum, t) => sum + s[t], 0);
  const goal = total(stats);
  // A point at a time, first where the new one is at its best.
  const best = [...TERRAINS].sort(
    (a, b) => leaningFactor(to, b) - leaningFactor(to, a),
  );
  for (let i = 0; total(out) !== goal && i < 4 * ceiling; i++) {
    const step = Math.sign(goal - total(out));
    const t = best[i % best.length] as Terrain;
    out[t] = Math.min(ceiling, Math.max(1, out[t] + step));
  }
  return out;
}

/**
 * The rivals, with nobody of the species in `mine`. Whoever steps in is of a
 * species not in the race yet, the one most like the old one, and by choice
 * lives in the world of the track. The same race always gives the same rivals.
 */
export function withoutTwins<R extends { critter: Critter }>(
  rivals: readonly R[],
  mine: readonly string[],
  pool: readonly StandIn[],
  theme: ThemeId,
  ceiling: number,
  /** Names of the players' critters, which no rival should have. */
  names: readonly string[] = [],
): R[] {
  const species = new Set([...mine, ...rivals.map((r) => r.critter.speciesId)]);
  const taken = new Set([...names, ...rivals.map((r) => r.critter.name)]);
  return rivals.map((rival) => {
    const { critter } = rival;
    const own = findSpecies(critter.speciesId);
    if (!own || !mine.includes(own.id)) return rival;
    const kind = (s: StandIn) => findSpecies(s.critter.speciesId) as Species;
    const cost = (s: StandIn) =>
      10 * unlike(own, kind(s)) +
      (s.theme === theme ? 0 : 1e-3) +
      (taken.has(s.critter.name) ? 100 : 0);
    const free = pool.filter((s) => !species.has(s.critter.speciesId));
    const [first] = free;
    if (!first) return rival;
    const chosen = free.reduce((a, b) => (cost(b) < cost(a) ? b : a), first);
    species.add(chosen.critter.speciesId);
    taken.add(chosen.critter.name);
    const stats = sameStrength(critter.stats, own, kind(chosen), ceiling);
    return { ...rival, critter: { ...chosen.critter, stats } };
  });
}
