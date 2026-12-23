/** Skills shaped to a total without going above the ceiling. */
import { TERRAINS } from "./critters";
import type { Terrain } from "./types";

/**
 * Skills scaled to an exact total. What a skill would have above the ceiling
 * goes to the others, so every critter keeps its shape as far as it can.
 */
export function scaleStats(
  stats: Record<Terrain, number>,
  total: number,
  ceiling: number,
): Record<Terrain, number> {
  const goal = Math.min(Math.round(total), ceiling * TERRAINS.length);
  const out = { run: 0, swim: 0, climb: 0, fly: 0 };
  let open = [...TERRAINS];
  let left = goal;
  while (open.length > 0) {
    const sum = open.reduce((a, t) => a + stats[t], 0);
    const part = (t: Terrain) =>
      sum > 0 ? (left * stats[t]) / sum : left / open.length;
    const full = open.filter((t) => part(t) >= ceiling);
    if (full.length === 0) {
      for (const t of open) out[t] = part(t);
      break;
    }
    for (const t of full) out[t] = ceiling;
    left -= ceiling * full.length;
    open = open.filter((t) => !full.includes(t));
  }
  // Whole numbers: round down, then give the rest to the largest remainders.
  const rest = (t: Terrain) => out[t] - Math.floor(out[t] + 1e-9);
  const byRest = [...TERRAINS].sort((a, b) => rest(b) - rest(a));
  for (const t of TERRAINS) out[t] = Math.floor(out[t] + 1e-9);
  let missing = goal - TERRAINS.reduce((a, t) => a + out[t], 0);
  for (const t of byRest) {
    if (missing <= 0) break;
    if (out[t] >= ceiling) continue;
    out[t]++;
    missing--;
  }
  return out;
}
